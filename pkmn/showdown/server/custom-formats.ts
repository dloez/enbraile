import { readFileSync } from 'fs';
import { resolve } from 'path';
import { megaAbilityOf } from './enbraile';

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

function holdsFloettite(pokemon: Pokemon) {
	return pokemon.baseSpecies.name === 'Floette' && pokemon.item === 'floettite';
}

function floetteMayMega(this: Battle) {
	for (const pokemon of this.getAllPokemon()) if (holdsFloettite(pokemon)) pokemon.canMegaEvo = 'Floette-Mega';
}

function floetteKeepsStone(this: Battle, taken: unknown, pokemon: Pokemon) {
	if (holdsFloettite(pokemon)) return false;
}

function drawnAbility(battle: Battle, pokemon: Pokemon) {
	const ability = battle.dex.abilities.get(megaAbilityOf(pokemon.set));
	return ability.exists ? ability : null;
}

function megaWithDrawnAbility(this: Battle, species: Species, pokemon: Pokemon) {
	const drawn = species.isMega && pokemon.canMegaEvo ? drawnAbility(this, pokemon) : null;
	if (!drawn) return;
	const changed = this.dex.deepClone(species);
	changed.abilities = { 0: drawn.name };
	return changed;
}

function showDrawnAbility(this: Battle, pokemon: Pokemon) {
	const drawn = drawnAbility(this, pokemon);
	if (drawn && pokemon.baseSpecies.isMega) this.add('-ability', pokemon, drawn.name);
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
		...(format.megaBanned ?
			{ onBegin: megaClause } :
			{ onBegin: floetteMayMega, onTakeItem: floetteKeepsStone, onModifySpecies: megaWithDrawnAbility, onAfterMega: showDrawnAbility }),
	});
}

export const Formats: FormatList = list;
