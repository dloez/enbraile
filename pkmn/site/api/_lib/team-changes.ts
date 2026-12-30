import { and, asc, desc, eq, gt, gte, inArray, isNotNull, isNull, lt, lte, ne, not, notInArray, or, type SQL } from "drizzle-orm";
import { DEFAULT_COSTS } from "../../shared/games.js";
import type { Snapshot } from "../../shared/snapshot.js";
import type { HadChange } from "../../shared/team.js";
import { capped, carried, changesOf, hadSince, type HiddenChange, type LedgerPokemon, type Spend, spentAt, spentItems, type TeamCharge, undone, withItemsBack, withoutHidden } from "../../shared/spends.js";
import { GAME_NATURES, TEAM_CHANGE_KINDS } from "../../shared/sync.js";
import type { Reader, Tx } from "./db.js";
import { game, gameAction, playerState, save, series, snapshot, team, teamSource } from "./schema.js";
import { spendableItems } from "./snapshot-parts.js";

const isChange = inArray(gameAction.kind, [...TEAM_CHANGE_KINDS]);

export const standing = (): SQL => or(notInArray(gameAction.kind, [...TEAM_CHANGE_KINDS]), isNotNull(gameAction.outcome), isNotNull(team.lockedAt))!;

type Held = { spend: Spend; closedAt: Date | null };

const spendOf = ({ change, personalId, outcome }: Pick<typeof gameAction.$inferSelect, "change" | "personalId" | "outcome">): Spend => {
  if (outcome === "unapplied") return { position: 0, setas: 0, mints: new Map(), money: 0, bought: new Map() };
  const ability = change?.kind === "changeAbility" ? change : null;
  const nature = change?.kind === "changeNature" ? change.nature : null;
  const bought = personalId === null ? [] : [[personalId, ability ? { ability: ability.ability } : { nature: nature ?? undefined }] as const];
  return { position: 0, setas: change?.had ? 0 : (ability?.setas ?? 0), mints: new Map(nature && !change?.had ? [[nature, 1]] : []), money: 0, bought: new Map(bought) };
};

export function heldChanges(tx: Reader, seriesId: string, playerId: string, before: Date | null, shown?: SQL): Held[] {
  return tx
    .select({ change: gameAction.change, personalId: gameAction.personalId, outcome: gameAction.outcome, closedAt: gameAction.closedAt })
    .from(gameAction)
    .leftJoin(team, eq(team.id, gameAction.teamId))
    .where(and(eq(gameAction.seriesId, seriesId), eq(gameAction.userId, playerId), isChange, standing(), before ? lt(gameAction.queuedAt, before) : undefined, shown ? or(isNull(team.id), shown) : undefined))
    .orderBy(asc(gameAction.queuedAt))
    .all()
    .map((row) => ({ spend: spendOf(row), closedAt: row.closedAt }));
}

const notIn = (held: readonly Held[], at: Date) => held.filter((one) => one.closedAt === null || one.closedAt > at).map((one) => one.spend);

export function carriedPokemon<M extends LedgerPokemon>(tx: Reader, seriesId: string, playerId: string, before: Date | null, takenAt: Date, pokemon: readonly M[]): M[] {
  return carried(pokemon, notIn(heldChanges(tx, seriesId, playerId, before), takenAt));
}

type Hidden = { teamId: string; one: HiddenChange };

function hiddenChanges(tx: Reader, seriesId: string, playerId: string, at: Date, shown: SQL | undefined): Hidden[] {
  if (!shown) return [];
  return tx
    .select({ teamId: team.id, personalId: gameAction.personalId, change: gameAction.change })
    .from(gameAction)
    .innerJoin(team, eq(team.id, gameAction.teamId))
    .where(and(eq(gameAction.seriesId, seriesId), eq(gameAction.userId, playerId), isChange, eq(gameAction.outcome, "applied"), lte(gameAction.closedAt, at), not(shown)))
    .orderBy(desc(gameAction.closedAt), desc(gameAction.queuedAt))
    .all()
    .flatMap(({ teamId, personalId, change }) => (change && !change.had && personalId !== null ? [{ teamId, one: { personalId, change } }] : []));
}

