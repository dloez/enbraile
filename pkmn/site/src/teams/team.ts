import type { Mon } from "../../shared/mon";
import { locale } from "../../shared/i18n";
import { fightItems, setasOf } from "../../shared/items";
import type { Sheet } from "@/teams/schema";
import { FREE_LEVEL, FREE_NATURE, isFree, MAX_IV, MOVE_SLOTS, type FreeMember, type OwnMember, type ShownMember, type ShownSlots } from "../../shared/team";
import { ownMon, type Stock, type Stocks } from "../../shared/member-mon";

export { emptySlots, isFree, lastFilled, spreadShown, MAX_TEAM_SIZE, MOVE_SLOTS, nextTeamName, PICK_SIZE, resized, TEAM_SIZE, TEAM_SIZES } from "../../shared/team";

export type { FreeMember, OwnMember, ShownFreeMember } from "../../shared/team";

export { ownMon, stockOf, type Stock, type Stocks } from "../../shared/member-mon";

export type Member = ShownMember;

export type Slots = ShownSlots;

export const EMPTY_SHEET: Sheet = { pokemon: [], items: [], tms: [] };

export function ownOf(member: Member | null): OwnMember | null {
  return member && !isFree(member) ? member : null;
}

export function usedBy(slots: Slots, source: string): number {
  return slots.filter((member) => ownOf(member)?.source === source).length;
}

export function freeCount(slots: Slots): number {
  return slots.filter((member) => member !== null && isFree(member)).length;
}

export type FreeSet = Pick<FreeMember, "level" | "nature" | "evs" | "ivs">;

export function freeSet(nature = FREE_NATURE): FreeSet {
  return {
    level: FREE_LEVEL,
    nature,
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    ivs: { hp: MAX_IV, atk: MAX_IV, def: MAX_IV, spa: MAX_IV, spd: MAX_IV, spe: MAX_IV },
  };
}

export function newFreeMember(species: string, ability: string | null, set: FreeSet): FreeMember {
  return { free: true, species, item: null, ability, ...set, moves: Array.from({ length: MOVE_SLOTS }, () => null) };
}

export function putFree(slots: Slots, slot: number, member: FreeMember): Slots {
  const next = [...slots];
  next[slot] = member;
  return next;
}

export function setFree(slots: Slots, slot: number, set: Partial<FreeSet>): Slots {
  const member = slots[slot];
  if (!member || !isFree(member)) return slots;
  const next = [...slots];
  const { set: _, ...rest } = member;
  next[slot] = set.nature !== undefined && set.nature !== member.nature ? { ...rest, ...set } : { ...member, ...set };
  return next;
}

export function newMember(mon: Mon, source: string): OwnMember {
  return {
    source,
    index: mon.index,
    species: mon.species.id,
    item: null,
    ability: null,
    nature: null,
    moves: Array.from({ length: MOVE_SLOTS }, (_, at) => mon.learnable?.current[at]?.id ?? null),
  };
}

export function putMember(slots: Slots, slot: number, mon: Mon, source: string): Slots {
  const next = [...slots];
  next[slot] = newMember(mon, source);
  return next;
}

export function addMember(slots: Slots, mon: Mon, source: string): Slots | null {
  const free = slots.findIndex((member) => member === null);
  if (free < 0) return null;
  return putMember(slots, free, mon, source);
}

export function removeMember(slots: Slots, slot: number): Slots {
  const next = [...slots];
  next[slot] = null;
  return next;
}

function change(slots: Slots, slot: number, edit: (member: Member) => Member): Slots {
  const member = slots[slot];
  if (!member) return slots;
  const next = [...slots];
  const { set: _, ...edited } = edit(member);
  next[slot] = edited as Member;
  return next;
}

export function heldCount(slots: Slots, source: string, item: string, except?: number): number {
  return slots.filter((member, slot) => slot !== except && ownOf(member)?.source === source && member?.item === item).length;
}

export function quantityOf(stock: Stock, item: string): number {
  return fightItems(stock.sheet.items, stock.pockets).find((entry) => entry.item === item)?.quantity ?? 0;
}

export function itemsLeft(stock: Stock, slots: Slots, source: string, item: string, except?: number): number {
  return quantityOf(stock, item) - heldCount(slots, source, item, except);
}

export function giveItem(stock: Stock | undefined, slots: Slots, slot: number, item: string): Slots | null {
  const member = slots[slot];
  if (!member) return null;
  if (!isFree(member) && (!stock || itemsLeft(stock, slots, member.source, item, slot) <= 0)) return null;
  return change(slots, slot, (member) => ({ ...member, item }));
}

export function setNickname(slots: Slots, slot: number, nickname: string, original: string | null): Slots {
  const member = slots[slot];
  if (!member) return slots;
  const next = [...slots];
  const { nickname: _, ...rest } = member;
  const name = nickname.trim();
  next[slot] = (name === "" || name === original ? rest : { ...rest, nickname: name }) as Member;
  return next;
}

export function takeItem(slots: Slots, slot: number): Slots {
  return change(slots, slot, (member) => ({ ...member, item: null }));
}

export function setMove(slots: Slots, slot: number, at: number, move: string | null): Slots {
  return change(slots, slot, (member) => {
    const moves = member.moves.map((m) => (m === move ? null : m));
    moves[at] = move;
    return { ...member, moves };
  });
}

