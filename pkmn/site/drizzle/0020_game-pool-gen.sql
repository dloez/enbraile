ALTER TABLE `game` ADD `pool_gen` integer DEFAULT 9 NOT NULL;--> statement-breakpoint
UPDATE `game` SET `pool_gen` = (SELECT json_extract(`series`.`pool`, '$.speciesGen') FROM `series` WHERE `series`.`game_id` = `game`.`id` ORDER BY `series`.`number` LIMIT 1) WHERE `base_build` IS NULL AND EXISTS (SELECT 1 FROM `series` WHERE `series`.`game_id` = `game`.`id`);--> statement-breakpoint
UPDATE `game` SET `pool_gen` = 7 WHERE `base_build` IS NOT NULL;--> statement-breakpoint
ALTER TABLE `series` DROP COLUMN `pool`;