function itemsBefore(tx: Reader, hidden: readonly Hidden[]): Snapshot["items"] {
  if (hidden.length === 0) return [];
  return tx
    .select({ items: spendableItems() })
    .from(teamSource)
    .innerJoin(snapshot, eq(snapshot.id, teamSource.snapshotId))
    .where(inArray(teamSource.teamId, [...new Set(hidden.map(({ teamId }) => teamId))]))
    .all()
    .flatMap(({ items }) => items);
}

export function beforeHidden(tx: Reader, seriesId: string, playerId: string, at: Date, data: Snapshot, shown: SQL | undefined): Snapshot {
  const hidden = hiddenChanges(tx, seriesId, playerId, at, shown);
  return withoutHidden(data, hidden.map(({ one }) => one), itemsBefore(tx, hidden));
}

export function pokemonBeforeHidden<M extends LedgerPokemon>(tx: Reader, seriesId: string, playerId: string, at: Date, pokemon: readonly M[], shown: SQL | undefined): readonly M[] {
  const hidden = hiddenChanges(tx, seriesId, playerId, at, shown);
  return hidden.length ? undone(pokemon, hidden.map(({ one }) => one)) : pokemon;
}

export type GameSource = { id: string; seriesId: string; playerId: string; takenAt: Date; data: Snapshot };

function liveOf(tx: Reader, source: GameSource) {
  return tx
    .select({ state: playerState.state, stateAt: playerState.stateAt })
    .from(playerState)
    .where(and(eq(playerState.seriesId, source.seriesId), eq(playerState.userId, source.playerId)))
    .get();
}

export function hadLive(tx: Reader, source: GameSource, view: Snapshot, lockedAt: Date | null, shown?: SQL): HadChange[] {
  const live = liveOf(tx, source);
  if (!live || live.stateAt <= source.takenAt) return [];
  const { seriesId, playerId } = source;
  const now = pokemonBeforeHidden(tx, seriesId, playerId, live.stateAt, [...live.state.fainted.flatMap((mon) => (mon.species === null ? [] : [{ ...mon, species: mon.species }])), ...live.state.pokemon], shown);
  return hadSince(view.pokemon, carried(now, notIn(heldChanges(tx, seriesId, playerId, lockedAt, shown), live.stateAt)));
}

export function hadAtLock(tx: Reader, teamId: string, source: GameSource): HadChange[] {
  const rows = tx
    .select({ personalId: gameAction.personalId, change: gameAction.change })
    .from(gameAction)
    .where(and(eq(gameAction.teamId, teamId), eq(gameAction.seriesId, source.seriesId), isChange))
    .all()
    .filter(({ change }) => change?.had);
  return source.data.pokemon.flatMap((mon, index) => {
    const own = rows.flatMap(({ personalId, change }) => (change && personalId !== null && personalId === mon.personalId ? [change] : []));
    if (own.length === 0) return [];
    return [{ index, ability: own.find((one) => one.kind === "changeAbility")?.ability ?? null, nature: own.find((one) => one.kind === "changeNature")?.nature ?? null }];
  });
}

export function gameView(tx: Reader, source: GameSource, lockedAt: Date | null, shown?: SQL): Snapshot {
  const held = heldChanges(tx, source.seriesId, source.playerId, lockedAt, shown);
  const view = spentAt(beforeHidden(tx, source.seriesId, source.playerId, source.takenAt, source.data, shown), 0, notIn(held, source.takenAt));
  if (lockedAt) return view;
  const live = liveOf(tx, source);
  if (!live) return view;
  const hidden = hiddenChanges(tx, source.seriesId, source.playerId, live.stateAt, shown);
  const items = withItemsBack(live.state.items, hidden.map(({ one }) => one), itemsBefore(tx, hidden));
  return { ...view, items: capped(view.items, spentItems(items, notIn(held, live.stateAt))) };
}

function gameSources(tx: Reader, teamId: string, ownerId: string) {
  return tx
    .select({ id: snapshot.id, seriesId: series.id, playerId: save.userId, takenAt: snapshot.takenAt, data: snapshot.data, abilitySetas: game.abilitySetas })
    .from(teamSource)
    .innerJoin(snapshot, eq(snapshot.id, teamSource.snapshotId))
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(series, eq(series.id, save.seriesId))
    .leftJoin(game, eq(game.id, series.gameId))
    .where(and(eq(teamSource.teamId, teamId), eq(save.userId, ownerId), eq(series.ingestion, "automatic"), ne(series.state, "finished")))
    .all();
}

export type Shortfall = "abilityClosed" | "fewSetas" | "noMint";

