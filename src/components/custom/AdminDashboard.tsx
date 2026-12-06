import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "#/components/ui/card";
import { Input } from "#/components/ui/input";
import { Textarea } from "#/components/ui/textarea";
import {
	deleteAdminPlace,
	deleteAdminPoi,
	deleteAdminUser,
	getAdminData,
	saveAdminPlace,
	saveAdminPoi,
	searchAdminPlaces,
} from "#/lib/admin.functions";
import {
	type AdminPlaceInput,
	type AdminPoiInput,
	adminPlaceSchema,
	adminPoiSchema,
} from "#/lib/admin.schemas";

type AdminData = Awaited<ReturnType<typeof getAdminData>>;
type AdminPoi = AdminData["pois"][number];
type AdminPlace = Awaited<ReturnType<typeof searchAdminPlaces>>[number];
type AdminUser = AdminData["users"][number];
type AdminTab = "pois" | "places" | "users";

type PoiForm = {
	name: string;
	arabicName: string;
	lng: string;
	lat: string;
	category: string;
	alternateNames: string;
	description: string;
	wikipediaSummary: string;
	wikipediaUrl: string;
	images: string;
	infoTips: string;
	historyNotes: string;
	funActivities: string;
	bestVisitSeason: string;
};

type PlaceForm = {
	osmId: string;
	name: string;
	category: string;
	latitude: string;
	longitude: string;
	city: string;
	phone: string;
	website: string;
	description: string;
	wikipediaUrl: string;
	images: string;
};

const EMPTY_POI_FORM: PoiForm = {
	name: "",
	arabicName: "",
	lng: "",
	lat: "",
	category: "historic human made",
	alternateNames: "",
	description: "",
	wikipediaSummary: "",
	wikipediaUrl: "",
	images: "[]",
	infoTips: "",
	historyNotes: "",
	funActivities: "",
	bestVisitSeason: "من أكتوبر إلى أبريل",
};

const EMPTY_PLACE_FORM: PlaceForm = {
	osmId: "",
	name: "",
	category: "",
	latitude: "",
	longitude: "",
	city: "",
	phone: "",
	website: "",
	description: "",
	wikipediaUrl: "",
	images: "[]",
};

function getErrorMessage(error: unknown) {
	return error instanceof Error ? error.message : "تعذرت إكمال العملية.";
}

function parseJson(text: string): unknown {
	return JSON.parse(text);
}

function toLines(values: string[]) {
	return values.join("\n");
}

function poiToForm(poi: AdminPoi): PoiForm {
	return {
		name: poi.name,
		arabicName: poi.arabicName ?? "",
		lng: String(poi.lng),
		lat: String(poi.lat),
		category: poi.category,
		alternateNames: toLines(poi.alternateNames),
		description: poi.description,
		wikipediaSummary: poi.wikipediaSummary,
		wikipediaUrl: poi.wikipediaUrl ?? "",
		images: JSON.stringify(poi.images, null, 2),
		infoTips: toLines(poi.infoTips),
		historyNotes: poi.historyNotes,
		funActivities: toLines(poi.funActivities),
		bestVisitSeason: poi.bestVisitSeason,
	};
}

function placeToForm(place: AdminPlace): PlaceForm {
	return {
		osmId: place.osmId,
		name: place.name ?? "",
		category: place.category,
		latitude: place.latitude === null ? "" : String(place.latitude),
		longitude: place.longitude === null ? "" : String(place.longitude),
		city: place.city ?? "",
		phone: place.phone ?? "",
		website: place.website ?? "",
		description: place.description,
		wikipediaUrl: place.wikipediaUrl ?? "",
		images: JSON.stringify(place.images, null, 2),
	};
}

function textList(value: string) {
	return value
		.split(/\r?\n/)
		.map((item) => item.trim())
		.filter(Boolean);
}

function AdminField({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<fieldset className="grid min-w-0 gap-1 border-0 p-0 text-sm">
			<legend className="font-medium">{label}</legend>
			{children}
		</fieldset>
	);
}

