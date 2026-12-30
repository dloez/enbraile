import type { GameCosts } from "./games.js";
import { MINI_SETA, mintNature } from "./items.js";
import type { SheetPokemon, Snapshot } from "./snapshot.js";
import type { ActionPokemon, ChargedChange } from "./sync.js";
import { type HadChange, isFree, type TeamSlots } from "./team.js";

export type LedgerPokemon = Pick<SheetPokemon, "species" | "ability" | "nature" | "personalId">;

export type Ledger = { items: Snapshot["items"]; money: number | null; pokemon: LedgerPokemon[] };

export type LedgerSnapshot = { id: string; position: number; data: Ledger };

export type LedgerTeam = { id: string; lockedAt: Date; slots: TeamSlots };

type Bought = { ability?: string; nature?: string };

export type Spend = { position: number; setas: number; mints: Map<string, number>; money: number; bought: Map<number, Bought> };

function take(items: Snapshot["items"], matches: (item: string) => boolean, count: number): Snapshot["items"] {
  let left = count;
  return items.flatMap((entry) => {
    if (left <= 0 || !matches(entry.item)) return [entry];
    const used = Math.min(left, entry.quantity);
    left -= used;
    return entry.quantity - used > 0 ? [{ ...entry, quantity: entry.quantity - used }] : [];
  });
}

function countedAt(position: number, spends: readonly Spend[]): Spend[] {
  return spends.filter((spend) => spend.position <= position);
}

export function spentItems(items: Snapshot["items"], counted: readonly Spend[]): Snapshot["items"] {
  let left = items;
  const setas = counted.reduce((sum, spend) => sum + spend.setas, 0);
  if (setas > 0) left = take(left, (item) => item === MINI_SETA, setas);
  const mints = new Map<string, number>();
  for (const spend of counted) for (const [nature, count] of spend.mints) mints.set(nature, (mints.get(nature) ?? 0) + count);
  for (const [nature, count] of mints) left = take(left, (item) => mintNature(item) === nature, count);
  return left;
}

function spentMoney(money: number | null, counted: readonly Spend[]): number | null {
  return money === null ? null : Math.max(0, money - counted.reduce((sum, spend) => sum + spend.money, 0));
}

function withBought<M extends LedgerPokemon>(pokemon: readonly M[], counted: readonly Spend[]): M[] {
  const bought = new Map<number, Bought>();
  for (const spend of counted) for (const [id, change] of spend.bought) bought.set(id, { ...bought.get(id), ...change });
  return pokemon.map((mon) => {
    const change = mon.personalId == null ? undefined : bought.get(mon.personalId);
    if (!change) return mon;
    return { ...mon, ability: change.ability ?? mon.ability, nature: change.nature ?? mon.nature };
  });
}

function ledgerAt(data: Ledger, position: number, spends: readonly Spend[]): Ledger {
  const counted = countedAt(position, spends);
  if (counted.length === 0) return data;
  return { items: spentItems(data.items, counted), money: spentMoney(data.money, counted), pokemon: withBought(data.pokemon, counted) };
}

export function spentAt(data: Snapshot, position: number, spends: readonly Spend[]): Snapshot {
  const counted = countedAt(position, spends);
  if (counted.length === 0) return data;
  return {
    ...data,
    items: spentItems(data.items, counted),
    trainer: { ...data.trainer, money: spentMoney(data.trainer.money, counted) },
    pokemon: withBought(data.pokemon, counted),
  };
}