export function shortfallOf(tx: Reader, teamId: string): Shortfall | null {
  const held = tx.select({ ownerId: team.ownerId, slots: team.slots }).from(team).where(eq(team.id, teamId)).get();
  if (!held) return null;
  for (const source of gameSources(tx, teamId, held.ownerId)) {
    const view = gameView(tx, source, null);
    const { charges, setasShort, mintsShort } = changesOf(held.slots, source.id, view, source.abilitySetas ?? DEFAULT_COSTS.abilitySetas, hadLive(tx, source, view, null));
    if (!source.data.abilityChange && charges.some((one) => one.change.kind === "changeAbility")) return "abilityClosed";
    if (setasShort) return "fewSetas";
    if (mintsShort) return "noMint";
  }
  return null;
}

const sameChange = (a: TeamCharge["change"], b: TeamCharge["change"] | null) =>
  a.kind === "changeAbility" ? b?.kind === "changeAbility" && a.ability === b.ability : b?.kind === "changeNature" && a.nature === b.nature;

const sendable = ({ change }: TeamCharge) => change.kind === "changeAbility" || GAME_NATURES.some((nature) => nature.toLowerCase() === change.nature);

const sameCharge = (a: TeamCharge["change"], b: TeamCharge["change"] | null) =>
  sameChange(a, b) && (a.kind !== "changeAbility" || (b?.kind === "changeAbility" && a.setas === b.setas));

function charge(tx: Tx, teamId: string): void {
  const held = tx.select({ ownerId: team.ownerId, slots: team.slots, lockedAt: team.lockedAt }).from(team).where(eq(team.id, teamId)).get();
  if (!held?.lockedAt) return;
  const { lockedAt } = held;
  tx.delete(gameAction).where(and(eq(gameAction.teamId, teamId), isChange, isNull(gameAction.outcome), lt(gameAction.queuedAt, lockedAt))).run();
  const own = tx
    .select({ id: gameAction.id, seriesId: gameAction.seriesId, personalId: gameAction.personalId, change: gameAction.change, outcome: gameAction.outcome })
    .from(gameAction)
    .where(and(eq(gameAction.teamId, teamId), isChange, or(isNull(gameAction.outcome), eq(gameAction.outcome, "applied")), gte(gameAction.queuedAt, lockedAt)))
    .all();
  const kept = new Set<string>();
  for (const source of gameSources(tx, teamId, held.ownerId)) {
    const view = gameView(tx, source, lockedAt);
    const { charges } = changesOf(held.slots, source.id, view, source.abilitySetas ?? DEFAULT_COSTS.abilitySetas, hadLive(tx, source, view, lockedAt));
    for (const one of charges) {
      if (!sendable(one)) continue;
      const mine = (row: (typeof own)[number]) => row.seriesId === source.seriesId && row.personalId === one.personalId;
      if (own.some((row) => row.outcome === "applied" && mine(row) && sameChange(one.change, row.change))) continue;
      const waiting = own.find((row) => row.outcome === null && !kept.has(row.id) && mine(row) && sameCharge(one.change, row.change));
      if (waiting) {
        kept.add(waiting.id);
        continue;
      }
      tx.insert(gameAction)
        .values({ id: crypto.randomUUID(), seriesId: source.seriesId, userId: held.ownerId, teamId, kind: one.change.kind, personalId: one.personalId, pokemon: one.pokemon, change: one.change, queuedAt: lockedAt })
        .run();
    }
  }
  const dropped = own.filter((row) => row.outcome === null && !kept.has(row.id)).map((row) => row.id);
  if (dropped.length) tx.delete(gameAction).where(inArray(gameAction.id, dropped)).run();
}

export function chargeLater(tx: Tx, ownerId: string, since: Date): void {
  const later = tx
    .select({ id: team.id })
    .from(team)
    .where(and(eq(team.ownerId, ownerId), gt(team.lockedAt, since)))
    .orderBy(asc(team.lockedAt))
    .all();
  for (const { id } of later) charge(tx, id);
}

export function chargeTeam(tx: Tx, teamId: string): void {
  const held = tx.select({ ownerId: team.ownerId, lockedAt: team.lockedAt }).from(team).where(eq(team.id, teamId)).get();
  if (!held?.lockedAt) return;
  charge(tx, teamId);
  chargeLater(tx, held.ownerId, held.lockedAt);
}
