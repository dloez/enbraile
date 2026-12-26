CREATE TABLE `team_live_source` (
	`team_id` text NOT NULL,
	`series_id` text NOT NULL,
	`user_id` text NOT NULL,
	`position` integer NOT NULL,
	PRIMARY KEY(`team_id`, `series_id`, `user_id`),
	FOREIGN KEY (`team_id`) REFERENCES `team`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`series_id`,`user_id`) REFERENCES `player_state`(`series_id`,`user_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `team_live_source_series_user_idx` ON `team_live_source` (`series_id`,`user_id`);