export function setAbility(slots: Slots, slot: number, ability: string | null, current: string | null): Slots {
  return change(slots, slot, (member) => ({ ...member, ability: ability === current ? null : ability }));
}

function changing(slots: Slots, stocks: Stocks, source: string, except?: number): OwnMember[] {
  return slots.flatMap((member, slot) => {
    const own = ownOf(member);
    return own?.source === source && slot !== except && ownMon(own, stocks) ? [own] : [];
  });
}

export function hadAbility(own: OwnMember, stocks: Stocks, ability: string): boolean {
  return stocks.get(own.source)?.had.get(own.index)?.ability === ability;
}

export function hadNature(own: OwnMember, stocks: Stocks, nature: string): boolean {
  return stocks.get(own.source)?.had.get(own.index)?.nature === nature;
}

export function paysAbility(own: OwnMember | null, stocks: Stocks): boolean {
  return own !== null && own.ability !== null && !hadAbility(own, stocks, own.ability);
}

export function paysNature(own: OwnMember | null, stocks: Stocks): boolean {
  return own !== null && own.nature !== null && !hadNature(own, stocks, own.nature);
}

export function setasNeeded(slots: Slots, stocks: Stocks, source: string, except?: number): number {
  const cost = stocks.get(source)?.costs.abilitySetas ?? 0;
  return changing(slots, stocks, source, except).filter((own) => paysAbility(own, stocks)).length * cost;
}

export function setasLeft(slots: Slots, stocks: Stocks, source: string, except?: number): number {
  const stock = stocks.get(source);
  return stock ? setasOf(stock.sheet.items) - setasNeeded(slots, stocks, source, except) : 0;
}

export function setNature(slots: Slots, slot: number, nature: string, current: string | null): Slots {
  return change(slots, slot, (member) => (isFree(member) ? member : { ...member, nature: nature === current ? null : nature }));
}

export function formatMoney(amount: number): string {
  return `${amount < 0 ? "−" : ""}$${Math.abs(amount).toLocaleString(locale)}`;
}

export function natureFrom(slots: Slots, stocks: Stocks, slot: number): "mint" | "money" | null {
  const own = ownOf(slots[slot] ?? null);
  if (!own || own.nature === null || !paysNature(own, stocks)) return null;
  const earlier = slots.slice(0, slot).filter((member) => {
    const other = ownOf(member);
    return other?.source === own.source && other.nature === own.nature && paysNature(other, stocks) && ownMon(other, stocks);
  }).length;
  return earlier < (stocks.get(own.source)?.mints.get(own.nature) ?? 0) ? "mint" : "money";
}

export interface NatureSpend {
  mints: number;
  money: number;
  missing: number;
}

export function natureSpend(slots: Slots, stocks: Stocks, source: string, except?: number): NatureSpend {
  const stock = stocks.get(source);
  if (!stock) return { mints: 0, money: 0, missing: 0 };
  const wanted = new Map<string, number>();
  for (const own of changing(slots, stocks, source, except)) if (own.nature !== null && paysNature(own, stocks)) wanted.set(own.nature, (wanted.get(own.nature) ?? 0) + 1);
  let mints = 0;
  let bought = 0;
  for (const [nature, count] of wanted) {
    const held = Math.min(count, stock.mints.get(nature) ?? 0);
    mints += held;
    bought += count - held;
  }
  const price = stock.costs.mintPrice;
  return price === null ? { mints, money: 0, missing: bought } : { mints, money: bought * price, missing: 0 };
}

export function moneyLeft(slots: Slots, stocks: Stocks, source: string, except?: number): number | null {
  const money = stocks.get(source)?.money ?? null;
  return money === null ? null : money - natureSpend(slots, stocks, source, except).money;
}

export function mintsLeft(slots: Slots, stocks: Stocks, source: string, nature: string, except?: number): number {
  const held = stocks.get(source)?.mints.get(nature) ?? 0;
  const used = changing(slots, stocks, source, except).filter((own) => own.nature === nature && paysNature(own, stocks)).length;
  return Math.max(0, held - used);
}

export type NaturePrice = { by: "had"; affordable: true } | { by: "mint" } | { by: "money"; price: number; affordable: boolean } | { by: "none"; affordable: false };

export function overspentOn(slots: Slots, stocks: Stocks, source: string): boolean {
  const stock = stocks.get(source);
  if (!stock) return false;
  const barred = !stock.costs.abilityChange && changing(slots, stocks, source).some((own) => own.ability !== null);
  return barred || setasLeft(slots, stocks, source) < 0 || (moneyLeft(slots, stocks, source) ?? 0) < 0 || natureSpend(slots, stocks, source).missing > 0;
}

export function naturePrice(slots: Slots, stocks: Stocks, source: string, slot: number, nature: string): NaturePrice {
  const own = ownOf(slots[slot] ?? null);
  if (own?.source === source && hadNature(own, stocks, nature)) return { by: "had", affordable: true };
  if (mintsLeft(slots, stocks, source, nature, slot) > 0) return { by: "mint" };
  const price = stocks.get(source)?.costs.mintPrice ?? null;
  if (price === null) return { by: "none", affordable: false };
  const left = moneyLeft(slots, stocks, source, slot);
  return { by: "money", price, affordable: price === 0 || (left !== null && left >= price) };
}
