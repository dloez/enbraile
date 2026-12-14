UPDATE `series_settings` SET `settings` = json_insert(`settings`, '$.noRivalCalc', json('true'));
