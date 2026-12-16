ALTER TABLE `game` ADD `levels` text;--> statement-breakpoint
UPDATE `series_settings` SET `settings` = CASE
  WHEN EXISTS (SELECT 1 FROM json_each(`settings`, '$.levelCaps') WHERE `value` IS NOT NULL)
  THEN json_set(`settings`, '$.levelCapRule', 'custom', '$.levelCaps', json((
    SELECT json_group_array(`level`) FROM (
      SELECT coalesce(`held`.`value`, `leader`.`value`) AS `level`
      FROM json_each(`series_settings`.`settings`, '$.levelCaps') AS `held`
      JOIN json_each('[15,24,34,41,46,54,67,72,78,82,90,90]') AS `leader` ON `leader`.`key` = `held`.`key`
      ORDER BY `held`.`key`
    )
  )))
  ELSE json_set(`settings`, '$.levelCapRule', 'leader')
END WHERE json_type(`settings`, '$.levelCapRule') IS NULL;
