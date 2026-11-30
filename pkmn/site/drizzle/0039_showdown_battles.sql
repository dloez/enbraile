CREATE TYPE "public"."showdown_outcome" AS ENUM('pending', 'recorded', 'tie', 'notNext', 'refused');--> statement-breakpoint
CREATE TABLE "showdown_battle" (
	"id" text PRIMARY KEY NOT NULL,
	"match_id" text NOT NULL,
	"number" integer NOT NULL,
	"winner_id" text,
	"left_a" integer NOT NULL,
	"left_b" integer NOT NULL,
	"log_key" text NOT NULL,
	"outcome" "showdown_outcome" NOT NULL,
	"ended_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "showdown_battle_number" CHECK ("showdown_battle"."number" BETWEEN 1 AND 3),
	CONSTRAINT "showdown_battle_left" CHECK ("showdown_battle"."left_a" >= 0 AND "showdown_battle"."left_b" >= 0)
);
--> statement-breakpoint
ALTER TABLE "showdown_battle" ADD CONSTRAINT "showdown_battle_match_id_league_match_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."league_match"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "showdown_battle" ADD CONSTRAINT "showdown_battle_winner_id_user_id_fk" FOREIGN KEY ("winner_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "showdown_battle_match_id_idx" ON "showdown_battle" USING btree ("match_id");