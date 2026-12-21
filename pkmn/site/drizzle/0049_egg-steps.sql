UPDATE `series_settings` SET `settings` = json_set(`settings`, '$.eggSteps', 100) WHERE json_type(`settings`, '$.eggSteps') IS NULL;
