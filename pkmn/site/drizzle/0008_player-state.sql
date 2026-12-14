CREATE TABLE `player_state` (
	`series_id` text NOT NULL,
	`user_id` text NOT NULL,
	`state` text NOT NULL,
	`state_at` integer NOT NULL,
	`last_event` text,
	`synced_at` integer NOT NULL,
	PRIMARY KEY(`series_id`, `user_id`),
	FOREIGN KEY (`series_id`,`user_id`) REFERENCES `series_player`(`series_id`,`user_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `player_state_user_id_idx` ON `player_state` (`user_id`);