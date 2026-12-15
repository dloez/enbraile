UPDATE `series_settings` SET `settings` = json_remove(json_set(`settings`, '$.leagueFights', json('[2,2,2,2,3,2,2,5]')), '$.leagueBestTry') WHERE json_type(`settings`, '$.leagueFights') IS NULL;
