PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_series` (
	`id` text PRIMARY KEY NOT NULL,
	`number` integer NOT NULL,
	`name` text NOT NULL,
	`game_id` text,
	`scene` text DEFAULT 'night' NOT NULL,
	`showdown` text DEFAULT '{"gen":9,"gameType":"singles","brought":null,"clauses":{"species":true,"sleep":true,"ohko":true,"evasion":true,"endless":false},"gimmicks":{"mega":true,"zMove":true,"dynamax":true,"tera":false}}' NOT NULL,
	`battle_level` integer DEFAULT 50 NOT NULL,
	`ingestion` text DEFAULT 'manual' NOT NULL,
	`site_spends` integer DEFAULT true NOT NULL,
	`min_package_version` integer,
	`rules` text DEFAULT '' NOT NULL,
	`rules_es` text DEFAULT '' NOT NULL,
	`state` text DEFAULT 'draft' NOT NULL,
	`hidden` integer DEFAULT false NOT NULL,
	`exam_gate` integer DEFAULT false NOT NULL,
	`save_gate` integer DEFAULT false NOT NULL,
	`started_at` integer,
	`finished_at` integer,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`game_id`) REFERENCES `game`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "series_scene" CHECK("__new_series"."scene" IN ('night', 'route')),
	CONSTRAINT "series_ingestion" CHECK("__new_series"."ingestion" IN ('manual', 'automatic')),
	CONSTRAINT "series_state" CHECK("__new_series"."state" IN ('draft', 'running', 'finished'))
);
--> statement-breakpoint
INSERT INTO `__new_series`("id", "number", "name", "game_id", "scene", "showdown", "battle_level", "ingestion", "site_spends", "min_package_version", "rules", "rules_es", "state", "hidden", "exam_gate", "save_gate", "started_at", "finished_at", "created_at") SELECT "id", "number", "name", "game_id", "scene", "showdown", "battle_level", "ingestion", "site_spends", "min_package_version", "rules", "rules_es", "state", "hidden", "exam_gate", "save_gate", "started_at", "finished_at", "created_at" FROM `series`;--> statement-breakpoint
DROP TABLE `series`;--> statement-breakpoint
ALTER TABLE `__new_series` RENAME TO `series`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `series_number_unique` ON `series` (`number`);--> statement-breakpoint
CREATE UNIQUE INDEX `series_one_running_idx` ON `series` (`state`) WHERE "series"."state" = 'running' and "series"."hidden" = 0;--> statement-breakpoint
UPDATE `series` SET `showdown` = json_remove(`showdown`, '$.followSeries') WHERE json_type(`showdown`, '$.followSeries') IS NOT NULL;
