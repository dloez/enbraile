ALTER TABLE `milestone` ADD `round_gym_id` text REFERENCES milestone(id) ON DELETE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX `milestone_round_gym_unique` ON `milestone` (`round_gym_id`);--> statement-breakpoint
ALTER TABLE `team` ADD `dropped` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
UPDATE `series_settings` SET `settings` = json_set(`settings`, '$.submitRounds', json('true')) WHERE json_type(`settings`, '$.submitRounds') IS NULL;
