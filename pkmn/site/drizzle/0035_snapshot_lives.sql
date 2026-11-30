ALTER TABLE "snapshot" ADD COLUMN "lives_set" integer;--> statement-breakpoint
ALTER TABLE "snapshot" ADD COLUMN "lives_set_by" text;--> statement-breakpoint
ALTER TABLE "snapshot" ADD COLUMN "lives_set_at" timestamp;--> statement-breakpoint
ALTER TABLE "snapshot" ADD CONSTRAINT "snapshot_lives_set_by_user_id_fk" FOREIGN KEY ("lives_set_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "snapshot" ADD CONSTRAINT "snapshot_lives_source" CHECK ("snapshot"."lives_set" IS NULL OR ("snapshot"."lives_set_by" IS NOT NULL AND "snapshot"."lives_set_at" IS NOT NULL));--> statement-breakpoint
UPDATE "snapshot" SET "data" = jsonb_set("data", '{lives}', 'null') WHERE NOT ("data" ? 'lives');