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
	CONSTRAINT "series_event_kind" CHECK("__new_series_event"."kind" IN ('capture', 'death', 'shiny', 'gym', 'mega', 'blackout', 'wipe', 'revive', 'giftItem', 'giftPokemon', 'cupPc', 'trainer', 'arma', 'league', 'credits', 'unfinished'))
);
--> statement-breakpoint
INSERT INTO `__new_series_event`("id", "series_id", "user_id", "kind", "at", "data", "created_at", "uncounted_by", "uncounted_at") SELECT "id", "series_id", "user_id", "kind", "at", "data", "created_at", "uncounted_by", "uncounted_at" FROM `series_event`;--> statement-breakpoint
DROP TABLE `series_event`;--> statement-breakpoint
ALTER TABLE `__new_series_event` RENAME TO `series_event`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `series_event_series_id_idx` ON `series_event` (`series_id`,`at`);--> statement-breakpoint
CREATE INDEX `series_event_user_id_idx` ON `series_event` (`user_id`);--> statement-breakpoint
UPDATE `team` SET
	`slots` = (SELECT json_group_array(json(CASE WHEN slot.value ->> 'source' IN (SELECT `id` FROM `snapshot` WHERE `stand_in` = 1) THEN 'null' ELSE coalesce(slot.value, 'null') END) ORDER BY slot.key) FROM json_each(`team`.`slots`) AS slot)
WHERE `id` IN (SELECT `team_id` FROM `team_source` INNER JOIN `snapshot` ON `snapshot`.`id` = `team_source`.`snapshot_id` WHERE `snapshot`.`stand_in` = 1);--> statement-breakpoint
UPDATE `team` SET `locked_at` = NULL, `locked_by` = NULL
WHERE `cup_id` IN (SELECT `id` FROM `league_cup` WHERE `state` = 'building') AND `id` IN (SELECT `team_id` FROM `team_source` INNER JOIN `snapshot` ON `snapshot`.`id` = `team_source`.`snapshot_id` WHERE `snapshot`.`stand_in` = 1);--> statement-breakpoint
DELETE FROM `team_source` WHERE `snapshot_id` IN (SELECT `id` FROM `snapshot` WHERE `stand_in` = 1);--> statement-breakpoint
DELETE FROM `snapshot` WHERE `stand_in` = 1;--> statement-breakpoint
ALTER TABLE `snapshot` DROP COLUMN `stand_in`;