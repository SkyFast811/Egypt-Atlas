import { useContext, useEffect, useState } from "react";
import { RoutingContext } from "#/lib/routing-context";
import { useMap } from "../ui/map";

type RouteLocation = {
	name: string;
	coordinates: [number, number];
	arabicName?: string | null;
};

type RouteStartLayerProps = {
	locations: RouteLocation[];
	trackedLocation: [number, number] | null;
};

function distanceBetweenKm(first: [number, number], second: [number, number]) {
	const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
	const [firstLongitude, firstLatitude] = first.map(toRadians);
	const [secondLongitude, secondLatitude] = second.map(toRadians);
	const latitudeDifference = secondLatitude - firstLatitude;
	const longitudeDifference = secondLongitude - firstLongitude;
	const haversine = Math.min(
		1,
		Math.sin(latitudeDifference / 2) ** 2 +
			Math.cos(firstLatitude) *
				Math.cos(secondLatitude) *
				Math.sin(longitudeDifference / 2) ** 2,
	);

	return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function findNearestLocation(
	coordinates: [number, number],
	locations: RouteLocation[],
) {
	let nearest: RouteLocation | undefined;
	let nearestDistance = Number.POSITIVE_INFINITY;

	for (const location of locations) {
		const distance = distanceBetweenKm(coordinates, location.coordinates);
		if (distance < nearestDistance) {
			nearest = location;
			nearestDistance = distance;
		}
	}

	return nearest ? { location: nearest, distanceKm: nearestDistance } : null;
}

function RouteStartLayer({ locations, trackedLocation }: RouteStartLayerProps) {
	const { map, isLoaded } = useMap();
	const routingContext = useContext(RoutingContext);
	const selectedPositions = routingContext?.[0] ?? [];
	const setSelectedPositions = routingContext?.[1];
	const [message, setMessage] = useState(
		"انقر بزر الماوس الأيمن على موقعك المتتبع لإضافته بدقة، أو على الخريطة لاختيار أقرب مكان.",
	);

	useEffect(() => {
		if (!map || !isLoaded) return;

		const canvasContainer = map.getCanvasContainer();
		const handleContextMenu = (event: MouseEvent) => {
			event.preventDefault();
			if (!setSelectedPositions) {
				setMessage("سجّل الدخول لبدء مسار من الخريطة.");
				return;
			}

			const bounds = canvasContainer.getBoundingClientRect();
			const clickPoint = [
				event.clientX - bounds.left,
				event.clientY - bounds.top,
			] as [number, number];
			const lngLat = map.unproject(clickPoint);
			const clickedCoordinates: [number, number] = [lngLat.lng, lngLat.lat];
			const trackedPoint = trackedLocation
				? map.project(trackedLocation)
				: null;
			const isTrackedLocation =
				trackedPoint !== null &&
				Math.hypot(
					clickPoint[0] - trackedPoint.x,
					clickPoint[1] - trackedPoint.y,
				) <= 20;
			let location: RouteLocation;
			let distanceKm: number | null = null;
			if (isTrackedLocation && trackedLocation) {
				location = {
					name: "موقعي الحالي",
					coordinates: trackedLocation,
					arabicName: "موقعي الحالي",
				};
			} else {
				const nearest = findNearestLocation(clickedCoordinates, locations);
				if (!nearest) {
					setMessage("لا تتوفر أماكن أو معالم يمكن الوصول إليها.");
					return;
				}
				location = nearest.location;
				distanceKm = nearest.distanceKm;
			}
			const coordinates = location.coordinates;
			if (
				selectedPositions.some(
					(stop) =>
						stop.coordinates[0] === coordinates[0] &&
						stop.coordinates[1] === coordinates[1],
				)
			) {
				setMessage(`${location.name} موجود بالفعل في مسارك.`);
				return;
			}
			if (selectedPositions.length >= 10) {
				setMessage(
					"بلغت هذه الرحلة الحد الأقصى وهو 10 محطات. امسح الرحلة لبدء رحلة أخرى.",
				);
				return;
			}
			const arabicName = location.arabicName?.trim() || undefined;
			const nextStopNumber = selectedPositions.length + 1;
			const displayName = arabicName || location.name;
			setSelectedPositions((current) => [
				...current,
				{
					name: location.name,
					coordinates,
					arabicName,
				},
			]);
			const distanceMessage =
				distanceKm === null
					? ""
					: ` (${distanceKm.toFixed(1)} كم من النقطة المحددة)`;
			setMessage(
				nextStopNumber === 1
					? `تم تعيين نقطة البداية عند ${displayName}${distanceMessage}. انقر بزر الماوس الأيمن مرة أخرى لإضافة محطات.`
					: `تمت إضافة المحطة ${nextStopNumber}: ${displayName}${distanceMessage}. انقر بزر الماوس الأيمن للمتابعة أو تغيير الوجهة.`,
			);
		};

		canvasContainer.addEventListener("contextmenu", handleContextMenu, true);
		return () => {
			canvasContainer.removeEventListener(
				"contextmenu",
				handleContextMenu,
				true,
			);
		};
	}, [
		isLoaded,
		locations,
		map,
		selectedPositions,
		setSelectedPositions,
		trackedLocation,
	]);

	return (
		<div
			aria-live="polite"
			className="absolute bottom-3 left-3 z-20 max-w-[calc(100%-1.5rem)] rounded-md border bg-background/95 px-3 py-2 text-xs shadow-sm"
		>
			{message}
		</div>
	);
}

export default RouteStartLayer;
