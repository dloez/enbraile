import { and, asc, eq, inArray, isNotNull, isNull, lt, ne, notInArray, or, type SQL } from "drizzle-orm";
import { DEFAULT_COSTS } from "../../shared/games.js";
import type { Snapshot } from "../../shared/snapshot.js";
import { capped, carried, changesOf, type LedgerPokemon, type Spend, spentAt, spentItems, type TeamCharge } from "../../shared/spends.js";
import { GAME_NATURES, TEAM_CHANGE_KINDS } from "../../shared/sync.js";
import type { Reader, Tx } from "./db.js";
import { game, gameAction, playerState, save, series, snapshot, team, teamSource } from "./schema.js";

const isChange = inArray(gameAction.kind, [...TEAM_CHANGE_KINDS]);

export const standing = (): SQL => or(notInArray(gameAction.kind, [...TEAM_CHANGE_KINDS]), isNotNull(gameAction.outcome), isNotNull(team.lockedAt))!;

type Held = { spend: Spend; closedAt: Date | null };

const spendOf = ({ change, personalId, outcome }: Pick<typeof gameAction.$inferSelect, "change" | "personalId" | "outcome">): Spend => {
  const ability = change?.kind === "changeAbility" ? change : null;
  const nature = change?.kind === "changeNature" ? change.nature : null;
  const bought = outcome === "unapplied" || personalId === null ? [] : [[personalId, ability ? { ability: ability.ability } : { nature: nature ?? undefined }] as const];
  return { position: 0, setas: ability?.setas ?? 0, mints: new Map(nature ? [[nature, 1]] : []), money: 0, bought: new Map(bought) };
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

export type GameSource = { id: string; seriesId: string; playerId: string; takenAt: Date; data: Snapshot };

export function gameView(tx: Reader, source: GameSource, lockedAt: Date | null, shown?: SQL): Snapshot {
  const held = heldChanges(tx, source.seriesId, source.playerId, lockedAt, shown);
  const view = spentAt(source.data, 0, notIn(held, source.takenAt));
  if (lockedAt) return view;
  const live = tx
    .select({ state: playerState.state, stateAt: playerState.stateAt })
    .from(playerState)
    .where(and(eq(playerState.seriesId, source.seriesId), eq(playerState.userId, source.playerId)))
    .get();
  return live ? { ...view, items: capped(view.items, spentItems(live.state.items, notIn(held, live.stateAt))) } : view;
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
    const { charges, setasShort, mintsShort } = changesOf(held.slots, source.id, view, source.abilitySetas ?? DEFAULT_COSTS.abilitySetas);
    if (!source.data.abilityChange && charges.some((one) => one.change.kind === "changeAbility")) return "abilityClosed";
    if (setasShort) return "fewSetas";
    if (mintsShort) return "noMint";
  }
  return null;
}

const sameChange = (a: TeamCharge["change"], b: TeamCharge["change"] | null) =>
  a.kind === "changeAbility" ? b?.kind === "changeAbility" && a.ability === b.ability : b?.kind === "changeNature" && a.nature === b.nature;

const sendable = ({ change }: TeamCharge) => change.kind === "changeAbility" || GAME_NATURES.some((nature) => nature.toLowerCase() === change.nature);

export function chargeTeam(tx: Tx, teamId: string): void {
  const held = tx.select({ ownerId: team.ownerId, slots: team.slots, lockedAt: team.lockedAt }).from(team).where(eq(team.id, teamId)).get();
  if (!held?.lockedAt) return;
  const { lockedAt } = held;
  tx.delete(gameAction).where(and(eq(gameAction.teamId, teamId), isChange, isNull(gameAction.outcome))).run();
  const made = tx
    .select({ personalId: gameAction.personalId, change: gameAction.change, queuedAt: gameAction.queuedAt })
    .from(gameAction)
    .where(and(eq(gameAction.teamId, teamId), isChange, eq(gameAction.outcome, "applied")))
    .all()
    .filter((one) => one.queuedAt >= lockedAt);
  const now = new Date();
  const queuedAt = now > lockedAt ? now : lockedAt;
  for (const source of gameSources(tx, teamId, held.ownerId)) {
    const { charges } = changesOf(held.slots, source.id, gameView(tx, source, lockedAt), source.abilitySetas ?? DEFAULT_COSTS.abilitySetas);
    for (const charge of charges) {
      if (!sendable(charge) || made.some((one) => one.personalId === charge.personalId && sameChange(charge.change, one.change))) continue;
      tx.insert(gameAction)
        .values({ id: crypto.randomUUID(), seriesId: source.seriesId, userId: held.ownerId, teamId, kind: charge.change.kind, personalId: charge.personalId, pokemon: charge.pokemon, change: charge.change, queuedAt })
        .run();
    }
  }
}