function spendOf(team: LedgerTeam, snapshots: readonly LedgerSnapshot[], spends: readonly Spend[], costs: GameCosts): Spend[] {
  return snapshots.flatMap((source) => {
    const members = team.slots.flatMap((member) => (member && !isFree(member) && member.source === source.id ? [member] : []));
    if (members.length === 0) return [];
    const view = ledgerAt(source.data, source.position, spends);
    const mintsLeft = new Map<string, number>();
    for (const entry of view.items) {
      const nature = mintNature(entry.item);
      if (nature) mintsLeft.set(nature, (mintsLeft.get(nature) ?? 0) + entry.quantity);
    }
    const spend: Spend = { position: source.position, setas: 0, mints: new Map(), money: 0, bought: new Map() };
    for (const member of members) {
      const mon = view.pokemon[member.index];
      if (!mon || mon.species !== member.species) continue;
      const change: Bought = {};
      if (member.ability !== null && member.ability !== mon.ability) {
        spend.setas += costs.abilitySetas;
        change.ability = member.ability;
      }
      if (member.nature !== null && member.nature !== mon.nature) {
        const held = mintsLeft.get(member.nature) ?? 0;
        if (held > 0) {
          mintsLeft.set(member.nature, held - 1);
          spend.mints.set(member.nature, (spend.mints.get(member.nature) ?? 0) + 1);
        } else spend.money += costs.mintPrice;
        change.nature = member.nature;
      }
      if (mon.personalId != null && (change.ability || change.nature)) spend.bought.set(mon.personalId, { ...spend.bought.get(mon.personalId), ...change });
    }
    return [spend];
  });
}

export function carried<M extends LedgerPokemon>(pokemon: readonly M[], spends: readonly Spend[]): M[] {
  return withBought(pokemon, spends);
}

const spendable = (item: string) => item === MINI_SETA || mintNature(item) !== null;

const quantityIn = (items: Snapshot["items"], item: string) => items.reduce((sum, entry) => (entry.item === item ? sum + entry.quantity : sum), 0);

export function capped(items: Snapshot["items"], most: Snapshot["items"]): Snapshot["items"] {
  return items.flatMap((entry) => {
    if (!spendable(entry.item)) return [entry];
    const quantity = Math.min(entry.quantity, quantityIn(most, entry.item));
    return quantity > 0 ? [{ ...entry, quantity }] : [];
  });
}

export type HiddenChange = { personalId: number; change: ChargedChange };

export function undone<M extends Pick<LedgerPokemon, "ability" | "nature" | "personalId">>(pokemon: readonly M[], hidden: readonly HiddenChange[]): M[] {
  return pokemon.map((mon) => {
    if (mon.personalId == null) return mon;
    let { ability, nature } = mon;
    for (const { personalId, change } of hidden) {
      if (personalId !== mon.personalId) continue;
      if (change.kind === "changeAbility" && ability === change.ability) ability = change.was;
      if (change.kind === "changeNature" && nature === change.nature) nature = change.was;
    }
    return { ...mon, ability, nature };
  });
}

const matchesSpent = ({ change }: HiddenChange) => (item: string) => (change.kind === "changeAbility" ? item === MINI_SETA : mintNature(item) === change.nature);

const spentCount = ({ change }: HiddenChange) => (change.kind === "changeAbility" ? change.setas : 1);

function given<E extends { item: string; quantity: number }>(items: readonly E[], hidden: HiddenChange, fresh: E | undefined): E[] {
  const matches = matchesSpent(hidden);
  const count = spentCount(hidden);
  const at = items.findIndex((entry) => matches(entry.item));
  if (at >= 0) return items.map((entry, index) => (index === at ? { ...entry, quantity: entry.quantity + count } : entry));
  return fresh && count > 0 ? [...items, { ...fresh, quantity: count }] : [...items];
}

export function withItemsBack(items: Snapshot["items"], hidden: readonly HiddenChange[], known: Snapshot["items"]): Snapshot["items"] {
  return hidden.reduce((left, one) => given(left, one, known.find((entry) => matchesSpent(one)(entry.item))), items);
}

function bagBack(bag: Snapshot["bag"], hidden: readonly HiddenChange[], known: Snapshot["items"]): Snapshot["bag"] {
  return hidden.reduce((pockets, one) => {
    const fresh = known.find((entry) => matchesSpent(one)(entry.item));
    const home = pockets.find(({ items }) => items.some((entry) => matchesSpent(one)(entry.item)))?.pocket ?? fresh?.pocket;
    if (home == null) return pockets;
    const held = pockets.some(({ pocket }) => pocket === home) ? pockets : [...pockets, { pocket: home, items: [] }].sort((a, b) => a.pocket - b.pocket);
    const entry = fresh && { item: fresh.item, showdown: fresh.showdown, quantity: 0 };
    return held.map((pocket) => (pocket.pocket === home ? { ...pocket, items: given(pocket.items, one, entry) } : pocket));
  }, bag);
}

