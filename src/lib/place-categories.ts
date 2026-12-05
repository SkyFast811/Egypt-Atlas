export const placeCategories = [
	{ id: "all", label: "جميع الأماكن" },
	{ id: "cafe", label: "المقاهي" },
	{ id: "restaurant", label: "المطاعم" },
	{ id: "hotel", label: "الفنادق" },
	{ id: "shop", label: "المحلات" },
	{ id: "other", label: "أخرى" },
] as const;

export type PlaceCategory = (typeof placeCategories)[number]["id"];

export function getPoiCategoryLabel(category: string): string {
	switch (category) {
		case "natural":
			return "معلم طبيعي";
		case "modern human made":
			return "مكان حديث";
		case "historic human made":
			return "موقع تاريخي";
		default:
			return "مكان";
	}
}

export function getPlaceCategory(
	category: string,
): Exclude<PlaceCategory, "all"> {
	const normalizedCategory = category.toLowerCase();
	if (
		normalizedCategory.includes("cafe") ||
		normalizedCategory.includes("coffee")
	) {
		return "cafe";
	}
	if (
		normalizedCategory.includes("restaurant") ||
		normalizedCategory.includes("food") ||
		normalizedCategory.includes("dining")
	) {
		return "restaurant";
	}
	if (
		normalizedCategory.includes("hotel") ||
		normalizedCategory.includes("lodging") ||
		normalizedCategory.includes("hostel") ||
		normalizedCategory.includes("guest house")
	) {
		return "hotel";
	}
	if (
		normalizedCategory.includes("shop") ||
		normalizedCategory.includes("market") ||
		normalizedCategory.includes("store")
	) {
		return "shop";
	}
	return "other";
}
