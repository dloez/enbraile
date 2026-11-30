import { and, eq, inArray, isNotNull, lt, ne } from "drizzle-orm";
import { DEFAULT_COSTS } from "../../shared/games.js";
import type { Snapshot } from "../../shared/snapshot.js";
import { afterSpends } from "../../shared/spends.js";
import { db } from "./db.js";
import { game, milestone, save, series, snapshot, team, teamSource } from "./schema.js";

type Source = { id: string; seriesId: string; playerId: string };

export async function spentSnapshots(sources: readonly Source[], asOf: Date | null, except: string): Promise<Map<string, Snapshot>> {
  const seriesIds = [...new Set(sources.map((s) => s.seriesId))];
  if (seriesIds.length === 0) return new Map();
  const kept = await db
    .select({ id: series.id, abilitySetas: game.abilitySetas, mintPrice: game.mintPrice })
    .from(series)
    .leftJoin(game, eq(game.id, series.gameId))
    .where(and(inArray(series.id, seriesIds), eq(series.siteSpends, true), eq(series.ingestion, "manual")));
  const out = new Map<string, Snapshot>();
  const pairs = new Map(sources.filter((s) => kept.some((k) => k.id === s.seriesId)).map((s) => [`${s.seriesId} ${s.playerId}`, s] as const));
  for (const { seriesId, playerId } of pairs.values()) {
    const held = kept.find((k) => k.id === seriesId)!;
    const costs = held.abilitySetas === null || held.mintPrice === null ? DEFAULT_COSTS : { abilitySetas: held.abilitySetas, mintPrice: held.mintPrice };
    const snapshots = await db
      .select({ id: snapshot.id, position: milestone.position, data: snapshot.data })
      .from(snapshot)
      .innerJoin(save, eq(save.id, snapshot.saveId))
      .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
      .where(and(eq(save.seriesId, seriesId), eq(save.userId, playerId)));
    if (snapshots.length === 0) continue;
    const locked = await db
      .selectDistinct({ id: team.id, lockedAt: team.lockedAt, slots: team.slots })
      .from(team)
      .innerJoin(teamSource, eq(teamSource.teamId, team.id))
      .where(
        and(
          eq(team.ownerId, playerId),
          isNotNull(team.lockedAt),
          ne(team.id, except),
          inArray(teamSource.snapshotId, snapshots.map((s) => s.id)),
          asOf ? lt(team.lockedAt, asOf) : undefined,
        ),
      );
    if (locked.length === 0) continue;
    const spent = afterSpends(snapshots, locked.map((one) => ({ id: one.id, lockedAt: one.lockedAt!, slots: one.slots })), costs);
    for (const [id, data] of spent) out.set(id, data);
  }
  return out;
}
