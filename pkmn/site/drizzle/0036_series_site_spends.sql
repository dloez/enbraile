ALTER TABLE "series" ADD COLUMN "site_spends" boolean DEFAULT true NOT NULL;--> statement-breakpoint
UPDATE "series" SET "site_spends" = false;