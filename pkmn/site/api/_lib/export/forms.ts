import type { SheetPokemon } from "../../../shared/snapshot.js";
import DATA from "./data.json" with { type: "json" };

export type RolledAbilities = Record<string, { base: string[]; hidden: string[] } | undefined>;

const HIDDEN_SLOT = 2;

const species: Record<string, string> = DATA.showdown.species;
const abilities: Record<string, string> = DATA.showdown.abilities;

const familyOf = (gameId: string) => gameId.replace(/_\d+$/, "");

const gameIds = new Map(Object.entries(species).map(([gameId, id]) => [id, gameId]));

const families = new Map<string, string[]>();
for (const gameId of gameIds.values()) families.set(familyOf(gameId), [...(families.get(familyOf(gameId)) ?? []), gameId]);

function slotOf(p: SheetPokemon): number {
  const base = p.abilities?.base.indexOf(p.ability ?? "") ?? -1;
  if (base >= 0) return base;
  const hidden = p.abilities?.hidden.indexOf(p.ability ?? "") ?? -1;
  return hidden >= 0 ? HIDDEN_SLOT + hidden : 0;
}

export function rolledForms(p: SheetPokemon, table: RolledAbilities): NonNullable<SheetPokemon["forms"]> {
  const own = gameIds.get(p.species);
  if (!own) return [];
  const slot = slotOf(p);
  return (families.get(familyOf(own)) ?? []).flatMap((gameId) => {
    const rolled = table[gameId];
    if (gameId === own || !rolled) return [];
    const read = (list: readonly string[]) => list.flatMap((id) => abilities[id] ?? []);
    const base = read(rolled.base);
    const hidden = read(rolled.hidden);
    const ability = (slot >= HIDDEN_SLOT ? hidden[slot - HIDDEN_SLOT] : base[slot]) ?? base[0];
    return ability ? [{ species: species[gameId]!, ability, abilities: { base, hidden } }] : [];
  });
}
