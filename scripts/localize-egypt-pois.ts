import { Pool } from "pg";

const WIKIPEDIA_API_URL = "https://ar.wikipedia.org/w/api.php";
const WIKIPEDIA_SEARCH_URL = "https://ar.wikipedia.org/wiki/Special:Search";
const BATCH_SIZE = 50;

type PoiRow = {
	id: number;
	name: string;
	arabicName: string | null;
};

type WikipediaPage = {
	pageid?: number;
	title: string;
	fullurl?: string;
	missing?: boolean;
};

type WikipediaResponse = {
	query?: {
		pages?: WikipediaPage[];
	};
};

async function findArabicWikipediaUrls(titles: string[]) {
	const urls = new Map<string, string>();

	for (let offset = 0; offset < titles.length; offset += BATCH_SIZE) {
		const batch = titles.slice(offset, offset + BATCH_SIZE);
		const params = new URLSearchParams({
			action: "query",
			titles: batch.join("|"),
			prop: "info",
			inprop: "url",
			format: "json",
			formatversion: "2",
		});
		const response = await fetch(`${WIKIPEDIA_API_URL}?${params}`, {
			headers: {
				"Api-User-Agent": "EgyptAtlas/1.0 (Egypt POI Arabic links)",
			},
			signal: AbortSignal.timeout(30_000),
		});
		if (!response.ok) {
			throw new Error(
				`Arabic Wikipedia lookup failed (${response.status} ${response.statusText}).`,
			);
		}

		const result = (await response.json()) as WikipediaResponse;
		for (const page of result.query?.pages ?? []) {
			if (
				page.missing ||
				!page.pageid ||
				!page.fullurl?.startsWith("https://ar.wikipedia.org/wiki/")
			) {
				continue;
			}
			urls.set(page.title, page.fullurl);
		}
	}

	return urls;
}

function getWikipediaUrl(
	title: string,
	articleUrls: Map<string, string>,
) {
	const articleUrl = articleUrls.get(title);
	if (articleUrl) return articleUrl;

	const searchUrl = new URL(WIKIPEDIA_SEARCH_URL);
	searchUrl.searchParams.set("search", title);
	return searchUrl.toString();
}

async function main() {
	const databaseUrl = process.env.DATABASE_URL;
	if (!databaseUrl) {
		throw new Error("DATABASE_URL must be set before localizing Egypt POIs.");
	}

	const pool = new Pool({ connectionString: databaseUrl });
	try {
		const { rows: pois } = await pool.query<PoiRow>(
			`SELECT id, name, arabic_name AS "arabicName"
			FROM egypt_pois
			ORDER BY id`,
		);
		const localizedPois = pois.map((poi) => {
			const title = poi.arabicName?.trim();
			if (!title) {
				throw new Error(`Egypt POI ${poi.id} does not have an Arabic name.`);
			}
			return { ...poi, title };
		});
		const titles = localizedPois.map((poi) => poi.title);
		const articleUrls = await findArabicWikipediaUrls(titles);
		const client = await pool.connect();
		try {
			await client.query("BEGIN");
			await client.query(
				`UPDATE egypt_pois
				SET name = btrim(arabic_name)
				WHERE nullif(btrim(arabic_name), '') IS NOT NULL`,
			);
			for (const poi of localizedPois) {
				await client.query(
					`UPDATE egypt_pois
					SET wikipedia_url = $1
					WHERE id = $2`,
					[getWikipediaUrl(poi.title, articleUrls), poi.id],
				);
			}

			await client.query(
				`UPDATE egypt_pois
				SET best_visit_season = 'من أكتوبر إلى أبريل'
				WHERE best_visit_season = 'October to April'`,
			);
			await client.query(
				`UPDATE egypt_pois AS poi
				SET images = (
					SELECT jsonb_agg(
						CASE
							WHEN coalesce(image->>'alt', '') ~ U&'[\\0600-\\06FF]'
								THEN image
							ELSE jsonb_set(
								image,
								'{alt}',
								to_jsonb('صورة توضح ' || coalesce(nullif(poi.arabic_name, ''), poi.name)),
								true
							)
						END
						ORDER BY ordinal
					)
					FROM jsonb_array_elements(poi.images)
						WITH ORDINALITY AS item(image, ordinal)
				)
				WHERE EXISTS (
					SELECT 1
					FROM jsonb_array_elements(poi.images) AS item(image)
					WHERE coalesce(image->>'alt', '') !~ U&'[\\0600-\\06FF]'
				)`,
			);

			const { rows: [verification] } = await client.query<{
				poiCount: number;
				missingArabicWikipediaUrlCount: number;
				englishSeasonCount: number;
				nonArabicAltCount: number;
			}>(
				`SELECT
					count(*)::int AS "poiCount",
					count(*) FILTER (
						WHERE wikipedia_url IS NULL
							OR wikipedia_url NOT LIKE 'https://ar.wikipedia.org/%'
					)::int AS "missingArabicWikipediaUrlCount",
					count(*) FILTER (
						WHERE best_visit_season = 'October to April'
					)::int AS "englishSeasonCount",
					count(*) FILTER (
						WHERE EXISTS (
							SELECT 1
							FROM jsonb_array_elements(images) AS item(image)
							WHERE coalesce(image->>'alt', '') !~ U&'[\\0600-\\06FF]'
						)
					)::int AS "nonArabicAltCount"
				FROM egypt_pois`,
			);

			if (
				verification.poiCount !== pois.length ||
				verification.missingArabicWikipediaUrlCount !== 0 ||
				verification.englishSeasonCount !== 0 ||
				verification.nonArabicAltCount !== 0
			) {
				throw new Error(
					`Localization verification failed: ${JSON.stringify(verification)}`,
				);
			}

			await client.query("COMMIT");
			const articleCount = localizedPois.filter((poi) =>
				articleUrls.has(poi.title),
			).length;
			console.log(
				`Localized ${pois.length} Egypt POIs: ${articleCount} article links and ${pois.length - articleCount} Arabic Wikipedia search links.`,
			);
		} catch (error) {
			await client.query("ROLLBACK");
			throw error;
		} finally {
			client.release();
		}
	} finally {
		await pool.end();
	}
}

main().catch((error: unknown) => {
	console.error(
		"Egypt POI localization failed:",
		error instanceof Error ? error.message : error,
	);
	process.exitCode = 1;
});
