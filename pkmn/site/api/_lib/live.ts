import { and, eq } from "drizzle-orm";
import { deathCounts } from "../../shared/feed.js";
import type { TrainerLive } from "../../shared/series.js";
import type { SyncState } from "../../shared/sync.js";
import { db } from "./db.js";
import { eventColumns, parsed } from "./feed.js";
import { playerState, seriesEvent } from "./schema.js";

export async function liveOf(seriesId: string): Promise<(userId: string) => TrainerLive> {
  const states = await db
    .select({ userId: playerState.userId, state: playerState.state, syncedAt: playerState.syncedAt })
    .from(playerState)
    .where(eq(playerState.seriesId, seriesId));
  const deaths = await db
    .select(eventColumns)
    .from(seriesEvent)
    .where(and(eq(seriesEvent.seriesId, seriesId), eq(seriesEvent.kind, "death")));
  const counts = deathCounts(deaths.map(parsed).filter((event) => event !== null));
  return (userId) => {
    const held = states.find((row) => row.userId === userId);
    return {
      pokemon: held ? held.state.pokemon.length : null,
      deaths: counts.get(userId) ?? 0,
      playTime: held?.state.playTime ?? null,
      syncedAt: held ? held.syncedAt.toISOString() : null,
    };
  };
}

export async function stateOf(seriesId: string, userId: string): Promise<{ state: SyncState; syncedAt: Date } | undefined> {
  const [held] = await db
    .select({ state: playerState.state, syncedAt: playerState.syncedAt })
    .from(playerState)
    .where(and(eq(playerState.seriesId, seriesId), eq(playerState.userId, userId)));
  return held;
}
