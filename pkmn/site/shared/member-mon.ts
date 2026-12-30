import { Dex, type Species } from "@pkmn/dex";
import { describeNature, describePokemon, statAt } from "./describe.js";
import type { TeamCosts } from "./games.js";
import type { StrongLimit } from "./league.js";
import { STATS, type Mon, type StatLine } from "./mon.js";
import type { Sheet } from "./snapshot.js";
import { isFree, spreadShown, type HadChange, type OwnMember, type ShownFreeMember, type ShownMember, type ShownSlots, type TeamSource } from "./team.js";

const gen = Dex.forGen(9);

export interface Stock {
  sheet: Sheet;
  mons: readonly Mon[];
  money: number | null;
  mints: ReadonlyMap<string, number>;
  costs: TeamCosts;
  had: ReadonlyMap<number, HadChange>;
  pockets: readonly number[];
}

export type Stocks = ReadonlyMap<string, Stock>;

const MINT = /^([a-z]+)mint$/;

function mintsOf(source: TeamSource): Map<string, number> {
  const mints = new Map<string, number>();
  for (const entry of source.snapshot.items) {
    const nature = MINT.exec(entry.item.toLowerCase())?.[1];
    if (nature) mints.set(nature, (mints.get(nature) ?? 0) + entry.quantity);
  }
  return mints;
}

export function stockOf(source: TeamSource): Stock {
  return {
    sheet: source.snapshot,
    mons: source.snapshot.pokemon.map((p, index) => ({ ...describePokemon(p, index, source.strongLimit, false, source.spreadHidden), levelCap: source.levelCap })),
    money: source.snapshot.trainer.money,
    mints: mintsOf(source),
    costs: source.costs,
    had: new Map(source.had.map((one) => [one.index, one])),
    pockets: source.fightPockets,
  };
}

export function ownMon(member: OwnMember, stocks: Stocks): Mon | undefined {
  const mon = stocks.get(member.source)?.mons[member.index];
  return mon && mon.species.id === member.species ? mon : undefined;
}

export function speciesAbilities(species: string): { base: string[]; hidden: string[] } {
  const entry = gen.species.get(species);
  if (!entry.exists) return { base: [], hidden: [] };
  const id = (name: string | undefined): string | null => (name ? gen.abilities.get(name).id : null);
  const base = [id(entry.abilities[0]), id(entry.abilities[1])].filter((a): a is string => a !== null && a !== "");
  const hidden = [id(entry.abilities.H)].filter((a): a is string => a !== null && a !== "" && !base.includes(a));
  return { base, hidden };
}

export function freeMon(member: ShownFreeMember, limit: StrongLimit | null = null): Mon {
  const entry = gen.species.get(member.species);
  const shown = spreadShown(member);
  const mon = describePokemon(
    {
      species: member.species,
      nickname: null,
      gender: null,
      shiny: false,
      level: member.level,
      nature: member.nature,
      ability: member.ability,
      abilities: speciesAbilities(member.species),
      types: entry.exists ? entry.types.map((t) => t.toLowerCase()) : [],
      ivs: member.ivs,
      evs: member.evs,
      stats: null,
      moves: undefined,
    },
    -1,
    limit,
    false,
    !shown,
  );
  if (!shown) return { ...mon, free: true };
  const nat = mon.nature;
  return {
    ...mon,
    free: true,
    stats: entry.exists
      ? STATS.map((stat) => {
          const fight = statAt(stat, entry, member.ivs[stat], nat, 50, member.evs[stat]);
          return {
            stat,
            base: entry.baseStats[stat],
            iv: member.ivs[stat],
            ev: member.evs[stat],
            current: statAt(stat, entry, member.ivs[stat], nat, member.level, member.evs[stat]),
            fight,
            low: fight,
            high: fight,
          };
        })
      : null,
  };
}

export function withNature(mon: Mon, id: string): Mon {
  const entry = gen.species.get(mon.species.id);
  const nat = describeNature(id);
  if (!entry.exists || !mon.stats) return { ...mon, nature: nat };
  const restated = (species: Species, lines: readonly StatLine[]): StatLine[] =>
    lines.map((line) => ({
      ...line,
      current: line.iv !== null && line.ev !== null && mon.level !== null ? statAt(line.stat, species, line.iv, nat, mon.level, line.ev) : null,
      fight: line.iv !== null ? statAt(line.stat, species, line.iv, nat) : null,
      low: statAt(line.stat, species, 0, nat),
      high: statAt(line.stat, species, 31, nat),
    }));
  return {
    ...mon,
    nature: nat,
    stats: restated(entry, mon.stats),
    others: mon.others.map((other) => ({ ...other, stats: restated(gen.species.get(other.species.id), other.stats) })),
  };
}

function named(mon: Mon, member: ShownMember): Mon {
  return member.nickname ? { ...mon, nickname: member.nickname } : mon;
}

export function memberMon(member: ShownMember | null, stocks: Stocks, freeLimit: StrongLimit | null = null): Mon | undefined {
  if (!member) return undefined;
  if (isFree(member)) {
    const mon = freeMon(member, freeLimit);
    return mon.species.known ? named(mon, member) : undefined;
  }
  const mon = ownMon(member, stocks);
  if (!mon) return undefined;
  return named(member.nature !== null ? withNature(mon, member.nature) : mon, member);
}

export function liveSlots(slots: ShownSlots, stocks: Stocks): ShownSlots {
  return slots.map((member) => (memberMon(member, stocks) ? member : null));
}
