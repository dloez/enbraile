ALTER TABLE `series` ADD `save_gate` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `series_player` ADD `added_at` integer;--> statement-breakpoint
ALTER TABLE `series_player` ADD `entered_with` text;--> statement-breakpoint
ALTER TABLE `series_player` ADD `entered_at` integer;
