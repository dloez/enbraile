DROP INDEX `series_one_running_idx`;--> statement-breakpoint
ALTER TABLE `series` ADD `hidden` integer DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `series_one_running_idx` ON `series` (`state`) WHERE "series"."state" = 'running' and "series"."hidden" = 0;