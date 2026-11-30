DROP INDEX "pokemon_set_owner_species_idx";--> statement-breakpoint
ALTER TABLE "pokemon_set" ADD COLUMN "series_id" text;--> statement-breakpoint
UPDATE "pokemon_set" SET "series_id" = (SELECT "id" FROM "series" WHERE "state" = 'running' ORDER BY "number" DESC LIMIT 1);--> statement-breakpoint
DELETE FROM "pokemon_set" WHERE "series_id" IS NULL;--> statement-breakpoint
ALTER TABLE "pokemon_set" ALTER COLUMN "series_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "pokemon_set" ADD CONSTRAINT "pokemon_set_series_id_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."series"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pokemon_set_owner_series_species_idx" ON "pokemon_set" USING btree ("owner_id","series_id","species");
