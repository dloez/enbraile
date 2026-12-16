PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_game_action` (
	`id` text PRIMARY KEY NOT NULL,
	`series_id` text NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`personal_id` integer,
	`pokemon` text,
	`gift` text,
	`change` text,
	`team_id` text,
	`queued_by` text,
	`queued_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`outcome` text,
	`closed_at` integer,
	`event_id` text,
	`reason` text,
	FOREIGN KEY (`team_id`) REFERENCES `team`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`queued_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`series_id`,`user_id`) REFERENCES `series_player`(`series_id`,`user_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "game_action_source" CHECK(("__new_game_action"."queued_by" IS NULL) = ("__new_game_action"."change" IS NOT NULL)),
	CONSTRAINT "game_action_kind" CHECK("__new_game_action"."kind" IN ('revive', 'giftItem', 'giftPokemon', 'changeAbility', 'changeNature')),
	CONSTRAINT "game_action_outcome" CHECK("__new_game_action"."outcome" IN ('applied', 'unapplied'))
);
--> statement-breakpoint
INSERT INTO `__new_game_action`("id", "series_id", "user_id", "kind", "personal_id", "pokemon", "gift", "queued_by", "queued_at", "outcome", "closed_at", "event_id", "reason") SELECT "id", "series_id", "user_id", "kind", "personal_id", "pokemon", "gift", "queued_by", "queued_at", "outcome", "closed_at", "event_id", "reason" FROM `game_action`;--> statement-breakpoint
DROP TABLE `game_action`;--> statement-breakpoint
ALTER TABLE `__new_game_action` RENAME TO `game_action`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `game_action_player_idx` ON `game_action` (`series_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `game_action_user_id_idx` ON `game_action` (`user_id`);--> statement-breakpoint
CREATE INDEX `game_action_team_id_idx` ON `game_action` (`team_id`);
