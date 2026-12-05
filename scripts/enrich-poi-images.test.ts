import assert from "node:assert/strict";
import test from "node:test";
import { getPoiImageAdditions } from "./enrich-poi-images.ts";

test("keeps partial image matches when fewer than the requested limit are found", () => {
	assert.deepEqual(
		getPoiImageAdditions(
			[],
			[{ url: "https://images.test/one.jpg", alt: "One", source: "commons:one" }],
			2,
		),
		[{ url: "https://images.test/one.jpg", alt: "One", source: "commons:one" }],
	);
});

test("image additions require a credited source and exclude existing duplicates", () => {
	assert.deepEqual(
		getPoiImageAdditions(
			[
				{
					url: "https://images.test/existing.jpg",
					alt: "Existing",
					source: "commons:existing",
				},
			],
			[
				{
					url: "https://images.test/duplicate.jpg",
					alt: "Duplicate",
					source: "commons:existing",
				},
				{ url: "https://images.test/uncredited.jpg", alt: "Uncredited" },
				{
					url: "https://images.test/one.jpg",
					alt: "One",
					source: "commons:one",
				},
			],
			1,
		),
		[
			{
				url: "https://images.test/one.jpg",
				alt: "One",
				source: "commons:one",
			},
		],
	);
});
