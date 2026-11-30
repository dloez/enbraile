ALTER TABLE "team" ADD COLUMN "cup_id" text;--> statement-breakpoint
ALTER TABLE "team" ADD CONSTRAINT "team_cup_id_league_cup_id_fk" FOREIGN KEY ("cup_id") REFERENCES "public"."league_cup"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
DELETE FROM "team" WHERE "id" IN (SELECT "id" FROM (SELECT "team"."id", row_number() OVER (PARTITION BY "league_match"."cup_id", "team"."owner_id" ORDER BY "league_match"."created_at", "league_match"."position") AS "at" FROM "team" JOIN "league_match" ON "league_match"."id" = "team"."match_id" WHERE "league_match"."cup_id" IS NOT NULL) AS "ranked" WHERE "at" > 1);--> statement-breakpoint
UPDATE "team" SET "cup_id" = "league_match"."cup_id", "match_id" = NULL FROM "league_match" WHERE "league_match"."id" = "team"."match_id" AND "league_match"."cup_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "team" ADD CONSTRAINT "team_cup_owner_unique" UNIQUE("cup_id","owner_id");--> statement-breakpoint
ALTER TABLE "team" ADD CONSTRAINT "team_one_league" CHECK ("team"."match_id" IS NULL OR "team"."cup_id" IS NULL);
