CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `account_user_id_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE TABLE `league_cup` (
	`id` text PRIMARY KEY NOT NULL,
	`series_id` text NOT NULL,
	`mode` text NOT NULL,
	`state` text NOT NULL,
	`opened_by` text,
	`opened_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`started_by` text,
	`started_at` integer,
	FOREIGN KEY (`series_id`) REFERENCES `series`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`opened_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`started_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "league_cup_mode" CHECK("league_cup"."mode" IN ('open', 'closed')),
	CONSTRAINT "league_cup_state" CHECK("league_cup"."state" IN ('building', 'started'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `league_cup_series_unique` ON `league_cup` (`series_id`);--> statement-breakpoint
CREATE TABLE `league_cup_entrant` (
	`cup_id` text NOT NULL,
	`player_id` text NOT NULL,
	`seed` integer NOT NULL,
	PRIMARY KEY(`cup_id`, `player_id`),
	FOREIGN KEY (`cup_id`) REFERENCES `league_cup`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "league_cup_entrant_seed" CHECK("league_cup_entrant"."seed" >= 1)
);
--> statement-breakpoint
CREATE INDEX `league_cup_entrant_player_id_idx` ON `league_cup_entrant` (`player_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `league_cup_entrant_seed_unique` ON `league_cup_entrant` (`cup_id`,`seed`);--> statement-breakpoint
CREATE TABLE `game` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`file_key` text,
	`file_name` text,
	`file_size` integer,
	`uploaded_at` integer,
	`item_icons` text,
	`ability_setas` integer DEFAULT 1 NOT NULL,
	`mint_price` integer DEFAULT 30000 NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `game_name_unique` ON `game` (`name`);--> statement-breakpoint
CREATE TABLE `league_game_side` (
	`match_id` text NOT NULL,
	`number` integer NOT NULL,
	`player_id` text NOT NULL,
	`ban` integer,
	`banned_at` integer,
	`picks` text,
	`picked_at` integer,
	PRIMARY KEY(`match_id`, `number`, `player_id`),
	FOREIGN KEY (`match_id`) REFERENCES `league_match`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "league_game_side_number" CHECK("league_game_side"."number" BETWEEN 1 AND 3),
	CONSTRAINT "league_game_side_ban" CHECK(("league_game_side"."ban" IS NULL) = ("league_game_side"."banned_at" IS NULL) AND ("league_game_side"."ban" IS NULL OR "league_game_side"."ban" BETWEEN 0 AND 7)),
	CONSTRAINT "league_game_side_picks" CHECK(("league_game_side"."picks" IS NULL) = ("league_game_side"."picked_at" IS NULL))
);
--> statement-breakpoint
CREATE INDEX `league_game_side_player_id_idx` ON `league_game_side` (`player_id`);--> statement-breakpoint
CREATE TABLE `league_clock` (
	`id` integer PRIMARY KEY NOT NULL,
	`value` integer NOT NULL,
	CONSTRAINT "league_clock_one_row" CHECK("league_clock"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE `league_game` (
	`id` text PRIMARY KEY NOT NULL,
	`match_id` text NOT NULL,
	`number` integer NOT NULL,
	`winner_id` text NOT NULL,
	`fainted_a` integer NOT NULL,
	`fainted_b` integer NOT NULL,
	`replay` text,
	`recorded_by` text,
	`recorded_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`match_id`) REFERENCES `league_match`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`winner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recorded_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "league_game_number" CHECK("league_game"."number" BETWEEN 1 AND 3),
	CONSTRAINT "league_game_fainted" CHECK("league_game"."fainted_a" BETWEEN 0 AND 6 AND "league_game"."fainted_b" BETWEEN 0 AND 6)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `league_game_match_number_unique` ON `league_game` (`match_id`,`number`);--> statement-breakpoint
CREATE TABLE `league_match` (
	`id` text PRIMARY KEY NOT NULL,
	`round_id` text,
	`cup_id` text,
	`slot` text,
	`position` integer NOT NULL,
	`player_a` text NOT NULL,
	`player_b` text NOT NULL,
	`games_a` integer,
	`games_b` integer,
	`fainted_a` integer,
	`fainted_b` integer,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`round_id`) REFERENCES `league_round`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`cup_id`) REFERENCES `league_cup`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_a`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_b`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "league_match_home" CHECK(("league_match"."round_id" IS NULL) <> ("league_match"."cup_id" IS NULL) AND ("league_match"."cup_id" IS NULL) = ("league_match"."slot" IS NULL)),
	CONSTRAINT "league_match_two_players" CHECK("league_match"."player_a" <> "league_match"."player_b"),
	CONSTRAINT "league_match_score" CHECK(("league_match"."games_a" IS NULL) = ("league_match"."games_b" IS NULL) AND ("league_match"."games_a" IS NULL OR ("league_match"."games_a" BETWEEN 0 AND 2 AND "league_match"."games_b" BETWEEN 0 AND 2 AND "league_match"."games_a" <> "league_match"."games_b" AND max("league_match"."games_a", "league_match"."games_b") = 2))),
	CONSTRAINT "league_match_fainted" CHECK(("league_match"."fainted_a" IS NULL OR "league_match"."fainted_a" >= 0) AND ("league_match"."fainted_b" IS NULL OR "league_match"."fainted_b" >= 0))
);
--> statement-breakpoint
CREATE INDEX `league_match_player_a_idx` ON `league_match` (`player_a`);--> statement-breakpoint
CREATE INDEX `league_match_player_b_idx` ON `league_match` (`player_b`);--> statement-breakpoint
CREATE UNIQUE INDEX `league_match_round_position_unique` ON `league_match` (`round_id`,`position`);--> statement-breakpoint
CREATE UNIQUE INDEX `league_match_cup_slot_unique` ON `league_match` (`cup_id`,`slot`);--> statement-breakpoint
CREATE TABLE `league_round` (
	`id` text PRIMARY KEY NOT NULL,
	`series_id` text NOT NULL,
	`milestone_id` text NOT NULL,
	`mode` text NOT NULL,
	`bye_id` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`series_id`) REFERENCES `series`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`milestone_id`) REFERENCES `milestone`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`bye_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "league_round_mode" CHECK("league_round"."mode" IN ('open', 'closed'))
);
--> statement-breakpoint
CREATE INDEX `league_round_series_id_idx` ON `league_round` (`series_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `league_round_milestone_unique` ON `league_round` (`milestone_id`);--> statement-breakpoint
CREATE TABLE `league_try` (
	`id` text PRIMARY KEY NOT NULL,
	`series_id` text NOT NULL,
	`player_id` text NOT NULL,
	`team_id` text,
	`combats_won` integer NOT NULL,
	`members` text NOT NULL,
	`logged_by` text,
	`logged_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`edited_by` text,
	`edited_at` integer,
	FOREIGN KEY (`series_id`) REFERENCES `series`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`team_id`) REFERENCES `team`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`logged_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`edited_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "league_try_combats" CHECK("league_try"."combats_won" BETWEEN 0 AND 5),
	CONSTRAINT "league_try_members" CHECK(json_array_length("league_try"."members") BETWEEN 1 AND 6)
);
--> statement-breakpoint
CREATE INDEX `league_try_series_id_idx` ON `league_try` (`series_id`);--> statement-breakpoint
CREATE INDEX `league_try_player_id_idx` ON `league_try` (`player_id`);--> statement-breakpoint
CREATE INDEX `league_try_team_id_idx` ON `league_try` (`team_id`);--> statement-breakpoint
CREATE TABLE `milestone` (
	`id` text PRIMARY KEY NOT NULL,
	`series_id` text NOT NULL,
	`position` integer NOT NULL,
	`name` text NOT NULL,
	`mark` text DEFAULT 'none' NOT NULL,
	FOREIGN KEY (`series_id`) REFERENCES `series`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "milestone_mark" CHECK("milestone"."mark" IN ('none', 'round', 'league', 'tournament'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `milestone_series_position_unique` ON `milestone` (`series_id`,`position`);--> statement-breakpoint
CREATE UNIQUE INDEX `milestone_series_name_unique` ON `milestone` (`series_id`,`name`);--> statement-breakpoint
CREATE TABLE `player_tag` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `player_tag_owner_id_idx` ON `player_tag` (`owner_id`);--> statement-breakpoint
CREATE TABLE `pokemon_set` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`series_id` text NOT NULL,
	`species` text NOT NULL,
	`name` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`item` text,
	`ability` text,
	`nature` text,
	`moves` text NOT NULL,
	`tags` text,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`series_id`) REFERENCES `series`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "pokemon_set_moves" CHECK(json_array_length("pokemon_set"."moves") = 4)
);
--> statement-breakpoint
CREATE INDEX `pokemon_set_owner_series_species_idx` ON `pokemon_set` (`owner_id`,`series_id`,`species`);--> statement-breakpoint
CREATE TABLE `pokemon_tag` (
	`owner_id` text NOT NULL,
	`key` text NOT NULL,
	`tags` text NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	PRIMARY KEY(`owner_id`, `key`),
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `quiz_answer` (
	`session_id` text NOT NULL,
	`user_id` text NOT NULL,
	`step` integer NOT NULL,
	`choice` integer NOT NULL,
	`points` integer NOT NULL,
	`answered_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	PRIMARY KEY(`session_id`, `user_id`, `step`),
	FOREIGN KEY (`session_id`) REFERENCES `quiz_session`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `quiz_bet` (
	`session_id` text NOT NULL,
	`user_id` text NOT NULL,
	`games_a` integer NOT NULL,
	`games_b` integer NOT NULL,
	`placed_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	PRIMARY KEY(`session_id`, `user_id`),
	FOREIGN KEY (`session_id`) REFERENCES `quiz_session`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `quiz_player` (
	`session_id` text NOT NULL,
	`user_id` text NOT NULL,
	`joined_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	PRIMARY KEY(`session_id`, `user_id`),
	FOREIGN KEY (`session_id`) REFERENCES `quiz_session`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `quiz_session` (
	`id` text PRIMARY KEY NOT NULL,
	`series_id` text NOT NULL,
	`host_id` text,
	`phase` text DEFAULT 'lobby' NOT NULL,
	`step` integer DEFAULT -1 NOT NULL,
	`closed` integer DEFAULT false NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`opened_at` integer,
	`script` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`finished_at` integer,
	FOREIGN KEY (`series_id`) REFERENCES `series`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`host_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "quiz_session_phase" CHECK("quiz_session"."phase" IN ('lobby', 'live', 'final'))
);
--> statement-breakpoint
CREATE INDEX `quiz_session_series_id_idx` ON `quiz_session` (`series_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `quiz_session_one_open` ON `quiz_session` (`series_id`) WHERE "quiz_session"."phase" <> 'final';--> statement-breakpoint
CREATE TABLE `quiz_vote` (
	`session_id` text NOT NULL,
	`user_id` text NOT NULL,
	`poll` text NOT NULL,
	`choice` integer NOT NULL,
	`voted_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	PRIMARY KEY(`session_id`, `user_id`, `poll`),
	FOREIGN KEY (`session_id`) REFERENCES `quiz_session`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `save` (
	`id` text PRIMARY KEY NOT NULL,
	`series_id` text NOT NULL,
	`user_id` text NOT NULL,
	`progress_id` text,
	`progress_set_by` text,
	`progress_set_at` integer,
	`hatched_set` integer,
	`hatched_set_by` text,
	`hatched_set_at` integer,
	`hatched_imported` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`series_id`) REFERENCES `series`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`progress_id`) REFERENCES `milestone`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`progress_set_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`hatched_set_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "save_progress_source" CHECK("save"."progress_id" IS NULL OR ("save"."progress_set_by" IS NOT NULL AND "save"."progress_set_at" IS NOT NULL)),
	CONSTRAINT "save_hatched_source" CHECK(("save"."hatched_set" IS NULL AND NOT "save"."hatched_imported") OR ("save"."hatched_set" IS NOT NULL AND "save"."hatched_set_at" IS NOT NULL AND ("save"."hatched_set_by" IS NULL) = "save"."hatched_imported"))
);
--> statement-breakpoint
CREATE INDEX `save_user_id_idx` ON `save` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `save_series_user_unique` ON `save` (`series_id`,`user_id`);--> statement-breakpoint
CREATE TABLE `series` (
	`id` text PRIMARY KEY NOT NULL,
	`number` integer NOT NULL,
	`name` text NOT NULL,
	`game_id` text,
	`scene` text DEFAULT 'night' NOT NULL,
	`ingestion` text DEFAULT 'manual' NOT NULL,
	`site_spends` integer DEFAULT true NOT NULL,
	`rules` text DEFAULT '' NOT NULL,
	`rules_es` text DEFAULT '' NOT NULL,
	`pool` text DEFAULT '{"gen":9,"speciesGen":5,"movesGen":5,"noLegendary":false,"noMythical":false,"fullyEvolved":true,"maxBst":800,"moves":"any"}' NOT NULL,
	`state` text DEFAULT 'draft' NOT NULL,
	`started_at` integer,
	`finished_at` integer,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `game`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "series_scene" CHECK("series"."scene" IN ('night', 'route')),
	CONSTRAINT "series_ingestion" CHECK("series"."ingestion" IN ('manual', 'automatic')),
	CONSTRAINT "series_state" CHECK("series"."state" IN ('draft', 'running', 'finished'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `series_number_unique` ON `series` (`number`);--> statement-breakpoint
CREATE UNIQUE INDEX `series_one_running_idx` ON `series` (`state`) WHERE "series"."state" = 'running';--> statement-breakpoint
CREATE TABLE `series_player` (
	`series_id` text NOT NULL,
	`user_id` text NOT NULL,
	`needs_save` integer DEFAULT false NOT NULL,
	PRIMARY KEY(`series_id`, `user_id`),
	FOREIGN KEY (`series_id`) REFERENCES `series`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `series_player_user_id_idx` ON `series_player` (`user_id`);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_user_id_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE TABLE `showdown_battle` (
	`id` text PRIMARY KEY NOT NULL,
	`match_id` text,
	`number` integer,
	`winner_id` text,
	`left_a` integer,
	`left_b` integer,
	`log_key` text NOT NULL,
	`outcome` text,
	`players` text,
	`format` text,
	`ended_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`match_id`) REFERENCES `league_match`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`winner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "showdown_battle_number" CHECK("showdown_battle"."number" BETWEEN 1 AND 3),
	CONSTRAINT "showdown_battle_left" CHECK("showdown_battle"."left_a" >= 0 AND "showdown_battle"."left_b" >= 0),
	CONSTRAINT "showdown_battle_outcome" CHECK("showdown_battle"."outcome" IN ('pending', 'recorded', 'tie', 'notNext', 'refused')),
	CONSTRAINT "showdown_battle_kind" CHECK(CASE WHEN "showdown_battle"."match_id" IS NULL THEN "showdown_battle"."number" IS NULL AND "showdown_battle"."winner_id" IS NULL AND "showdown_battle"."left_a" IS NULL AND "showdown_battle"."left_b" IS NULL AND "showdown_battle"."outcome" IS NULL AND "showdown_battle"."players" IS NOT NULL AND "showdown_battle"."format" IS NOT NULL ELSE "showdown_battle"."number" IS NOT NULL AND "showdown_battle"."left_a" IS NOT NULL AND "showdown_battle"."left_b" IS NOT NULL AND "showdown_battle"."outcome" IS NOT NULL AND "showdown_battle"."players" IS NULL AND "showdown_battle"."format" IS NULL END)
);
--> statement-breakpoint
CREATE INDEX `showdown_battle_match_id_idx` ON `showdown_battle` (`match_id`);--> statement-breakpoint
CREATE TABLE `snapshot` (
	`id` text PRIMARY KEY NOT NULL,
	`save_id` text NOT NULL,
	`milestone_id` text NOT NULL,
	`file_key` text NOT NULL,
	`file_name` text NOT NULL,
	`file_size` integer NOT NULL,
	`slot` text,
	`data` blob NOT NULL,
	`world` blob,
	`missing` blob,
	`tm_rolls` blob,
	`rolled_key` text,
	`pokemon` integer NOT NULL,
	`fainted` integer NOT NULL,
	`fainted_set` integer,
	`fainted_set_by` text,
	`fainted_set_at` integer,
	`lives_set` integer,
	`lives_set_by` text,
	`lives_set_at` integer,
	`moved_by` text,
	`moved_at` integer,
	`uploaded_by` text,
	`taken_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`save_id`) REFERENCES `save`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`milestone_id`) REFERENCES `milestone`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`fainted_set_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`lives_set_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`moved_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`uploaded_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "snapshot_fainted_source" CHECK("snapshot"."fainted_set" IS NULL OR ("snapshot"."fainted_set_by" IS NOT NULL AND "snapshot"."fainted_set_at" IS NOT NULL)),
	CONSTRAINT "snapshot_lives_source" CHECK("snapshot"."lives_set" IS NULL OR ("snapshot"."lives_set_by" IS NOT NULL AND "snapshot"."lives_set_at" IS NOT NULL)),
	CONSTRAINT "snapshot_moved_source" CHECK(("snapshot"."moved_by" IS NULL) = ("snapshot"."moved_at" IS NULL))
);
--> statement-breakpoint
CREATE INDEX `snapshot_milestone_id_idx` ON `snapshot` (`milestone_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `snapshot_save_milestone_unique` ON `snapshot` (`save_id`,`milestone_id`);--> statement-breakpoint
CREATE TABLE `team` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`size` integer DEFAULT 6 NOT NULL,
	`any_pokemon` integer DEFAULT false NOT NULL,
	`private` integer DEFAULT true NOT NULL,
	`slots` text NOT NULL,
	`pool` text DEFAULT '{"gen":9,"speciesGen":5,"movesGen":5,"noLegendary":false,"noMythical":false,"fullyEvolved":true,"maxBst":800,"moves":"any"}' NOT NULL,
	`free_pool` text DEFAULT '{"speciesGen":9,"noLegendary":false,"noMythical":false,"fullyEvolved":false,"maxBst":800,"tms":"any"}' NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`match_id` text,
	`cup_id` text,
	`locked_at` integer,
	`locked_by` text,
	`fixed_by` text,
	`fixed_at` integer,
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`match_id`) REFERENCES `league_match`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`cup_id`) REFERENCES `league_cup`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`locked_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`fixed_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "team_one_league" CHECK("team"."match_id" IS NULL OR "team"."cup_id" IS NULL),
	CONSTRAINT "team_size" CHECK("team"."size" BETWEEN 6 AND 8),
	CONSTRAINT "team_slots_size" CHECK(json_array_length("team"."slots") = "team"."size"),
	CONSTRAINT "team_locked_by" CHECK("team"."locked_by" IS NULL OR "team"."locked_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE INDEX `team_owner_id_idx` ON `team` (`owner_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `team_match_owner_unique` ON `team` (`match_id`,`owner_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `team_cup_owner_unique` ON `team` (`cup_id`,`owner_id`);--> statement-breakpoint
CREATE TABLE `team_source` (
	`team_id` text NOT NULL,
	`snapshot_id` text NOT NULL,
	`position` integer NOT NULL,
	PRIMARY KEY(`team_id`, `snapshot_id`),
	FOREIGN KEY (`team_id`) REFERENCES `team`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`snapshot_id`) REFERENCES `snapshot`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `team_source_snapshot_id_idx` ON `team_source` (`snapshot_id`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`username` text,
	`display_username` text,
	`admin` integer DEFAULT false NOT NULL,
	`allowed` integer DEFAULT false NOT NULL,
	`pkmn_requested_at` integer,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `user_username_unique` ON `user` (`username`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);