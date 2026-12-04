import { SHOWDOWN_CLAUSES, SHOWDOWN_FORMAT, SHOWDOWN_FRIENDLY_PRESET, SHOWDOWN_FRIENDLY_RULES, SHOWDOWN_OPEN_PRESET, SHOWDOWN_OPEN_RULE, SHOWDOWN_PRESET } from './enbraile';

const LEAGUE_RULES = [SHOWDOWN_FORMAT, ...Object.values(SHOWDOWN_CLAUSES)];

export const Formats: FormatList = [
	{ section: "Enbraile" },
	{
		name: SHOWDOWN_PRESET,
		mod: 'gen9',
		searchShow: false,
		ruleset: LEAGUE_RULES,
	},
	{
		name: SHOWDOWN_OPEN_PRESET,
		mod: 'gen9',
		searchShow: false,
		ruleset: [...LEAGUE_RULES, SHOWDOWN_OPEN_RULE],
	},
	{
		name: SHOWDOWN_FRIENDLY_PRESET,
		mod: 'gen9',
		searchShow: false,
		ruleset: [...LEAGUE_RULES, SHOWDOWN_OPEN_RULE, ...SHOWDOWN_FRIENDLY_RULES],
	},
];
