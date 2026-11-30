ALTER TABLE "showdown_battle" ALTER COLUMN "match_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "showdown_battle" ALTER COLUMN "number" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "showdown_battle" ALTER COLUMN "left_a" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "showdown_battle" ALTER COLUMN "left_b" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "showdown_battle" ALTER COLUMN "outcome" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "showdown_battle" ADD COLUMN "players" jsonb;--> statement-breakpoint
ALTER TABLE "showdown_battle" ADD COLUMN "format" text;--> statement-breakpoint
ALTER TABLE "showdown_battle" ADD CONSTRAINT "showdown_battle_kind" CHECK (CASE WHEN "showdown_battle"."match_id" IS NULL THEN "showdown_battle"."number" IS NULL AND "showdown_battle"."winner_id" IS NULL AND "showdown_battle"."left_a" IS NULL AND "showdown_battle"."left_b" IS NULL AND "showdown_battle"."outcome" IS NULL AND "showdown_battle"."players" IS NOT NULL AND "showdown_battle"."format" IS NOT NULL ELSE "showdown_battle"."number" IS NOT NULL AND "showdown_battle"."left_a" IS NOT NULL AND "showdown_battle"."left_b" IS NOT NULL AND "showdown_battle"."outcome" IS NOT NULL AND "showdown_battle"."players" IS NULL AND "showdown_battle"."format" IS NULL END);