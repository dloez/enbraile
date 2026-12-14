import { and, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import type { AdminGame, GameFlag } from "../../shared/sync.js";
import { requireAdmin } from "./admin.js";
import { db } from "./db.js";
import { says } from "./i18n.js";
import { playerState, series, seriesEvent, seriesPlayer, user } from "./schema.js";
import { heldOf } from "./settings.js";

const t = says({
  en: {
    noSeries: "No such series",
    noPlayer: "No such player in this series",
  },
  es: {
    noSeries: "Esa serie no existe",
    noPlayer: "Ese jugador no está en esta serie",
  },
});

export const adminGame = new Hono();

adminGame.use(requireAdmin);

adminGame.get("/:id/players/:player/game", async (c) => {
  const [seriesRow] = await db.select({ id: series.id, number: series.number, name: series.name }).from(series).where(eq(series.id, c.req.param("id")));
  if (!seriesRow) return c.json({ error: t(c).noSeries }, 404);
  const [playerRow] = await db
    .select({ id: user.id, name: user.name })
    .from(seriesPlayer)
    .innerJoin(user, eq(user.id, seriesPlayer.userId))
    .where(and(eq(seriesPlayer.seriesId, seriesRow.id), eq(seriesPlayer.userId, c.req.param("player"))));
  if (!playerRow) return c.json({ error: t(c).noPlayer }, 404);
  const current = (await heldOf(seriesRow.id))?.version ?? null;
  const [row] = await db
    .select()
    .from(playerState)
    .where(and(eq(playerState.seriesId, seriesRow.id), eq(playerState.userId, playerRow.id)));
  const [wipe] = row
    ? await db
        .select({ at: seriesEvent.at })
        .from(seriesEvent)
        .where(and(eq(seriesEvent.seriesId, seriesRow.id), eq(seriesEvent.userId, playerRow.id), eq(seriesEvent.kind, "wipe")))
        .orderBy(desc(seriesEvent.at))
        .limit(1)
    : [];
  const flags: GameFlag[] = [
    ...(wipe && row && row.state.pokemon.length === 0 ? [{ kind: "wipe" as const, since: wipe.at.toISOString() }] : []),
    ...(row?.oldSettingsAt && row.settingsVersion !== null && current !== null ? [{ kind: "oldSettings" as const, since: row.oldSettingsAt.toISOString(), running: row.settingsVersion, current }] : []),
  ];
  const game: AdminGame["game"] = row
    ? {
        syncedAt: row.syncedAt.toISOString(),
        stateAt: row.stateAt.toISOString(),
        lastEvent: row.lastEvent,
        settings: row.settingsVersion,
        answered: row.answeredVersion,
        state: {
          trainer: row.state.trainer,
          playTime: row.state.playTime,
          party: row.state.pokemon.slice(0, row.state.party).map((mon) => ({ species: mon.species, nickname: mon.nickname, level: mon.level, shiny: mon.shiny })),
          living: row.state.pokemon.length,
          fainted: row.state.fainted.length,
          items: row.state.items.length,
          counters: row.state.counters,
        },
      }
    : null;
  return c.json({ series: seriesRow, player: playerRow, current, game, flags } satisfies AdminGame);
});
