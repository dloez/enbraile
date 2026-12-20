ALTER TABLE `game_action` ADD `failure` text;--> statement-breakpoint
UPDATE `game_action` SET `failure` = `reason`, `reason` = NULL;