function AdminDashboard({ onLogout }: { onLogout: () => Promise<void> }) {
	const [tab, setTab] = useState<AdminTab>("pois");
	const [poiId, setPoiId] = useState<number | null>(null);
	const [poiForm, setPoiForm] = useState(EMPTY_POI_FORM);
	const [placeId, setPlaceId] = useState<number | null>(null);
	const [placeForm, setPlaceForm] = useState(EMPTY_PLACE_FORM);
	const [placeSearch, setPlaceSearch] = useState("");
	const [message, setMessage] = useState("");
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const queryClient = useQueryClient();
	const dataQuery = useQuery({
		queryKey: ["admin-data"],
		queryFn: () => getAdminData(),
	});
	const placesQuery = useQuery({
		queryKey: ["admin-places", placeSearch],
		queryFn: () => searchAdminPlaces({ data: { query: placeSearch } }),
		enabled: tab === "places",
	});
	const savePoiFn = useServerFn(saveAdminPoi);
	const deletePoiFn = useServerFn(deleteAdminPoi);
	const savePlaceFn = useServerFn(saveAdminPlace);
	const deletePlaceFn = useServerFn(deleteAdminPlace);
	const deleteUserFn = useServerFn(deleteAdminUser);

	const runAction = async (action: () => Promise<unknown>) => {
		setBusy(true);
		setError("");
		setMessage("");
		try {
			await action();
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["admin-data"] }),
				queryClient.invalidateQueries({ queryKey: ["admin-places"] }),
			]);
			setMessage("تم حفظ التغييرات.");
		} catch (actionError) {
			setError(getErrorMessage(actionError));
		} finally {
			setBusy(false);
		}
	};

	const updatePoiField = (key: keyof PoiForm, value: string) => {
		setPoiForm((current) => ({ ...current, [key]: value }));
	};

	const updatePlaceField = (key: keyof PlaceForm, value: string) => {
		setPlaceForm((current) => ({ ...current, [key]: value }));
	};

	const submitPoi = async (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		await runAction(async () => {
			const poi: AdminPoiInput = adminPoiSchema.parse({
				...poiForm,
				arabicName: poiForm.arabicName.trim() || null,
				lng: Number(poiForm.lng),
				lat: Number(poiForm.lat),
				alternateNames: textList(poiForm.alternateNames),
				wikipediaUrl: poiForm.wikipediaUrl.trim() || null,
				images: adminPoiSchema.shape.images.parse(parseJson(poiForm.images)),
				infoTips: textList(poiForm.infoTips),
				funActivities: textList(poiForm.funActivities),
			});
			const saved = await savePoiFn({ data: { id: poiId, poi } });
			setPoiId(saved.id);
		});
	};

	const submitPlace = async (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		await runAction(async () => {
			const place: AdminPlaceInput = adminPlaceSchema.parse({
				...placeForm,
				name: placeForm.name.trim() || null,
				latitude: placeForm.latitude.trim() ? Number(placeForm.latitude) : null,
				longitude: placeForm.longitude.trim()
					? Number(placeForm.longitude)
					: null,
				city: placeForm.city.trim() || null,
				phone: placeForm.phone.trim() || null,
				website: placeForm.website.trim() || null,
				wikipediaUrl: placeForm.wikipediaUrl.trim() || null,
				images: adminPlaceSchema.shape.images.parse(
					parseJson(placeForm.images),
				),
			});
			const saved = await savePlaceFn({ data: { id: placeId, place } });
			setPlaceId(saved.id);
		});
	};

	const deletePoi = async () => {
		if (!poiId || !window.confirm("هل تريد حذف هذا المعلم نهائياً؟")) return;
		await runAction(async () => {
			await deletePoiFn({ data: { id: poiId } });
			setPoiId(null);
			setPoiForm(EMPTY_POI_FORM);
		});
	};

	const deletePlace = async () => {
		if (!placeId || !window.confirm("هل تريد حذف هذا المكان نهائياً؟")) return;
		await runAction(async () => {
			await deletePlaceFn({ data: { id: placeId } });
			setPlaceId(null);
			setPlaceForm(EMPTY_PLACE_FORM);
		});
	};

	const deleteUser = async (user: AdminUser) => {
		const confirmation = window.prompt(
			`اكتب البريد الإلكتروني لتأكيد حذف ${user.name}:`,
		);
		if (confirmation === null) return;
		await runAction(() =>
			deleteUserFn({
				data: { id: user.id, confirmEmail: confirmation.trim() },
			}),
		);
	};

	const pois = dataQuery.data?.pois ?? [];
	const users = dataQuery.data?.users ?? [];
	const placesList = placesQuery.data ?? [];

	return (
		<div className="space-y-4" dir="rtl">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold">لوحة الإدارة</h1>
					<p className="text-muted-foreground text-sm">
						إدارة المعالم والمحتوى والأماكن والحسابات.
					</p>
				</div>
				<Button type="button" variant="outline" onClick={() => void onLogout()}>
					تسجيل الخروج من الإدارة
				</Button>
			</div>

			<div className="flex flex-wrap gap-2" role="tablist">
				{(
					[
						["pois", "المعالم والمحتوى"],
						["places", "الأماكن المستوردة"],
						["users", "المستخدمون"],
					] as const
				).map(([id, label]) => (
					<Button
						key={id}
						type="button"
						variant={tab === id ? "default" : "outline"}
						onClick={() => setTab(id)}
					>
						{label}
					</Button>
				))}
			</div>

			{message && (
				<output className="text-sm text-emerald-400">{message}</output>
			)}
			{error && (
				<p role="alert" className="text-destructive text-sm">
					{error}
				</p>
			)}
			{dataQuery.error && (
				<p role="alert" className="text-destructive text-sm">
					تعذر تحميل بيانات الإدارة: {getErrorMessage(dataQuery.error)}
				</p>
			)}

			{tab === "pois" && (
				<div className="grid gap-4 lg:grid-cols-[minmax(16rem,1fr)_2fr]">
					<Card>
						<CardHeader>
							<CardTitle>المعالم ({pois.length})</CardTitle>
						</CardHeader>
						<CardContent className="max-h-[70vh] space-y-2 overflow-y-auto">
							<Button
								type="button"
								variant="outline"
								className="w-full"
								onClick={() => {
									setPoiId(null);
									setPoiForm(EMPTY_POI_FORM);
								}}
							>
								إضافة معلم
							</Button>
							{pois.map((poi) => (
								<button
									key={poi.id}
									type="button"
									className={`w-full rounded-md border p-2 text-right text-sm ${
										poi.id === poiId ? "border-amber-400" : "border-border"
									}`}
									onClick={() => {
										setPoiId(poi.id);
										setPoiForm(poiToForm(poi));
									}}
								>
									<span className="block truncate font-medium">{poi.name}</span>
									<span className="text-muted-foreground block truncate">
										{poi.arabicName || "لا يوجد اسم عربي محفوظ"}
									</span>
								</button>
							))}
						</CardContent>
					</Card>

					<Card>
						<CardHeader>
							<CardTitle>
								{poiId === null ? "إضافة معلم" : `تعديل المعلم #${poiId}`}
							</CardTitle>
						</CardHeader>
						<CardContent>
							<form className="grid gap-3 md:grid-cols-2" onSubmit={submitPoi}>
								<AdminField label="الاسم">
									<Input
										required
										value={poiForm.name}
										onChange={(event) =>
											updatePoiField("name", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="الاسم العربي">
									<Input
										value={poiForm.arabicName}
										onChange={(event) =>
											updatePoiField("arabicName", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="خط الطول">
									<Input
										required
										type="number"
										step="any"
										value={poiForm.lng}
										onChange={(event) =>
											updatePoiField("lng", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="خط العرض">
									<Input
										required
										type="number"
										step="any"
										value={poiForm.lat}
										onChange={(event) =>
											updatePoiField("lat", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="الفئة">
									<select
										className="h-9 rounded-md border border-input bg-background px-3 text-sm"
										value={poiForm.category}
										onChange={(event) =>
											updatePoiField("category", event.target.value)
										}
									>
										<option value="natural">طبيعي</option>
										<option value="modern human made">حديث</option>
										<option value="historic human made">تاريخي</option>
									</select>
								</AdminField>
								<AdminField label="أفضل موسم للزيارة">
									<Input
										value={poiForm.bestVisitSeason}
										onChange={(event) =>
											updatePoiField("bestVisitSeason", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="الأسماء البديلة (اسم في كل سطر)">
									<Textarea
										value={poiForm.alternateNames}
										onChange={(event) =>
											updatePoiField("alternateNames", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="رابط ويكيبيديا">
									<Input
										type="url"
										value={poiForm.wikipediaUrl}
										onChange={(event) =>
											updatePoiField("wikipediaUrl", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="الوصف">
									<Textarea
										value={poiForm.description}
										onChange={(event) =>
											updatePoiField("description", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="ملخص ويكيبيديا">
									<Textarea
										value={poiForm.wikipediaSummary}
										onChange={(event) =>
											updatePoiField("wikipediaSummary", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="ملاحظات تاريخية">
									<Textarea
										value={poiForm.historyNotes}
										onChange={(event) =>
											updatePoiField("historyNotes", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="نصائح (واحدة في كل سطر)">
									<Textarea
										value={poiForm.infoTips}
										onChange={(event) =>
											updatePoiField("infoTips", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="أنشطة (واحدة في كل سطر)">
									<Textarea
										value={poiForm.funActivities}
										onChange={(event) =>
											updatePoiField("funActivities", event.target.value)
										}
									/>
								</AdminField>
								<div className="md:col-span-2">
									<AdminField label="الصور بصيغة JSON">
										<Textarea
											className="min-h-32 font-mono text-xs"
											value={poiForm.images}
											onChange={(event) =>
												updatePoiField("images", event.target.value)
											}
										/>
									</AdminField>
								</div>
								<div className="flex gap-2 md:col-span-2">
									<Button type="submit" disabled={busy}>
										{busy ? "جارٍ الحفظ..." : "حفظ المعلم"}
									</Button>
									{poiId !== null && (
										<Button
											type="button"
											variant="destructive"
											disabled={busy}
											onClick={() => void deletePoi()}
										>
											حذف المعلم
										</Button>
									)}
								</div>
							</form>
						</CardContent>
					</Card>
				</div>
			)}

			{tab === "places" && (
				<div className="grid gap-4 lg:grid-cols-[minmax(16rem,1fr)_2fr]">
					<Card>
						<CardHeader>
							<CardTitle>الأماكن المستوردة</CardTitle>
						</CardHeader>
						<CardContent className="space-y-2">
							<Input
								placeholder="ابحث بالاسم أو OSM ID"
								value={placeSearch}
								onChange={(event) => setPlaceSearch(event.target.value)}
							/>
							<Button
								type="button"
								variant="outline"
								className="w-full"
								onClick={() => {
									setPlaceId(null);
									setPlaceForm(EMPTY_PLACE_FORM);
								}}
							>
								إضافة مكان
							</Button>
							<div className="max-h-[60vh] space-y-2 overflow-y-auto">
								{placesList.map((place) => (
									<button
										key={place.id}
										type="button"
										className={`w-full rounded-md border p-2 text-right text-sm ${
											place.id === placeId
												? "border-amber-400"
												: "border-border"
										}`}
										onClick={() => {
											setPlaceId(place.id);
											setPlaceForm(placeToForm(place));
										}}
									>
										<span className="block truncate font-medium">
											{place.name || place.osmId}
										</span>
										<span className="text-muted-foreground block truncate">
											{place.category}
										</span>
									</button>
								))}
							</div>
							{placesQuery.error && (
								<p role="alert" className="text-destructive text-sm">
									تعذر تحميل الأماكن: {getErrorMessage(placesQuery.error)}
								</p>
							)}
						</CardContent>
					</Card>

					<Card>
						<CardHeader>
							<CardTitle>
								{placeId === null ? "إضافة مكان" : `تعديل المكان #${placeId}`}
							</CardTitle>
						</CardHeader>
						<CardContent>
							<form
								className="grid gap-3 md:grid-cols-2"
								onSubmit={submitPlace}
							>
								<AdminField label="OSM ID">
									<Input
										required
										value={placeForm.osmId}
										onChange={(event) =>
											updatePlaceField("osmId", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="الاسم">
									<Input
										value={placeForm.name}
										onChange={(event) =>
											updatePlaceField("name", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="الفئة">
									<Input
										required
										value={placeForm.category}
										onChange={(event) =>
											updatePlaceField("category", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="المدينة">
									<Input
										value={placeForm.city}
										onChange={(event) =>
											updatePlaceField("city", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="خط الطول">
									<Input
										type="number"
										step="any"
										value={placeForm.longitude}
										onChange={(event) =>
											updatePlaceField("longitude", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="خط العرض">
									<Input
										type="number"
										step="any"
										value={placeForm.latitude}
										onChange={(event) =>
											updatePlaceField("latitude", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="الهاتف">
									<Input
										value={placeForm.phone}
										onChange={(event) =>
											updatePlaceField("phone", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="الموقع الإلكتروني">
									<Input
										type="url"
										value={placeForm.website}
										onChange={(event) =>
											updatePlaceField("website", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="رابط ويكيبيديا">
									<Input
										type="url"
										value={placeForm.wikipediaUrl}
										onChange={(event) =>
											updatePlaceField("wikipediaUrl", event.target.value)
										}
									/>
								</AdminField>
								<AdminField label="الوصف">
									<Textarea
										value={placeForm.description}
										onChange={(event) =>
											updatePlaceField("description", event.target.value)
										}
									/>
								</AdminField>
								<div className="md:col-span-2">
									<AdminField label="الصور بصيغة JSON">
										<Textarea
											className="min-h-32 font-mono text-xs"
											value={placeForm.images}
											onChange={(event) =>
												updatePlaceField("images", event.target.value)
											}
										/>
									</AdminField>
								</div>
								<div className="flex gap-2 md:col-span-2">
									<Button type="submit" disabled={busy}>
										{busy ? "جارٍ الحفظ..." : "حفظ المكان"}
									</Button>
									{placeId !== null && (
										<Button
											type="button"
											variant="destructive"
											disabled={busy}
											onClick={() => void deletePlace()}
										>
											حذف المكان
										</Button>
									)}
								</div>
							</form>
						</CardContent>
					</Card>
				</div>
			)}

			{tab === "users" && (
				<Card>
					<CardHeader>
						<CardTitle>حسابات المستخدمين ({users.length})</CardTitle>
					</CardHeader>
					<CardContent className="space-y-2">
						{users.map((user) => (
							<div
								key={user.id}
								className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
							>
								<div className="min-w-0">
									<p className="truncate font-medium">{user.name}</p>
									<p className="text-muted-foreground truncate text-sm">
										{user.email}
									</p>
								</div>
								<div className="flex items-center gap-3">
									<span className="text-muted-foreground text-xs">
										{user.emailVerified ? "بريد موثق" : "بريد غير موثق"}
									</span>
									<Button
										type="button"
										variant="destructive"
										size="sm"
										disabled={busy}
										onClick={() => void deleteUser(user)}
									>
										حذف الحساب
									</Button>
								</div>
							</div>
						))}
					</CardContent>
				</Card>
			)}
		</div>
	);
}

export default AdminDashboard;
