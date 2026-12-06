import { z } from "zod";

export const adminPoiCategorySchema = z.enum([
	"natural",
	"modern human made",
	"historic human made",
]);

export const adminImageSchema = z.object({
	url: z.string().trim().url().max(2048),
	alt: z.string().max(1000),
	source: z.string().max(500).optional(),
	credit: z.string().max(500).optional(),
});

const stringListSchema = z.array(z.string().trim().min(1).max(500)).max(100);

const nullableUrlSchema = z.string().trim().url().max(2048).nullable();

export const adminPoiSchema = z.object({
	name: z.string().trim().min(1).max(160),
	arabicName: z.string().trim().max(160).nullable(),
	lng: z.number().finite().min(-180).max(180),
	lat: z.number().finite().min(-90).max(90),
	category: adminPoiCategorySchema,
	alternateNames: stringListSchema,
	description: z.string().max(20_000),
	wikipediaSummary: z.string().max(20_000),
	wikipediaUrl: nullableUrlSchema,
	images: z.array(adminImageSchema).max(100),
	infoTips: stringListSchema,
	historyNotes: z.string().max(20_000),
	funActivities: stringListSchema,
	bestVisitSeason: z.string().trim().min(1).max(120),
});

export const adminPlaceSchema = z.object({
	osmId: z.string().trim().min(1).max(120),
	name: z.string().trim().max(200).nullable(),
	category: z.string().trim().min(1).max(120),
	latitude: z.number().finite().min(-90).max(90).nullable(),
	longitude: z.number().finite().min(-180).max(180).nullable(),
	city: z.string().trim().max(160).nullable(),
	phone: z.string().trim().max(120).nullable(),
	website: nullableUrlSchema,
	description: z.string().max(20_000),
	wikipediaUrl: nullableUrlSchema,
	images: z.array(adminImageSchema).max(100),
});

export type AdminPoiInput = z.infer<typeof adminPoiSchema>;
export type AdminPlaceInput = z.infer<typeof adminPlaceSchema>;
