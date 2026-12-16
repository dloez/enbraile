UPDATE `series_settings` SET `settings` = json_set(`settings`, '$.cupTeam', 6, '$.cupBrought', 4) WHERE json_type(`settings`, '$.cupTeam') IS NULL;
