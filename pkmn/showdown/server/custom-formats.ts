import { LEAGUE_FORMATS, leagueRules, SHOWDOWN_FORMATS, SHOWDOWN_FRIENDLY_FORMAT, SHOWDOWN_FRIENDLY_PRESET, SHOWDOWN_FRIENDLY_RULES, SHOWDOWN_OPEN_RULE } from './enbraile';

const presets: FormatList = SHOWDOWN_FORMATS.flatMap((format) => {
	const held = LEAGUE_FORMATS[format];
	const rules = leagueRules(format);
	return [
		{ name: held.presets.closed, mod: held.mod, gameType: held.gameType, searchShow: false, ruleset: rules },
		{ name: held.presets.open, mod: held.mod, gameType: held.gameType, searchShow: false, ruleset: [...rules, SHOWDOWN_OPEN_RULE] },
	];
});

const friendly = LEAGUE_FORMATS[SHOWDOWN_FRIENDLY_FORMAT];

export const Formats: FormatList = [
	{ section: "Enbraile" },
	...presets,
	{
		name: SHOWDOWN_FRIENDLY_PRESET,
		mod: friendly.mod,
		gameType: friendly.gameType,
		searchShow: false,
		ruleset: [...leagueRules(SHOWDOWN_FRIENDLY_FORMAT), SHOWDOWN_OPEN_RULE, ...SHOWDOWN_FRIENDLY_RULES],
	},
];
