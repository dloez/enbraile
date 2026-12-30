import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { canLearn, currentAbility, displayName, type Mon } from "../../shared/mon";
import { MOVE_RULE_LABELS, type MoveRule } from "../../shared/pool";
import { defensesOf, describeAbility, describeItem, describeMove, describeNature } from "../../shared/describe";
import { setasOf } from "../../shared/items";
import { teamDone, teamPage } from "../../shared/team";
import { savedSets, type SavedSet, type SetBuild } from "../../shared/set";
import { liveSlots, memberMon, withNature } from "@/teams/dex";
import { holding } from "@/teams/summary";
import { hadAbility, isFree, itemsLeft, naturePrice, ownMon, setasNeeded, type Member, type Slots, type Stocks } from "@/teams/team";
import { messages } from "../../shared/i18n";

const t = messages({
  en: {
    noneLeft: (name: string, item: string) => `${name}'s ${item}: none left in its bag`,
    unknownItem: (name: string, item: string) => `${name}'s ${item}: not an item the site can give`,
    notItsAbility: (name: string, ability: string) => `${name}'s ${ability}: not one of its abilities`,
    noSetas: (name: string, ability: string) => `${name}'s ${ability}: not enough Mini Setas left`,
    noAbilityChange: (name: string, ability: string) => `${name}'s ${ability}: the game did not let abilities be changed yet`,
    noMint: (name: string, nature: string) => `${name}'s ${nature} Nature: no mint of it left in its bag, and none it can buy`,
    unlearnable: (name: string, move: string) => `${name}'s ${move}: it can't learn it in this game`,
    ruled: (name: string, move: string, rule: string) => `${name}'s ${move}: not allowed by this team's moves, "${rule}"`,
  },
  es: {
    noneLeft: (name: string, item: string) => `${item} de ${name}: no queda ninguno en su mochila`,
    unknownItem: (name: string, item: string) => `${item} de ${name}: la web no puede dar ese objeto`,
    notItsAbility: (name: string, ability: string) => `${ability} de ${name}: no es una de sus habilidades`,
    noSetas: (name: string, ability: string) => `${ability} de ${name}: no quedan Mini Setas suficientes`,
    noAbilityChange: (name: string, ability: string) => `${ability} de ${name}: el juego aún no dejaba cambiar habilidades`,
    noMint: (name: string, nature: string) => `Naturaleza ${nature} de ${name}: no queda menta de ella en su mochila ni puede comprarla`,
    unlearnable: (name: string, move: string) => `${move} de ${name}: no puede aprenderlo en esta partida`,
    ruled: (name: string, move: string, rule: string) => `${move} de ${name}: no lo permiten los movimientos de este equipo, «${rule}»`,
  },
});

export function unlinked<M extends Member>(member: M): M {
  if (member.set === undefined) return member;
  const { set: _, ...rest } = member;
  return rest as M;
}

export function buildOf(member: Member, mon: Mon): SetBuild {
  return {
    item: member.item,
    ability: member.ability ?? currentAbility(mon),
    nature: isFree(member) ? member.nature : (member.nature ?? mon.nature?.id ?? null),
    moves: [...member.moves],
  };
}

export interface Applied {
  slots: Slots;
  left: string[];
}

