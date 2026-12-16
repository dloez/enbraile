DROP INDEX `milestone_round_gym_unique`;--> statement-breakpoint
ALTER TABLE `milestone` DROP COLUMN `round_gym_id`;--> statement-breakpoint
UPDATE `series_settings` SET `settings` = json_remove(`settings`, '$.submitRounds') WHERE json_type(`settings`, '$.submitRounds') IS NOT NULL;
