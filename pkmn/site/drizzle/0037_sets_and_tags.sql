CREATE TABLE "player_tag" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pokemon_set" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"species" text NOT NULL,
	"name" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"item" text,
	"ability" text,
	"nature" text,
	"moves" jsonb NOT NULL,
	"tags" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "pokemon_set_moves" CHECK (jsonb_array_length("pokemon_set"."moves") = 4)
);
--> statement-breakpoint
CREATE TABLE "pokemon_tag" (
	"owner_id" text NOT NULL,
	"key" text NOT NULL,
	"tags" jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "pokemon_tag_owner_id_key_pk" PRIMARY KEY("owner_id","key")
);
--> statement-breakpoint
ALTER TABLE "player_tag" ADD CONSTRAINT "player_tag_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pokemon_set" ADD CONSTRAINT "pokemon_set_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pokemon_tag" ADD CONSTRAINT "pokemon_tag_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "player_tag_owner_id_idx" ON "player_tag" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "pokemon_set_owner_species_idx" ON "pokemon_set" USING btree ("owner_id","species");