export function applySet(slots: Slots, stocks: Stocks, slot: number, set: SavedSet, rule: MoveRule): Applied {
  const member = slots[slot];
  const shown = memberMon(member ?? null, stocks);
  if (!member || !shown || member.species !== set.species) return { slots, left: [] };
  const name = displayName(shown);
  const left: string[] = [];
  const next = [...slots];
  if (isFree(member)) {
    const item = set.item ? describeItem({ item: set.item, quantity: 1 }) : null;
    if (item && !item.known) left.push(t.unknownItem(name, item.name));
    next[slot] = {
      ...member,
      item: item?.known ? item.id : null,
      ability: set.ability ?? member.ability,
      nature: set.nature ?? member.nature,
      moves: [...set.moves],
      set: set.id,
    };
    return { slots: next, left };
  }
  const mon = ownMon(member, stocks);
  const stock = stocks.get(member.source);
  if (!mon || !stock) return { slots, left: [] };
  const moves = set.moves.map((move) => {
    if (move === null || canLearn(mon, move, rule) !== "no") return move;
    const moveName = describeMove(move).name;
    left.push(canLearn(mon, move, "any") === "no" ? t.unlearnable(name, moveName) : t.ruled(name, moveName, MOVE_RULE_LABELS[rule]));
    return null;
  });
  const built = { ...member, item: null as string | null, ability: null as string | null, nature: null as string | null, moves, set: set.id };
  next[slot] = built;
  if (set.nature && set.nature !== mon.nature?.id) {
    const price = naturePrice(next, stocks, member.source, slot, set.nature);
    if (price.by === "mint" || price.affordable) built.nature = set.nature;
    else left.push(t.noMint(name, describeNature(set.nature)?.name ?? set.nature));
  }
  if (set.ability) {
    const ability = mon.abilities.find((a) => a.id === set.ability);
    if (!ability) left.push(t.notItsAbility(name, describeAbility(set.ability).name));
    else if (!ability.current) {
      if (!stock.costs.abilityChange) left.push(t.noAbilityChange(name, ability.name));
      else if (hadAbility(member, stocks, ability.id) || setasOf(stock.sheet.items) - setasNeeded(next, stocks, member.source, slot) >= stock.costs.abilitySetas) built.ability = ability.id;
      else left.push(t.noSetas(name, ability.name));
    }
  }
  if (set.item) {
    const item = describeItem({ item: set.item, quantity: 1 });
    if (itemsLeft(stock, next, member.source, set.item, slot) > 0) built.item = set.item;
    else left.push(t.noneLeft(name, item.name));
  }
  next[slot] = built;
  return { slots: next, left };
}

export function applyEverywhere(slots: Slots, stocks: Stocks, set: SavedSet, rule: MoveRule): Applied {
  let now = slots;
  const left: string[] = [];
  slots.forEach((member, slot) => {
    if (member?.set !== set.id) return;
    const done = applySet(now, stocks, slot, set, rule);
    now = done.slots;
    left.push(...done.left);
  });
  return { slots: now, left };
}

export async function applyToTeam(teamId: string, set: SavedSet): Promise<string[]> {
  const page = await api(`/teams/${encodeURIComponent(teamId)}`, teamPage);
  const stocks: Stocks = new Map(holding(page.sources).map((held) => [held.id, held]));
  const done = applyEverywhere(liveSlots(page.slots, stocks), stocks, set, page.pool.moves);
  await api(`/teams/${encodeURIComponent(teamId)}`, teamDone, { method: "PUT", body: { slots: done.slots } });
  return done.left;
}

export async function putSetTags(id: string, tags: readonly string[] | null): Promise<void> {
  await api(`/sets/${encodeURIComponent(id)}`, teamDone, { method: "PUT", body: { tags } });
}

export interface SavedSetsState {
  sets: readonly SavedSet[];
  tag: (set: SavedSet, tags: string[] | null) => void;
}

export function useSavedSets(enabled: boolean): SavedSetsState {
  const [sets, setSets] = useState<readonly SavedSet[]>([]);
  const [loads, setLoads] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    api("/sets", savedSets).then(
      (next) => live && setSets(next),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [enabled, loads]);
  return {
    sets,
    tag: (set, tags) => {
      setSets((now) => now.map((one) => (one.id === set.id ? { ...one, tags } : one)));
      putSetTags(set.id, tags).catch(() => setLoads((n) => n + 1));
    },
  };
}

export function previewSet(mon: Mon, set: SavedSet | null): Mon {
  if (!set) return mon;
  const shown = set.nature ? withNature(mon, set.nature) : mon;
  const ability = set.ability && mon.abilities.some((a) => a.id === set.ability) ? set.ability : currentAbility(mon);
  const abilities = mon.abilities.map((a) => ({ ...a, current: a.id === ability }));
  const current = set.moves.flatMap((move) => (move ? [describeMove(move)] : []));
  return {
    ...shown,
    abilities,
    defenses: defensesOf(mon.types, abilities),
    learnable: mon.learnable ? { ...mon.learnable, current } : { current, relearner: [], tms: [], levels: null },
  };
}

export async function applySetAt(teamId: string, slot: number, set: SavedSet): Promise<string[]> {
  const page = await api(`/teams/${encodeURIComponent(teamId)}`, teamPage);
  const stocks: Stocks = new Map(holding(page.sources).map((held) => [held.id, held]));
  const done = applySet(liveSlots(page.slots, stocks), stocks, slot, set, page.pool.moves);
  await api(`/teams/${encodeURIComponent(teamId)}`, teamDone, { method: "PUT", body: { slots: done.slots } });
  return done.left;
}
