import { statsWithNature } from "./describe.js";
import type { GameCosts } from "./games.js";
import { MINI_SETA } from "./items.js";
import type { Snapshot } from "./snapshot.js";
import { isFree, type TeamSlots } from "./team.js";

export type LedgerSnapshot = { id: string; position: number; data: Snapshot };

export type LedgerTeam = { id: string; lockedAt: Date; slots: TeamSlots };

type Bought = { ability?: string; nature?: string };

type Spend = { position: number; setas: number; mints: Map<string, number>; money: number; bought: Map<number, Bought> };

const MINT = /^([a-z]+)mint$/;

function mintNature(item: string): string | null {
  return MINT.exec(item.toLowerCase())?.[1] ?? null;
}

function take(items: Snapshot["items"], matches: (item: string) => boolean, count: number): Snapshot["items"] {
  let left = count;
  return items.flatMap((entry) => {
    if (left <= 0 || !matches(entry.item)) return [entry];
    const used = Math.min(left, entry.quantity);
    left -= used;
    return entry.quantity - used > 0 ? [{ ...entry, quantity: entry.quantity - used }] : [];
  });
}

function spentAt(data: Snapshot, position: number, spends: readonly Spend[]): Snapshot {
  const counted = spends.filter((spend) => spend.position <= position);
  if (counted.length === 0) return data;
  let items = data.items;
  const setas = counted.reduce((sum, spend) => sum + spend.setas, 0);
  if (setas > 0) items = take(items, (item) => item === MINI_SETA, setas);
  const mints = new Map<string, number>();
  for (const spend of counted) for (const [nature, count] of spend.mints) mints.set(nature, (mints.get(nature) ?? 0) + count);
  for (const [nature, count] of mints) items = take(items, (item) => mintNature(item) === nature, count);
  const money = counted.reduce((sum, spend) => sum + spend.money, 0);
  const bought = new Map<number, Bought>();
  for (const spend of counted) for (const [id, change] of spend.bought) bought.set(id, { ...bought.get(id), ...change });
  return {
    ...data,
    items,
    trainer: { ...data.trainer, money: data.trainer.money === null ? null : Math.max(0, data.trainer.money - money) },
    pokemon: data.pokemon.map((mon) => {
      const change = mon.personalId == null ? undefined : bought.get(mon.personalId);
      if (!change) return mon;
      const nature = change.nature ?? mon.nature;
      return { ...mon, ability: change.ability ?? mon.ability, nature, stats: change.nature ? statsWithNature(mon, change.nature) : mon.stats };
    }),
  };
}

function spendOf(team: LedgerTeam, snapshots: readonly LedgerSnapshot[], spends: readonly Spend[], costs: GameCosts): Spend[] {
  return snapshots.flatMap((source) => {
    const members = team.slots.flatMap((member) => (member && !isFree(member) && member.source === source.id ? [member] : []));
    if (members.length === 0) return [];
    const view = spentAt(source.data, source.position, spends);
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

export function afterSpends(snapshots: readonly LedgerSnapshot[], teams: readonly LedgerTeam[], costs: GameCosts): Map<string, Snapshot> {
  const ordered = [...snapshots].sort((a, b) => a.position - b.position);
  const spends: Spend[] = [];
  for (const team of [...teams].sort((a, b) => a.lockedAt.getTime() - b.lockedAt.getTime())) spends.push(...spendOf(team, ordered, spends, costs));
  return new Map(ordered.map((snapshot) => [snapshot.id, spentAt(snapshot.data, snapshot.position, spends)]));
}
