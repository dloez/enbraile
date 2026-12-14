CREATE TABLE `player_key` (
	`id` text PRIMARY KEY NOT NULL,
	`series_id` text NOT NULL,
	`user_id` text NOT NULL,
	`secret` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`revoked_at` integer,
	`revoked_by` text,
	FOREIGN KEY (`revoked_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`series_id`,`user_id`) REFERENCES `series_player`(`series_id`,`user_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `player_key_secret_unique` ON `player_key` (`secret`);--> statement-breakpoint
CREATE UNIQUE INDEX `player_key_held_idx` ON `player_key` (`series_id`,`user_id`) WHERE "player_key"."revoked_at" is null;--> statement-breakpoint
CREATE INDEX `player_key_user_id_idx` ON `player_key` (`user_id`);