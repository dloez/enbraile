CREATE TABLE `exam_question` (
	`id` text PRIMARY KEY NOT NULL,
	`series_id` text NOT NULL,
	`question` text NOT NULL,
	`answers` text NOT NULL,
	`why` text NOT NULL,
	`section` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	FOREIGN KEY (`series_id`) REFERENCES `series`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `exam_question_series_id_idx` ON `exam_question` (`series_id`);--> statement-breakpoint
ALTER TABLE `series` ADD `exam_gate` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `series_player` ADD `exam_passed_at` integer;
