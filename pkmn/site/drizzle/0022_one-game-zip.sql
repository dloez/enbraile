UPDATE `game` SET `release_manifest` = NULL, `base_build` = NULL;--> statement-breakpoint
ALTER TABLE `game` DROP COLUMN `release_key`;--> statement-breakpoint
ALTER TABLE `game` DROP COLUMN `release_name`;--> statement-breakpoint
ALTER TABLE `game` DROP COLUMN `release_size`;--> statement-breakpoint
ALTER TABLE `game` DROP COLUMN `release_uploaded_at`;