export function withoutHidden(data: Snapshot, hidden: readonly HiddenChange[], known: Snapshot["items"]): Snapshot {
  if (hidden.length === 0) return data;
  return { ...data, items: withItemsBack(data.items, hidden, known), bag: bagBack(data.bag, hidden, known), pokemon: undone(data.pokemon, hidden), fainted: undone(data.fainted, hidden) };
}

type HadPokemon = LedgerPokemon & Pick<SheetPokemon, "abilities">;

const abilitySlots = (mon: HadPokemon) => [...(mon.abilities?.base ?? []).map((id, at) => ({ id, slot: `base ${at}` })), ...(mon.abilities?.hidden ?? []).map((id, at) => ({ id, slot: `hidden ${at}` }))];

function abilityAs(mon: HadPokemon, now: HadPokemon): string | null {
  if (now.species === mon.species) return now.ability;
  const slot = abilitySlots(now).find(({ id }) => id === now.ability)?.slot;
  if (slot) return abilitySlots(mon).find((one) => one.slot === slot)?.id ?? null;
  return abilitySlots(mon).some(({ id }) => id === now.ability) ? now.ability : null;
}

export function hadSince(pokemon: readonly HadPokemon[], live: readonly HadPokemon[]): HadChange[] {
  const byId = new Map(live.flatMap((mon) => (mon.personalId == null ? [] : [[mon.personalId, mon] as const])));
  return pokemon.flatMap((mon, index) => {
    const now = mon.personalId == null ? undefined : byId.get(mon.personalId);
    if (!now) return [];
    const as = abilityAs(mon, now);
    const ability = as === mon.ability ? null : as;
    const nature = now.nature === mon.nature ? null : now.nature;
    return ability !== null || nature !== null ? [{ index, ability, nature }] : [];
  });
}

export type TeamCharge = { personalId: number; pokemon: ActionPokemon; change: ChargedChange };

export function changesOf(slots: TeamSlots, source: string, view: Snapshot, abilitySetas: number, had: readonly HadChange[]): { charges: TeamCharge[]; setasShort: boolean; mintsShort: boolean } {
  const charges = slots.flatMap((member): TeamCharge[] => {
    if (!member || isFree(member) || member.source !== source) return [];
    const mon = view.pokemon[member.index];
    if (!mon || mon.species !== member.species || mon.personalId == null) return [];
    const since = had.find((one) => one.index === member.index);
    const ability = since?.ability ?? mon.ability;
    const nature = since?.nature ?? mon.nature;
    const of = { personalId: mon.personalId, pokemon: { species: mon.species, nickname: mon.nickname, level: mon.level } };
    return [
      ...(member.ability !== null && member.ability !== mon.ability ? [{ ...of, change: { kind: "changeAbility" as const, ability: member.ability, setas: abilitySetas, was: ability, ...(member.ability === ability ? { had: true as const } : {}) } }] : []),
      ...(member.nature !== null && member.nature !== mon.nature ? [{ ...of, change: { kind: "changeNature" as const, nature: member.nature, was: nature, ...(member.nature === nature ? { had: true as const } : {}) } }] : []),
    ];
  });
  const paid = charges.filter(({ change }) => !change.had);
  const natures = paid.flatMap(({ change }) => (change.kind === "changeNature" ? [change.nature] : []));
  const setas = paid.reduce((sum, { change }) => (change.kind === "changeAbility" ? sum + change.setas : sum), 0);
  return {
    charges,
    setasShort: setas > quantityIn(view.items, MINI_SETA),
    mintsShort: natures.some((nature) => natures.filter((one) => one === nature).length > view.items.reduce((sum, entry) => (mintNature(entry.item) === nature ? sum + entry.quantity : sum), 0)),
  };
}

export function ledgerSpends(snapshots: readonly LedgerSnapshot[], teams: readonly LedgerTeam[], costs: GameCosts): Spend[] {
  const ordered = [...snapshots].sort((a, b) => a.position - b.position);
  const spends: Spend[] = [];
  for (const team of [...teams].sort((a, b) => a.lockedAt.getTime() - b.lockedAt.getTime())) spends.push(...spendOf(team, ordered, spends, costs));
  return spends;
}
