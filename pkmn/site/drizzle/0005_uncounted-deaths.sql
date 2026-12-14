ALTER TABLE `series_event` ADD `uncounted_by` text REFERENCES user(id) ON DELETE restrict;--> statement-breakpoint
ALTER TABLE `series_event` ADD `uncounted_at` integer;