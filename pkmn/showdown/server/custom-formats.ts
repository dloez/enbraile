import { readFileSync } from 'fs';
import { resolve } from 'path';

type SiteFormat = { name: string, section: string, mod: string, gameType: 'singles' | 'doubles', ruleset: string[], megaBanned: boolean };

const FILE = resolve(__dirname, '../../config/enbraile-formats.json');
const MOD = /^gen[6-9]$/;

const idOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '');

function held(): SiteFormat[] {
	try {
		const read = JSON.parse(readFileSync(FILE, 'utf8'));
		return Array.isArray(read.formats) ? read.formats : [];
	} catch {
		return [];
	}
}

function megaClause(this: Battle) {
	this.add('rule', 'Mega Clause: You cannot Mega Evolve');
	for (const pokemon of this.getAllPokemon()) pokemon.canMegaEvo = null;
}

const ids = new Set<string>();
const list: FormatList = [];
let section = '';
for (const format of held()) {
	const id = idOf(format.name || '');
	if (!id || ids.has(id) || !MOD.test(format.mod) || !Array.isArray(format.ruleset)) continue;
	ids.add(id);
	if (format.section !== section) {
		section = format.section;
		list.push({ section });
	}
	list.push({
		name: format.name,
		mod: format.mod,
		gameType: format.gameType,
		searchShow: false,
		ruleset: format.ruleset,
		...(format.megaBanned ? { onBegin: megaClause } : {}),
	});
}

export const Formats: FormatList = list;
