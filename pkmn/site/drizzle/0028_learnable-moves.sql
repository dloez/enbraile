UPDATE `series_settings` SET `settings` = json_set(`settings`, '$.learnableMoves', 'cap') WHERE json_type(`settings`, '$.learnableMoves') IS NULL;
