import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
	ArrowLeft,
	CalendarDays,
	ExternalLink,
	Image as ImageIcon,
	Lightbulb,
	MapPin,
	Sparkles,
} from "lucide-react";
import { PlaceMarkdown } from "#/components/custom/PlaceMarkdown";
import { Badge } from "#/components/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/components/ui/card";
import { ArabicPlaceName } from "#/lib/place-names";
import { getPoiCategoryLabel } from "#/lib/place-categories";
import { getEgyptPoiById } from "./-index.functions";

export const Route = createFileRoute("/places/$placeId")({
	loader: async ({ params }) => {
		const id = Number(params.placeId);
		if (!Number.isSafeInteger(id) || id < 1) throw notFound();
		const poi = await getEgyptPoiById({ data: { id } });
		if (!poi) throw notFound();
		return poi;
	},
	notFoundComponent: () => (
		<div className="mx-auto max-w-2xl py-16 text-center">
			<h1 className="text-2xl font-semibold">المكان غير موجود</h1>
			<p className="mt-2 text-sm text-muted-foreground">
				ربما تمت إزالة هذا المكان أو أن الرابط غير صحيح.
			</p>
			<Link
				to="/places"
				className="mt-5 inline-flex items-center gap-2 text-sm text-amber-400"
			>
				<ArrowLeft className="size-4" /> تصفح الأماكن
			</Link>
		</div>
	),
	component: PlaceDetailComponent,
});

