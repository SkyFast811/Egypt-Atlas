import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, MapPin, Route, Trash2 } from "lucide-react";
import { useContext, useEffect, useState } from "react";
import { ArabicPlaceName } from "#/lib/place-names";
import { RoutingContext } from "#/lib/routing-context";
import { deleteTrip, getSavedTrips, saveTrip } from "#/lib/trips.functions";
import { Button } from "../ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "../ui/card";
import { Input } from "../ui/input";

type PoiName = {
	name: string;
	arabicName: string | null;
	lng: number;
	lat: number;
};

function TripPlanner({ pois }: { pois: PoiName[] }) {
	const routingContext = useContext(RoutingContext);
	const selectedPositions = routingContext?.[0] ?? [];
	const setSelectedPositions = routingContext?.[1];
	const [tripName, setTripName] = useState("");
	const queryClient = useQueryClient();
	const savedTrips = useQuery({
		queryKey: ["saved-trips"],
		queryFn: () => getSavedTrips(),
	});
	const saveMutation = useMutation({
		mutationFn: () =>
			saveTrip({
				data: { name: tripName, stops: selectedPositions },
			}),
		onSuccess: async () => {
			setTripName("");
			await queryClient.invalidateQueries({ queryKey: ["saved-trips"] });
		},
	});
	const deleteMutation = useMutation({
		mutationFn: (tripId: number) => deleteTrip({ data: { tripId } }),
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: ["saved-trips"] });
		},
	});

	useEffect(() => {
		if (saveMutation.error) {
			console.error("Could not save trip.", saveMutation.error);
		}
	}, [saveMutation.error]);

	useEffect(() => {
		if (deleteMutation.error) {
			console.error("Could not delete trip.", deleteMutation.error);
		}
	}, [deleteMutation.error]);

	useEffect(() => {
		if (savedTrips.error) {
			console.error("Could not load saved trips.", savedTrips.error);
		}
	}, [savedTrips.error]);

	const reorderStop = (index: number, offset: -1 | 1) => {
		const nextIndex = index + offset;
		if (
			!setSelectedPositions ||
			nextIndex < 0 ||
			nextIndex >= selectedPositions.length
		) {
			return;
		}
		setSelectedPositions((current) => {
			const reordered = [...current];
			[reordered[index], reordered[nextIndex]] = [
				reordered[nextIndex],
				reordered[index],
			];
			return reordered;
		});
	};
	const getStopArabicName = (stop: {
		name: string;
		coordinates: [number, number];
		arabicName?: string | null;
	}) => {
		const savedArabicName = stop.arabicName?.trim();
		if (savedArabicName) return savedArabicName;

		const poi =
			pois.find(
				(candidate) =>
					candidate.name === stop.name && candidate.arabicName?.trim(),
			) ??
			pois.find(
				(candidate) =>
					Math.abs(candidate.lng - stop.coordinates[0]) < 0.00001 &&
					Math.abs(candidate.lat - stop.coordinates[1]) < 0.00001,
			);
		const arabicName = poi?.arabicName?.trim();
		if (arabicName) return arabicName;
		return poi && /[\u0600-\u06ff]/u.test(poi.name) ? poi.name : undefined;
	};

	return (
		<Card className="mb-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 duration-300">
			<CardHeader className="gap-1">
				<CardTitle className="flex items-center gap-2">
					<Route className="size-4" />
					خطط لرحلة
				</CardTitle>
				<CardDescription>
					انقر بزر الماوس الأيمن على الخريطة لتوجيهك إلى أقرب مكان وإضافة محطات.
					حتى 10 محطات؛ المحطة الأخيرة هي الوجهة.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				{selectedPositions.length > 0 ? (
					<ol className="space-y-2">
						{selectedPositions.map((stop, index) => (
							<li
								key={`${stop.coordinates[0]}-${stop.coordinates[1]}`}
								className="flex items-center gap-2 rounded-md border p-2"
							>
								<MapPin className="text-muted-foreground size-4 shrink-0" />
								<span className="min-w-0 flex-1 truncate text-sm">
									<span className="text-muted-foreground mr-1">
										{index === 0 ? "البداية:" : `محطة ${index}:`}
									</span>
									<ArabicPlaceName
										name={stop.name}
										arabicName={getStopArabicName(stop)}
									/>
								</span>
								<Button
									type="button"
									variant="ghost"
									size="icon-xs"
									aria-label={`نقل ${stop.name} إلى الأعلى`}
									disabled={index === 0}
									onClick={() => reorderStop(index, -1)}
								>
									<ArrowUp />
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="icon-xs"
									aria-label={`نقل ${stop.name} إلى الأسفل`}
									disabled={index === selectedPositions.length - 1}
									onClick={() => reorderStop(index, 1)}
								>
									<ArrowDown />
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="icon-xs"
									aria-label={`إزالة ${stop.name}`}
									onClick={() =>
										setSelectedPositions?.((current) =>
											current.filter(
												(_, currentIndex) => currentIndex !== index,
											),
										)
									}
								>
									<Trash2 />
								</Button>
							</li>
						))}
					</ol>
				) : (
					<p className="text-muted-foreground text-sm">
						انقر بزر الماوس الأيمن على الخريطة لإضافة أقرب مكان إلى رحلتك.
					</p>
				)}

				{selectedPositions.length >= 10 && (
					<p className="text-muted-foreground text-xs">
						بلغت هذه الرحلة الحد الأقصى وهو 10 محطات.
					</p>
				)}

				<div className="flex flex-col gap-2 sm:flex-row">
					<Button
						type="button"
						variant="outline"
						disabled={selectedPositions.length === 0}
						onClick={() => setSelectedPositions?.([])}
					>
						مسح الرحلة
					</Button>
					<Input
						value={tripName}
						onChange={(event) => setTripName(event.target.value)}
						placeholder="اسم هذه الرحلة"
						aria-label="اسم هذه الرحلة"
						maxLength={100}
					/>
					<Button
						type="button"
						disabled={
							selectedPositions.length < 2 ||
							!tripName.trim() ||
							saveMutation.isPending
						}
						onClick={() => saveMutation.mutate()}
					>
						{saveMutation.isPending ? "جارٍ الحفظ..." : "حفظ الرحلة"}
					</Button>
				</div>

				{saveMutation.error && (
					<p role="alert" className="text-destructive text-sm">
						تعذر حفظ الرحلة. حاول مرة أخرى.
					</p>
				)}
				{deleteMutation.error && (
					<p role="alert" className="text-destructive text-sm">
						تعذر حذف الرحلة. حاول مرة أخرى.
					</p>
				)}
				{savedTrips.error && (
					<p role="alert" className="text-destructive text-sm">
						تعذر تحميل الرحلات المحفوظة. حاول مرة أخرى.
					</p>
				)}

				<div className="space-y-2 border-t pt-3">
					<h3 className="text-sm font-semibold">رحلاتك المحفوظة</h3>
					{savedTrips.isPending ? (
						<p className="text-muted-foreground text-sm">
							جارٍ تحميل الرحلات...
						</p>
					) : savedTrips.data?.length ? (
						<ul className="space-y-2">
							{savedTrips.data.map((trip) => (
								<li
									key={trip.id}
									className="flex items-center gap-2 rounded-md border p-2"
								>
									<button
										type="button"
										className="min-w-0 flex-1 truncate text-left text-sm hover:underline"
										onClick={() => setSelectedPositions?.(trip.stops)}
									>
										{trip.name}
										<span className="text-muted-foreground ml-2 text-xs">
											{trip.stops.length} محطات
										</span>
									</button>
									<Button
										type="button"
										variant="ghost"
										size="icon-xs"
										aria-label={`حذف رحلة ${trip.name}`}
										disabled={deleteMutation.isPending}
										onClick={() => deleteMutation.mutate(trip.id)}
									>
										<Trash2 />
									</Button>
								</li>
							))}
						</ul>
					) : (
						<p className="text-muted-foreground text-sm">
							لم تحفظ أي رحلات حتى الآن.
						</p>
					)}
				</div>
			</CardContent>
		</Card>
	);
}

export default TripPlanner;
