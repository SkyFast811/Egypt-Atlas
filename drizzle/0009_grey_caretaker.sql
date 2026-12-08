ALTER TABLE "egypt_pois" ALTER COLUMN "best_visit_season" SET DEFAULT 'من أكتوبر إلى أبريل';--> statement-breakpoint
UPDATE "egypt_pois"
SET "name" = btrim("arabic_name")
WHERE nullif(btrim("arabic_name"), '') IS NOT NULL;--> statement-breakpoint