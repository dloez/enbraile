ALTER TABLE `league_cup` RENAME TO `league_tournament`;--> statement-breakpoint
ALTER TABLE `league_cup_entrant` RENAME TO `league_tournament_entrant`;--> statement-breakpoint
ALTER TABLE `league_tournament_entrant` RENAME COLUMN "cup_id" TO "tournament_id";--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_league_tournament` (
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
	CONSTRAINT "league_tournament_mode" CHECK("__new_league_tournament"."mode" IN ('open', 'closed')),
	CONSTRAINT "league_tournament_state" CHECK("__new_league_tournament"."state" IN ('building', 'started'))
);
--> statement-breakpoint
INSERT INTO `__new_league_tournament`("id", "series_id", "mode", "state", "opened_by", "opened_at", "started_by", "started_at") SELECT "id", "series_id", "mode", "state", "opened_by", "opened_at", "started_by", "started_at" FROM `league_tournament`;--> statement-breakpoint
DROP TABLE `league_tournament`;--> statement-breakpoint
ALTER TABLE `__new_league_tournament` RENAME TO `league_tournament`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `league_tournament_series_unique` ON `league_tournament` (`series_id`);--> statement-breakpoint
CREATE TABLE `__new_league_tournament_entrant` (
	`tournament_id` text NOT NULL,
	`player_id` text NOT NULL,
	`seed` integer NOT NULL,
	PRIMARY KEY(`tournament_id`, `player_id`),
	FOREIGN KEY (`tournament_id`) REFERENCES `league_tournament`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "league_tournament_entrant_seed" CHECK("__new_league_tournament_entrant"."seed" >= 1)
);
--> statement-breakpoint
INSERT INTO `__new_league_tournament_entrant`("tournament_id", "player_id", "seed") SELECT "tournament_id", "player_id", "seed" FROM `league_tournament_entrant`;--> statement-breakpoint
DROP TABLE `league_tournament_entrant`;--> statement-breakpoint
ALTER TABLE `__new_league_tournament_entrant` RENAME TO `league_tournament_entrant`;--> statement-breakpoint
CREATE INDEX `league_tournament_entrant_player_id_idx` ON `league_tournament_entrant` (`player_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `league_tournament_entrant_seed_unique` ON `league_tournament_entrant` (`tournament_id`,`seed`);--> statement-breakpoint
CREATE TABLE `__new_league_match` (
	`id` text PRIMARY KEY NOT NULL,
	`round_id` text,
	`tournament_id` text,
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
	FOREIGN KEY (`tournament_id`) REFERENCES `league_tournament`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_a`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_b`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "league_match_home" CHECK(("__new_league_match"."round_id" IS NULL) <> ("__new_league_match"."tournament_id" IS NULL) AND ("__new_league_match"."tournament_id" IS NULL) = ("__new_league_match"."slot" IS NULL)),
	CONSTRAINT "league_match_two_players" CHECK("__new_league_match"."player_a" <> "__new_league_match"."player_b"),
	CONSTRAINT "league_match_score" CHECK(("__new_league_match"."games_a" IS NULL) = ("__new_league_match"."games_b" IS NULL) AND ("__new_league_match"."games_a" IS NULL OR ("__new_league_match"."games_a" BETWEEN 0 AND 2 AND "__new_league_match"."games_b" BETWEEN 0 AND 2 AND "__new_league_match"."games_a" <> "__new_league_match"."games_b" AND max("__new_league_match"."games_a", "__new_league_match"."games_b") = 2))),
	CONSTRAINT "league_match_fainted" CHECK(("__new_league_match"."fainted_a" IS NULL OR "__new_league_match"."fainted_a" >= 0) AND ("__new_league_match"."fainted_b" IS NULL OR "__new_league_match"."fainted_b" >= 0))
);
--> statement-breakpoint
INSERT INTO `__new_league_match`("id", "round_id", "tournament_id", "slot", "position", "player_a", "player_b", "games_a", "games_b", "fainted_a", "fainted_b", "created_at") SELECT "id", "round_id", "cup_id", "slot", "position", "player_a", "player_b", "games_a", "games_b", "fainted_a", "fainted_b", "created_at" FROM `league_match`;--> statement-breakpoint
DROP TABLE `league_match`;--> statement-breakpoint
ALTER TABLE `__new_league_match` RENAME TO `league_match`;--> statement-breakpoint
CREATE INDEX `league_match_player_a_idx` ON `league_match` (`player_a`);--> statement-breakpoint
CREATE INDEX `league_match_player_b_idx` ON `league_match` (`player_b`);--> statement-breakpoint
CREATE UNIQUE INDEX `league_match_round_position_unique` ON `league_match` (`round_id`,`position`);--> statement-breakpoint
CREATE UNIQUE INDEX `league_match_tournament_slot_unique` ON `league_match` (`tournament_id`,`slot`);--> statement-breakpoint
CREATE TABLE `__new_team` (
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
	`tournament_id` text,
	`locked_at` integer,
	`locked_by` text,
	`fixed_by` text,
	`fixed_at` integer,
	`dropped` text DEFAULT '[]' NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`match_id`) REFERENCES `league_match`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tournament_id`) REFERENCES `league_tournament`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`locked_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`fixed_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "team_one_league" CHECK("__new_team"."match_id" IS NULL OR "__new_team"."tournament_id" IS NULL),
	CONSTRAINT "team_size" CHECK("__new_team"."size" BETWEEN 6 AND 8),
	CONSTRAINT "team_slots_size" CHECK(json_array_length("__new_team"."slots") = "__new_team"."size"),
	CONSTRAINT "team_locked_by" CHECK("__new_team"."locked_by" IS NULL OR "__new_team"."locked_at" IS NOT NULL)
);
--> statement-breakpoint
INSERT INTO `__new_team`("id", "owner_id", "name", "size", "any_pokemon", "private", "slots", "pool", "free_pool", "created_at", "updated_at", "match_id", "tournament_id", "locked_at", "locked_by", "fixed_by", "fixed_at", "dropped") SELECT "id", "owner_id", "name", "size", "any_pokemon", "private", "slots", "pool", "free_pool", "created_at", "updated_at", "match_id", "cup_id", "locked_at", "locked_by", "fixed_by", "fixed_at", "dropped" FROM `team`;--> statement-breakpoint
DROP TABLE `team`;--> statement-breakpoint
ALTER TABLE `__new_team` RENAME TO `team`;--> statement-breakpoint
CREATE INDEX `team_owner_id_idx` ON `team` (`owner_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `team_match_owner_unique` ON `team` (`match_id`,`owner_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `team_tournament_owner_unique` ON `team` (`tournament_id`,`owner_id`);--> statement-breakpoint
CREATE TABLE `__new_series_event` (
	`id` text PRIMARY KEY NOT NULL,
	`series_id` text NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`at` integer NOT NULL,
	`data` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`uncounted_by` text,
	`uncounted_at` integer,
	FOREIGN KEY (`series_id`) REFERENCES `series`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`uncounted_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "series_event_kind" CHECK("__new_series_event"."kind" IN ('capture', 'death', 'shiny', 'gym', 'mega', 'blackout', 'wipe', 'revive', 'giftItem', 'giftPokemon', 'tournamentPc', 'reset', 'trainer', 'arma', 'league', 'credits', 'unfinished'))
);
--> statement-breakpoint
INSERT INTO `__new_series_event`("id", "series_id", "user_id", "kind", "at", "data", "created_at", "uncounted_by", "uncounted_at") SELECT "id", "series_id", "user_id", CASE "kind" WHEN 'cupPc' THEN 'tournamentPc' ELSE "kind" END, "at", "data", "created_at", "uncounted_by", "uncounted_at" FROM `series_event`;--> statement-breakpoint
DROP TABLE `series_event`;--> statement-breakpoint
ALTER TABLE `__new_series_event` RENAME TO `series_event`;--> statement-breakpoint
CREATE INDEX `series_event_series_id_idx` ON `series_event` (`series_id`,`at`);--> statement-breakpoint
CREATE INDEX `series_event_user_id_idx` ON `series_event` (`user_id`);;--> statement-breakpoint
UPDATE `series_settings` SET `settings` = json_remove(json_set(`settings`, '$.tournamentTeam', json_extract(`settings`, '$.cupTeam'), '$.tournamentBrought', json_extract(`settings`, '$.cupBrought'), '$.tournamentChampion', json_extract(`settings`, '$.cupChampion'), '$.tournamentFinalist', json_extract(`settings`, '$.cupFinalist'), '$.tournamentSemifinal', json_extract(`settings`, '$.cupSemifinal')), '$.cupTeam', '$.cupBrought', '$.cupChampion', '$.cupFinalist', '$.cupSemifinal') WHERE json_type(`settings`, '$.cupTeam') IS NOT NULL;--> statement-breakpoint
UPDATE `exam_question` SET `section` = json_object('en', replace(`section` ->> 'en', 'rule-cup', 'rule-tournament'), 'es', replace(`section` ->> 'es', 'rule-cup', 'rule-tournament')) WHERE `section` ->> 'en' = 'rule-cup' OR `section` ->> 'es' = 'rule-cup';--> statement-breakpoint
UPDATE `team` SET `name` = replace(`name`, ' cup', ' tournament') WHERE `tournament_id` IS NOT NULL AND `name` GLOB 'Series [0-9]* cup';
