CREATE TYPE "public"."quiz_phase" AS ENUM('lobby', 'live', 'final');--> statement-breakpoint
CREATE TABLE "quiz_answer" (
	"session_id" text NOT NULL,
	"user_id" text NOT NULL,
	"step" integer NOT NULL,
	"choice" integer NOT NULL,
	"points" integer NOT NULL,
	"answered_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "quiz_answer_session_id_user_id_step_pk" PRIMARY KEY("session_id","user_id","step")
);
--> statement-breakpoint
CREATE TABLE "quiz_bet" (
	"session_id" text NOT NULL,
	"user_id" text NOT NULL,
	"games_a" integer NOT NULL,
	"games_b" integer NOT NULL,
	"placed_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "quiz_bet_session_id_user_id_pk" PRIMARY KEY("session_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "quiz_player" (
	"session_id" text NOT NULL,
	"user_id" text NOT NULL,
	"joined_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "quiz_player_session_id_user_id_pk" PRIMARY KEY("session_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "quiz_session" (
	"id" text PRIMARY KEY NOT NULL,
	"series_id" text NOT NULL,
	"host_id" text,
	"phase" "quiz_phase" DEFAULT 'lobby' NOT NULL,
	"step" integer DEFAULT -1 NOT NULL,
	"closed" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"opened_at" timestamp,
	"script" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"finished_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "quiz_vote" (
	"session_id" text NOT NULL,
	"user_id" text NOT NULL,
	"poll" text NOT NULL,
	"choice" integer NOT NULL,
	"voted_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "quiz_vote_session_id_user_id_poll_pk" PRIMARY KEY("session_id","user_id","poll")
);
--> statement-breakpoint
ALTER TABLE "quiz_answer" ADD CONSTRAINT "quiz_answer_session_id_quiz_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."quiz_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_answer" ADD CONSTRAINT "quiz_answer_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_bet" ADD CONSTRAINT "quiz_bet_session_id_quiz_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."quiz_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_bet" ADD CONSTRAINT "quiz_bet_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_player" ADD CONSTRAINT "quiz_player_session_id_quiz_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."quiz_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_player" ADD CONSTRAINT "quiz_player_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_session" ADD CONSTRAINT "quiz_session_series_id_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."series"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_session" ADD CONSTRAINT "quiz_session_host_id_user_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_vote" ADD CONSTRAINT "quiz_vote_session_id_quiz_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."quiz_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_vote" ADD CONSTRAINT "quiz_vote_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quiz_session_series_id_idx" ON "quiz_session" USING btree ("series_id");--> statement-breakpoint
CREATE UNIQUE INDEX "quiz_session_one_open" ON "quiz_session" USING btree ("series_id") WHERE "quiz_session"."phase" <> 'final';