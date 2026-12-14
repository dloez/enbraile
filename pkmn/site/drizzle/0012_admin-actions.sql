CREATE TABLE `game_action` (
	`id` text PRIMARY KEY NOT NULL,
	`series_id` text NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`personal_id` integer NOT NULL,
	`pokemon` text NOT NULL,
	`queued_by` text NOT NULL,
	`queued_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`outcome` text,
	`closed_at` integer,
	`event_id` text,
	`reason` text,
	FOREIGN KEY (`queued_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`series_id`,`user_id`) REFERENCES `series_player`(`series_id`,`user_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "game_action_kind" CHECK("game_action"."kind" IN ('revive')),
	CONSTRAINT "game_action_outcome" CHECK("game_action"."outcome" IN ('applied', 'unapplied'))
);
--> statement-breakpoint
CREATE INDEX `game_action_player_idx` ON `game_action` (`series_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `game_action_user_id_idx` ON `game_action` (`user_id`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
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
	CONSTRAINT "series_event_kind" CHECK("__new_series_event"."kind" IN ('capture', 'death', 'shiny', 'gym', 'mega', 'blackout', 'wipe', 'revive'))
);
--> statement-breakpoint
INSERT INTO `__new_series_event`("id", "series_id", "user_id", "kind", "at", "data", "created_at", "uncounted_by", "uncounted_at") SELECT "id", "series_id", "user_id", "kind", "at", "data", "created_at", "uncounted_by", "uncounted_at" FROM `series_event`;--> statement-breakpoint
DROP TABLE `series_event`;--> statement-breakpoint
ALTER TABLE `__new_series_event` RENAME TO `series_event`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `series_event_series_id_idx` ON `series_event` (`series_id`,`at`);--> statement-breakpoint
CREATE INDEX `series_event_user_id_idx` ON `series_event` (`user_id`);