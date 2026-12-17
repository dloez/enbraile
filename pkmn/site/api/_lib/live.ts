import { and, eq, inArray } from "drizzle-orm";
import { deathCounts, feedEvent, seriesEventOf } from "../../shared/feed.js";
import { firstLateGym } from "../../shared/late-gyms.js";
import { RUN_EVENT_KINDS, type RunEvent, runPointsOf } from "../../shared/run-points.js";
import type { TrainerLive } from "../../shared/series.js";
import type { SyncState } from "../../shared/sync.js";
import { db } from "./db.js";
import { eventColumns, parsed } from "./feed.js";
import { playerState, seriesEvent } from "./schema.js";
import { heldOf } from "./settings.js";

export async function liveOf(seriesId: string): Promise<(userId: string) => TrainerLive> {
  const states = await db
    .select({ userId: playerState.userId, state: playerState.state, syncedAt: playerState.syncedAt })
    .from(playerState)
    .where(eq(playerState.seriesId, seriesId));
  const rows = await db
    .select(eventColumns)
    .from(seriesEvent)
    .where(and(eq(seriesEvent.seriesId, seriesId), inArray(seriesEvent.kind, RUN_EVENT_KINDS)));
  const counts = deathCounts(rows.filter((row) => row.kind === "death").map(parsed).filter((event) => event !== null));
  const held = await heldOf(seriesId);
  const runs = new Map<string, RunEvent[]>();
  for (const row of rows) {
    const read = seriesEventOf.or(feedEvent).safeParse({ kind: row.kind, data: row.data });
    if (!read.success) continue;
    const run = runs.get(row.userId) ?? [];
    run.push({ id: row.id, at: row.at, event: read.data, uncounted: row.uncountedAt !== null });
    runs.set(row.userId, run);
  }
  return (userId) => {
    const state = states.find((row) => row.userId === userId);
    return {
      pokemon: state ? state.state.pokemon.length : null,
      deaths: counts.get(userId) ?? 0,
      playTime: state?.state.playTime ?? null,
      syncedAt: state ? state.syncedAt.toISOString() : null,
      lateGym: firstLateGym(runs.get(userId) ?? []),
      run: held ? runPointsOf(runs.get(userId) ?? [], held.settings) : null,
    };
  };
}

export async function stateOf(seriesId: string, userId: string): Promise<{ state: SyncState; stateAt: Date; syncedAt: Date } | undefined> {
  const [held] = await db
    .select({ state: playerState.state, stateAt: playerState.stateAt, syncedAt: playerState.syncedAt })
    .from(playerState)
    .where(and(eq(playerState.seriesId, seriesId), eq(playerState.userId, userId)));
  return held;
}
