import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Pool } from "pg";
import { findPoiImages } from "./enrich-egypt-pois.ts";
import type { PlaceMediaImage } from "../src/lib/place-media.ts";

type PoiRow = {
	id: number;
	name: string;
	alternate_names: string[];
	images: PlaceMediaImage[];
};

export function getPoiImageAdditions(
	existing: PlaceMediaImage[],
	matches: PlaceMediaImage[],
	limit: number,
) {
	if (limit <= 0) return [];

	const seen = new Set(existing.map((image) => image.source ?? image.url));
	return matches
		.filter((image) => {
			const key = image.source ?? image.url;
			if (!image.url || !image.source || seen.has(key)) return false;
			seen.add(key);
			return true;
		})
		.slice(0, limit);
}

const concurrency = 2;
const progressInterval = 25;

async function main() {
	const databaseUrl = process.env.DATABASE_URL;
	if (!databaseUrl) {
		throw new Error("DATABASE_URL must be set before enriching POI images");
	}

	const pool = new Pool({ connectionString: databaseUrl });
	try {
		await enrichPois(pool);
	} finally {
		await pool.end();
	}
}

async function enrichPois(pool: Pool) {
	const { rows: pois } = await pool.query<PoiRow>(
		`SELECT id, name, alternate_names, images
		FROM egypt_pois
		ORDER BY id`,
	);
	let completed = 0;
	let updated = 0;
	let failed = 0;
	let noImageMatches = 0;
	let cursor = 0;

	const enrichNext = async () => {
		while (cursor < pois.length) {
			const poi = pois[cursor++];
			if (poi.images.length >= 2) {
				completed++;
				continue;
			}

			try {
				const missing = 2 - poi.images.length;
				const matches = await findPoiImages(
					poi.name,
					missing,
					poi.alternate_names ?? [],
				);
				const additions = getPoiImageAdditions(
					poi.images,
					matches,
					missing,
				);

				if (additions.length > 0) {
					await pool.query(
						`UPDATE egypt_pois
						SET images = $1::jsonb
						WHERE id = $2`,
						[JSON.stringify([...poi.images, ...additions]), poi.id],
					);
					updated++;
				} else {
					noImageMatches++;
				}
			} catch (error) {
				failed++;
				console.error(
					`Image enrichment failed for "${poi.name}":`,
					error instanceof Error ? error.message : error,
				);
			}

			completed++;
			if (
				completed % progressInterval === 0 ||
				completed === pois.length
			) {
				console.log(
					`Processed ${completed}/${pois.length}; updated ${updated}; no image matches ${noImageMatches}; lookup errors ${failed}.`,
				);
			}
		}
	};

	await Promise.all(
		Array.from({ length: concurrency }, () => enrichNext()),
	);

	const { rows } = await pool.query<{
		total: string;
		with_images: string;
		with_two_images: string;
	}>(
		`SELECT count(*) AS total,
			count(*) FILTER (WHERE jsonb_array_length(images) >= 1) AS with_images,
			count(*) FILTER (WHERE jsonb_array_length(images) >= 2) AS with_two_images
		FROM egypt_pois`,
	);
	const finalTotal = Number(rows[0].total);
	const withImages = Number(rows[0].with_images);
	const finalCovered = Number(rows[0].with_two_images);
	console.log(
		`Final image coverage: ${withImages}/${finalTotal} POIs have at least one credited image; ${finalCovered}/${finalTotal} have at least two. No image matches: ${noImageMatches}; lookup errors: ${failed}.`,
	);

	const missingImages = finalTotal - withImages;
	if (missingImages > 0 || failed > 0) {
		throw new Error(
			`Image enrichment incomplete: ${missingImages} POIs have no credited image; ${failed} lookups failed.`,
		);
	}
}

if (
	process.argv[1] &&
	import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
	await main();
}