function PlaceDetailComponent() {
	const poi = Route.useLoaderData();
	const wikipediaSummary = poi.wikipediaSummary.trim();
	const description = poi.description.trim();
	const overview = wikipediaSummary || description;
	const wikipediaLinkLabel = poi.wikipediaUrl?.includes("Special:Search")
		? "ابحث عن هذا المكان في ويكيبيديا العربية"
		: "اقرأ المقال في ويكيبيديا العربية";
	const historyNotes = !poi.historyNotes.startsWith(
		`For ${poi.name}, use on-site interpretation`,
	)
		? poi.historyNotes.trim()
		: "";
	const infoTips = poi.infoTips.filter(
		(tip) =>
			!tip.startsWith("Check current opening times, ticket rules") &&
			!tip.startsWith(
				"Bring water, sun protection, and comfortable footwear",
			) &&
			!tip.startsWith("Respect conservation boundaries and local customs"),
	);
	const funActivities = poi.funActivities.filter(
		(activity) =>
			!activity.startsWith("Take a slow observation walk") &&
			!activity.startsWith("Make a short photo or sketch journal") &&
			!activity.startsWith("Pair the visit with a nearby museum"),
	);

	return (
		<article className="mx-auto max-w-5xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 duration-300">
			<Link
				to="/places"
				className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-white"
			>
				<ArrowLeft className="size-4" /> جميع الأماكن
			</Link>
			<div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.8fr)]">
				<Card className="overflow-hidden rounded-sm border-white/10 bg-white/[0.03] shadow-none">
					{poi.images.length > 0 ? (
						<div className="grid gap-1">
							{poi.images.slice(0, 1).map((image) => (
								<figure key={image.url} className="group overflow-hidden">
									<img
										className="h-64 w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03] sm:h-80"
										src={image.url}
										alt={image.alt || poi.name}
										loading="lazy"
									/>
									<figcaption className="flex items-center justify-between gap-3 px-5 pt-2 text-xs text-muted-foreground">
										<span>{image.credit ? `الصورة: ${image.credit}` : ""}</span>
										{image.source && (
											<a
												href={image.source}
												target="_blank"
												rel="noreferrer"
												className="inline-flex shrink-0 items-center gap-1 hover:text-foreground"
											>
												مصدر الصورة <ExternalLink className="size-3" />
											</a>
										)}
									</figcaption>
								</figure>
							))}
							{poi.images.length > 1 && (
								<div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
									{poi.images.slice(1, 24).map((image) => (
										<figure
											key={image.url}
											className="group min-w-0 overflow-hidden"
										>
											<img
												className="h-32 w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105 sm:h-40"
												src={image.url}
												alt={image.alt || poi.name}
												loading="lazy"
											/>
											<figcaption className="flex flex-wrap items-center justify-between gap-1 px-2 py-1 text-[10px] text-muted-foreground">
												<span className="truncate">
													{image.credit || image.alt}
												</span>
												{image.source && (
													<a
														href={image.source}
														target="_blank"
														rel="noreferrer"
														aria-label={`مصدر صورة ${image.alt}`}
														className="inline-flex shrink-0 items-center gap-1 hover:text-foreground"
													>
														المصدر <ExternalLink className="size-3" />
													</a>
												)}
											</figcaption>
										</figure>
									))}
								</div>
							)}
						</div>
					) : (
						<div className="flex min-h-48 flex-col items-center justify-center gap-2 bg-white/[0.03] text-sm text-muted-foreground">
							<ImageIcon className="size-6" />
							<span>لا توجد صور محفوظة لهذا المكان حتى الآن.</span>
						</div>
					)}
					<CardHeader className="gap-3">
						<Badge variant="secondary" className="w-fit">
							{getPoiCategoryLabel(poi.category)}
						</Badge>
						<CardTitle className="text-3xl leading-tight">
							<ArabicPlaceName name={poi.name} arabicName={poi.arabicName} />
						</CardTitle>
						<CardDescription className="text-base leading-7">
							{overview ? (
								<PlaceMarkdown className="line-clamp-3 text-base leading-7">
									{overview}
								</PlaceMarkdown>
							) : (
								"لا يوجد وصف محفوظ لهذا المكان حتى الآن."
							)}
						</CardDescription>
						{poi.wikipediaUrl && (
							<a
								href={poi.wikipediaUrl}
								target="_blank"
								rel="noreferrer"
								className="inline-flex items-center gap-1 text-sm text-amber-400 hover:underline"
							>
								{wikipediaLinkLabel}
								<ExternalLink className="size-3.5" />
							</a>
						)}
					</CardHeader>
				</Card>

				<div className="grid content-start gap-4">
					<Card className="rounded-sm border-white/10 bg-white/[0.03] shadow-none motion-safe:transition-[transform,border-color] motion-safe:duration-300 motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-amber-400/30">
						<CardHeader className="grid-cols-[auto_1fr] items-center gap-3">
							<CalendarDays className="size-5 text-amber-400" />
							<div>
								<CardTitle className="text-base">أفضل وقت للزيارة</CardTitle>
								<CardDescription className="mt-1">
									{poi.bestVisitSeason}
								</CardDescription>
							</div>
						</CardHeader>
					</Card>
					<Card className="rounded-sm border-white/10 bg-white/[0.03] shadow-none motion-safe:transition-[transform,border-color] motion-safe:duration-300 motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-amber-400/30">
						<CardHeader className="grid-cols-[auto_1fr] items-center gap-3">
							<MapPin className="size-5 text-amber-400" />
							<div>
								<CardTitle className="text-base">إحداثيات الخريطة</CardTitle>
								<CardDescription className="mt-1">
									{poi.lat.toFixed(5)}, {poi.lng.toFixed(5)}
								</CardDescription>
							</div>
						</CardHeader>
					</Card>
				</div>
			</div>

			<div className="mt-5 grid gap-5 lg:grid-cols-2">
				<Card className="rounded-sm border-white/10 bg-white/[0.03] shadow-none motion-safe:transition-[transform,border-color] motion-safe:duration-300 motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-amber-400/30">
					<CardHeader>
						<CardTitle className="text-base">
							التاريخ والخلفية
						</CardTitle>
						<CardDescription>
							معلومات المكان المحفوظة في قاعدة بيانات أطلس مصر.
						</CardDescription>
					</CardHeader>
					<CardContent>
						{historyNotes || overview ? (
							<>
								<PlaceMarkdown>{historyNotes || overview}</PlaceMarkdown>
								{poi.wikipediaUrl && (
									<a
										href={poi.wikipediaUrl}
										target="_blank"
										rel="noreferrer"
										className="mt-4 inline-flex items-center gap-1 text-sm text-amber-400 hover:underline"
									>
										{wikipediaLinkLabel}
										<ExternalLink className="size-3.5" />
									</a>
								)}
							</>
						) : (
							<p className="text-sm text-muted-foreground">
								لا يوجد تاريخ أو معلومات خلفية محفوظة لهذا المكان حتى الآن.
							</p>
						)}
					</CardContent>
				</Card>

				<Card className="rounded-sm border-white/10 bg-white/[0.03] shadow-none motion-safe:transition-[transform,border-color] motion-safe:duration-300 motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-amber-400/30">
					<CardHeader>
						<CardTitle className="text-base">
							الأنشطة ودليل الزائر
						</CardTitle>
						<CardDescription>
							إرشادات الأنشطة والزيارة المحفوظة لهذا المكان.
						</CardDescription>
					</CardHeader>
					<CardContent>
						{infoTips.length > 0 || funActivities.length > 0 ? (
							<>
								{infoTips.length > 0 && (
									<div className="mb-5">
										<h3 className="mb-2 flex items-center gap-2 text-sm font-medium">
											<Lightbulb className="size-4 text-amber-400" />
											إرشادات الزائر
										</h3>
										<ul className="grid gap-2 text-sm leading-6 text-muted-foreground">
											{infoTips.map((tip) => (
												<li key={tip}>
													<PlaceMarkdown>{tip}</PlaceMarkdown>
												</li>
											))}
										</ul>
									</div>
								)}
								{funActivities.length > 0 && (
									<div>
										<h3 className="mb-2 flex items-center gap-2 text-sm font-medium">
											<Sparkles className="size-4 text-amber-400" />
											أنشطة مقترحة
										</h3>
										<ul className="grid gap-2 text-sm leading-6 text-muted-foreground">
											{funActivities.map((activity) => (
												<li key={activity}>
													<PlaceMarkdown>{activity}</PlaceMarkdown>
												</li>
											))}
										</ul>
									</div>
								)}
							</>
						) : (
							<p className="text-sm text-muted-foreground">
								لا توجد إرشادات أو أنشطة محفوظة لهذا المكان حتى الآن.
							</p>
						)}
					</CardContent>
				</Card>
			</div>
		</article>
	);
}
