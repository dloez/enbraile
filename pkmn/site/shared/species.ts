import { Dex } from "@pkmn/dex";
import { Sprites } from "@pkmn/img";

const gen = Dex.forGen(9);

export type SpeciesLook = { name: string; sprite: string | null };

export function describeMember(species: string | null, gameSpecies: string): SpeciesLook {
  const entry = species === null ? null : gen.species.get(species);
  if (!entry?.exists) return { name: gameSpecies, sprite: null };
  return { name: entry.name, sprite: Sprites.getPokemon(entry.name, { gen: "gen5" }).url };
}

export function speciesTypes(species: string): string[] {
  const entry = gen.species.get(species);
  return entry?.exists ? [...entry.types] : [];
}

export function itemName(id: string): string | null {
  const entry = gen.items.get(id);
  return entry?.exists ? entry.name : null;
}

export function abilityLook(id: string): { name: string; desc: string } | null {
  const entry = gen.abilities.get(id);
  return entry?.exists ? { name: entry.name, desc: entry.shortDesc || entry.desc } : null;
}

export function moveLook(id: string): { name: string; type: string | null; category: string | null; power: number | null; accuracy: number | null; pp: number | null; priority: number; desc: string } {
  const entry = gen.moves.get(id);
  if (!entry?.exists) return { name: id, type: null, category: null, power: null, accuracy: null, pp: null, priority: 0, desc: "" };
  return {
    name: entry.name,
    type: entry.type,
    category: entry.category,
    power: entry.basePower || null,
    accuracy: entry.accuracy === true ? null : entry.accuracy,
    pp: entry.pp || null,
    priority: entry.priority,
    desc: entry.shortDesc || entry.desc,
  };
}
