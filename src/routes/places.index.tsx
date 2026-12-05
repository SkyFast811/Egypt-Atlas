import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Image as ImageIcon, Search } from "lucide-react";
import { useState } from "react";
import { Badge } from "#/components/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/components/ui/card";
import { Input } from "#/components/ui/input";
import type { PlaceMediaImage } from "#/lib/place-media";
import { getPoiCategoryLabel } from "#/lib/place-categories";
import { matchesPlaceName } from "#/lib/place-name-variations";
import { ArabicPlaceName } from "#/lib/place-names";
import { getEgyptPois } from "./-index.functions";

function PlaceImagePreview({
	name,
	storedImage,
}: {
	name: string;
	storedImage?: PlaceMediaImage;
}) {
	const [imageError, setImageError] = useState(false);
	const src = imageError ? undefined : storedImage?.url;
	const alt = storedImage?.alt || name;
	const credit = storedImage?.credit;
	const source = storedImage?.source;

	return (
		<div className="group relative flex h-44 items-center justify-center overflow-hidden bg-white/[0.04] text-muted-foreground">
			{src ? (
				<>
					<img
						className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
						src={src}
						alt={alt}
						loading="lazy"
						onError={() => setImageError(true)}
					/>
					{(credit || source) && (
						<div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-black/65 px-2 py-1 text-[10px] text-white">
							<span className="truncate">{credit || "ويكيميديا كومنز"}</span>
							{source && (
								<a
									href={source}
									target="_blank"
									rel="noreferrer"
									className="shrink-0 underline underline-offset-2"
									onClick={(event) => event.stopPropagation()}
								>
									مصدر الصورة
								</a>
							)}
						</div>
					)}
				</>
			) : (
				<div className="flex flex-col items-center gap-2 text-xs">
					<ImageIcon className="size-8" />
					<span>لا توجد صورة محفوظة حتى الآن</span>
				</div>
			)}
		</div>
	);
}

export const Route = createFileRoute("/places/")({
	loader: () => getEgyptPois(),
	component: PlacesComponent,
});

function PlacesComponent() {
	const poiGroups = Route.useLoaderData();
	const [query, setQuery] = useState("");
	const [category, setCategory] = useState("all");
	const allPois = [
		...new Map(
			Object.values(poiGroups)
				.flat()
				.map((poi) => [poi.id, poi]),
		).values(),
	];
	const categories = [...new Set(allPois.map((poi) => poi.category))].sort();
	const pois = allPois
		.filter((poi) => {
			const normalizedQuery = query.trim().toLocaleLowerCase();
			const matchesQuery =
				matchesPlaceName(poi.name, normalizedQuery, poi.alternateNames) ||
				`${poi.description} ${poi.wikipediaSummary} ${poi.historyNotes}`
					.toLocaleLowerCase()
					.includes(normalizedQuery);
			return matchesQuery && (category === "all" || poi.category === category);
		})
		.sort((first, second) => first.name.localeCompare(second.name));

	return (
		<div className="mx-auto max-w-6xl">
			<div className="mb-6 flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<p className="mb-2 text-xs font-semibold uppercase text-amber-400">
						الدليل الميداني / مصر
					</p>
					<h1 className="text-3xl font-semibold tracking-normal">
						أماكن للزيارة والاستكشاف
					</h1>
					<p className="mt-2 max-w-xl text-sm text-muted-foreground">
						تصفح المعالم والمواقع الطبيعية مع تاريخها وإرشادات الزوار في مكان واحد.
					</p>
				</div>
				<p className="text-sm text-muted-foreground">{pois.length} مكاناً</p>
			</div>

			<div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_15rem]">
				<div className="relative">
					<Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
					<Input
						value={query}
						onChange={(event) => setQuery(event.target.value)}
						placeholder="البحث عن الأماكن"
						aria-label="البحث عن الأماكن"
						className="pl-10"
					/>
				</div>
				<select
					value={category}
					onChange={(event) => setCategory(event.target.value)}
					aria-label="تصفية حسب الفئة"
					className="h-10 rounded-sm border border-input bg-background px-3 text-sm"
				>
					<option value="all">جميع الفئات</option>
					{categories.map((item) => (
						<option key={item} value={item}>
							{getPoiCategoryLabel(item)}
						</option>
					))}
				</select>
			</div>

			{pois.length ? (
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 duration-300">
					{pois.map((poi, index) => (
						<Card
							key={poi.id}
							style={{ animationDelay: `${Math.min(index * 35, 280)}ms` }}
							className="group overflow-hidden rounded-sm border-white/10 bg-white/[0.03] shadow-none transition-colors hover:border-amber-400/50 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-500 motion-safe:transition-[transform,box-shadow] motion-safe:hover:-translate-y-1 motion-safe:hover:shadow-lg"
						>
							<PlaceImagePreview name={poi.name} storedImage={poi.images[0]} />
							<CardHeader className="gap-3">
								<Badge variant="secondary" className="w-fit">
									{getPoiCategoryLabel(poi.category)}
								</Badge>
								<CardTitle className="text-lg">
									<ArabicPlaceName
										name={poi.name}
										arabicName={poi.arabicName}
									/>
								</CardTitle>
								<CardDescription className="line-clamp-3 min-h-15">
									{poi.wikipediaSummary.trim() ||
										poi.description.trim() ||
										"لا يتوفر وصف لهذا المكان حتى الآن."}
								</CardDescription>
							</CardHeader>
							<CardContent>
								<Link
									to="/places/$placeId"
									params={{ placeId: String(poi.id) }}
									className="inline-flex items-center gap-2 text-sm font-medium text-amber-400 hover:text-amber-300"
								>
									اقرأ معلومات المكان <ArrowRight className="size-4" />
								</Link>
							</CardContent>
						</Card>
					))}
				</div>
			) : (
				<p className="border border-dashed border-white/15 p-8 text-center text-sm text-muted-foreground">
					لا توجد أماكن تطابق عوامل التصفية.
				</p>
			)}
		</div>
	);
}
