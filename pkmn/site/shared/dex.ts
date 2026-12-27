import { Dex, type ModdedDex } from "@pkmn/dex";
import { fieldable, isBanned, isKeptOut, isStrong, type StrongLimit } from "./league.js";
import { TYPES, type Standing, type TypeName } from "./mon.js";

export type Gen = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export const GENS: readonly Gen[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function dexFor(gen: Gen): ModdedDex {
  return Dex.forGen(gen);
}

export function speciesTags(species: string): readonly string[] {
  const entry = dexFor(9).species.get(species);
  return entry.exists ? entry.tags : [];
}

export function baseTotal(species: string): number | null {
  const dex = dexFor(7);
  const entry = dex.species.get(species);
  const form = entry.exists && entry.isMega ? dex.species.get(entry.baseSpecies) : entry;
  return form.exists ? form.bst : null;
}

export function bannedSpecies(slots: readonly ({ species: string } | null)[], limit: StrongLimit): string[] {
  return slots.flatMap((member) => (member !== null && isBanned(baseTotal(member.species), limit) ? [dexFor(7).species.get(member.species).name] : []));
}

export function standingOf(species: string, limit: StrongLimit | null): Standing {
  if (!limit) return fieldable(speciesTags(species)) ? null : "forbidden";
  const total = baseTotal(species);
  if (isKeptOut(total, limit)) return "forbidden";
  return isStrong(total, limit) ? "restricted" : null;
}

export function available(entry: { exists: boolean; isNonstandard?: string | null }): boolean {
  return entry.exists && (entry.isNonstandard == null || entry.isNonstandard === "Past");
}

const typesByGen = new Map<Gen, readonly TypeName[]>();

export function typesIn(gen: Gen): readonly TypeName[] {
  let types = typesByGen.get(gen);
  if (!types) {
    const dex = dexFor(gen);
    types = TYPES.filter((t) => available(dex.types.get(t)));
    typesByGen.set(gen, types);
  }
  return types;
}

export function effectiveness(gen: Gen, attack: string, defend: string): number {
  const taken = dexFor(gen).types.get(defend);
  if (!taken.exists) return 1;
  const code = taken.damageTaken[attack];
  return code === 1 ? 2 : code === 2 ? 0.5 : code === 3 ? 0 : 1;
}
