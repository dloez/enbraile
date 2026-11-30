CREATE TYPE "public"."cup_state" AS ENUM('building', 'started');--> statement-breakpoint
ALTER TABLE "league_cup" ADD COLUMN "state" "cup_state" DEFAULT 'started' NOT NULL;--> statement-breakpoint
ALTER TABLE "league_cup" ALTER COLUMN "state" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "league_cup" ADD COLUMN "opened_by" text;--> statement-breakpoint
ALTER TABLE "league_cup" ADD COLUMN "opened_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
UPDATE "league_cup" SET "opened_by" = "started_by", "opened_at" = "started_at";--> statement-breakpoint
ALTER TABLE "league_cup" ALTER COLUMN "started_at" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "league_cup" ALTER COLUMN "started_at" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "league_cup" ADD CONSTRAINT "league_cup_opened_by_user_id_fk" FOREIGN KEY ("opened_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action
