import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { asc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "#/db";
import { authUsers, egyptPois, places } from "#/db/schema";
import { adminPlaceSchema, adminPoiSchema } from "./admin.schemas";
import {
	getAdminStatus,
	loginWithAdminPassword,
	logoutAdmin,
	requireAdminSession,
} from "./admin-auth.server";

function assertSameOrigin() {
	const request = getRequest();
	const origin = request.headers.get("origin");
	if (!origin || new URL(origin).origin !== new URL(request.url).origin) {
		throw new Error("Cross-origin admin request rejected.");
	}
}

const adminMiddleware = createMiddleware({ type: "function" }).server(
	async ({ next }) => {
		const request = getRequest();
		if (request.method !== "GET" && request.method !== "HEAD") {
			assertSameOrigin();
		}
		requireAdminSession();
		setResponseHeader("cache-control", "no-store");
		return next();
	},
);

export const getAdminAccess = createServerFn({ method: "GET" }).handler(
	async () => {
		setResponseHeader("cache-control", "no-store");
		return getAdminStatus();
	},
);

export const loginAdmin = createServerFn({ method: "POST" })
	.validator(z.object({ password: z.string().min(1).max(256) }))
	.handler(async ({ data }) => {
		assertSameOrigin();
		setResponseHeader("cache-control", "no-store");
		return loginWithAdminPassword(data.password);
	});

export const logoutAdminFn = createServerFn({ method: "POST" }).handler(
	async () => {
		assertSameOrigin();
		logoutAdmin();
		return { success: true };
	},
);

export const getAdminData = createServerFn({ method: "GET" })
	.middleware([adminMiddleware])
	.handler(async () => {
		const [poiRows, userRows] = await Promise.all([
			db.select().from(egyptPois).orderBy(asc(egyptPois.id)),
			db
				.select({
					id: authUsers.id,
					name: authUsers.name,
					email: authUsers.email,
					emailVerified: authUsers.emailVerified,
					createdAt: authUsers.createdAt,
				})
				.from(authUsers)
				.orderBy(asc(authUsers.createdAt)),
		]);
		return { pois: poiRows, users: userRows };
	});

export const searchAdminPlaces = createServerFn({ method: "GET" })
	.middleware([adminMiddleware])
	.validator(z.object({ query: z.string().trim().max(120) }))
	.handler(async ({ data }) => {
		const query = data.query;
		const filter = query
			? or(ilike(places.name, `%${query}%`), ilike(places.osmId, `%${query}%`))
			: undefined;
		return db
			.select()
			.from(places)
			.where(filter)
			.orderBy(asc(places.id))
			.limit(100);
	});

export const saveAdminPoi = createServerFn({ method: "POST" })
	.middleware([adminMiddleware])
	.validator(
		z.object({
			id: z.number().int().positive().nullable(),
			poi: adminPoiSchema,
		}),
	)
	.handler(async ({ data }) => {
		if (data.id === null) {
			const [inserted] = await db
				.insert(egyptPois)
				.values(data.poi)
				.returning({ id: egyptPois.id });
			if (!inserted) throw new Error("Could not create POI.");
			return inserted;
		}

		const [updated] = await db
			.update(egyptPois)
			.set(data.poi)
			.where(eq(egyptPois.id, data.id))
			.returning({ id: egyptPois.id });
		if (!updated) throw new Error("POI not found.");
		return updated;
	});

export const deleteAdminPoi = createServerFn({ method: "POST" })
	.middleware([adminMiddleware])
	.validator(z.object({ id: z.number().int().positive() }))
	.handler(async ({ data }) => {
		const [deleted] = await db
			.delete(egyptPois)
			.where(eq(egyptPois.id, data.id))
			.returning({ id: egyptPois.id });
		if (!deleted) throw new Error("POI not found.");
		return { success: true };
	});

export const saveAdminPlace = createServerFn({ method: "POST" })
	.middleware([adminMiddleware])
	.validator(
		z.object({
			id: z.number().int().positive().nullable(),
			place: adminPlaceSchema,
		}),
	)
	.handler(async ({ data }) => {
		const values = {
			...data.place,
			latitude:
				data.place.latitude === null ? null : String(data.place.latitude),
			longitude:
				data.place.longitude === null ? null : String(data.place.longitude),
		};
		if (data.id === null) {
			const [inserted] = await db
				.insert(places)
				.values(values)
				.returning({ id: places.id });
			if (!inserted) throw new Error("Could not create place.");
			return inserted;
		}

		const [updated] = await db
			.update(places)
			.set(values)
			.where(eq(places.id, data.id))
			.returning({ id: places.id });
		if (!updated) throw new Error("Place not found.");
		return updated;
	});

export const deleteAdminPlace = createServerFn({ method: "POST" })
	.middleware([adminMiddleware])
	.validator(z.object({ id: z.number().int().positive() }))
	.handler(async ({ data }) => {
		const [deleted] = await db
			.delete(places)
			.where(eq(places.id, data.id))
			.returning({ id: places.id });
		if (!deleted) throw new Error("Place not found.");
		return { success: true };
	});

export const deleteAdminUser = createServerFn({ method: "POST" })
	.middleware([adminMiddleware])
	.validator(
		z.object({
			id: z.string().min(1).max(200),
			confirmEmail: z.string().email().max(320),
		}),
	)
	.handler(async ({ data }) => {
		const [user] = await db
			.select({ id: authUsers.id, email: authUsers.email })
			.from(authUsers)
			.where(eq(authUsers.id, data.id))
			.limit(1);
		if (!user || user.email !== data.confirmEmail) {
			throw new Error("User confirmation did not match.");
		}
		await db.delete(authUsers).where(eq(authUsers.id, user.id));
		return { success: true };
	});
