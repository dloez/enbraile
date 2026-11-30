import { SHOWDOWN_CLAUSES, SHOWDOWN_FORMAT, SHOWDOWN_PRESET } from './enbraile';

export const Formats: FormatList = [
	{ section: "Enbraile" },
	{
		name: SHOWDOWN_PRESET,
		mod: 'gen9',
		searchShow: false,
		ruleset: [SHOWDOWN_FORMAT, ...Object.values(SHOWDOWN_CLAUSES)],
	},
];
