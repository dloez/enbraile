UPDATE `series_settings` SET `settings` = json_set(`settings`, '$.noCapturesAfterCredits', json('true')) WHERE json_type(`settings`, '$.noCapturesAfterCredits') IS NULL;
