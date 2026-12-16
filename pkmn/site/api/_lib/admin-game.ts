import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { type AdminGame, type GameFlag, gameActionInput } from "../../shared/sync.js";
import { requireAdmin } from "./admin.js";
import { body } from "./body.js";
import { db, write } from "./db.js";
import { says } from "./i18n.js";
import { readerOf } from "./reader.js";
import { gameAction, playerState, series, seriesEvent, seriesPlayer, user } from "./schema.js";
import { submittedPcs } from "./series-data.js";
import { heldOf } from "./settings.js";

const t = says({
  en: {
    noSeries: "No such series",
    noPlayer: "No such player in this series",
    signIn: "Sign in first",
    notAction: "Not an action the game takes",
    notFainted: "That Pokémon is not among the player's fainted ones in the last sync",
    waiting: "A revive of that Pokémon already waits for the game",
    finished: "This series is finished: the game takes nothing more from the site",
  },
  es: {
    noSeries: "Esa serie no existe",
    noPlayer: "Ese jugador no está en esta serie",
    signIn: "Inicia sesión primero",
    notAction: "No es una acción que acepte el juego",
    notFainted: "Ese Pokémon no está entre los caídos del jugador en la última sincronización",
    waiting: "Ya hay una reanimación de ese Pokémon esperando al juego",
    finished: "Esta serie ha terminado: el juego ya no recibe nada del sitio",
  },
});

export const adminGame = new Hono();

adminGame.use(requireAdmin);

type Found = { series: AdminGame["series"]; player: AdminGame["player"] };

async function found(c: Context): Promise<Found | Response> {
  const [seriesRow] = await db.select({ id: series.id, number: series.number, name: series.name }).from(series).where(eq(series.id, c.req.param("id") ?? ""));
  if (!seriesRow) return c.json({ error: t(c).noSeries }, 404);
  const [playerRow] = await db
    .select({ id: user.id, name: user.name })
    .from(seriesPlayer)
    .innerJoin(user, eq(user.id, seriesPlayer.userId))
    .where(and(eq(seriesPlayer.seriesId, seriesRow.id), eq(seriesPlayer.userId, c.req.param("player") ?? "")));
  if (!playerRow) return c.json({ error: t(c).noPlayer }, 404);
  return { series: seriesRow, player: playerRow };
}

async function gameOf({ series: seriesRow, player: playerRow }: Found): Promise<AdminGame> {
  const current = (await heldOf(seriesRow.id))?.version ?? null;
  const [kept] = await db.select({ minimum: series.minPackageVersion }).from(series).where(eq(series.id, seriesRow.id));
  const minimum = kept?.minimum ?? null;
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
        package: row.packageVersion,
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
  const actionRows = await db
    .select()
    .from(gameAction)
    .where(and(eq(gameAction.seriesId, seriesRow.id), eq(gameAction.userId, playerRow.id)))
    .orderBy(desc(gameAction.queuedAt));
  const adminIds = [...new Set(actionRows.map((action) => action.queuedBy))];
  const admins = adminIds.length ? await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, adminIds)) : [];
  const names = new Map(admins.map((admin) => [admin.id, admin.name]));
  const waiting = new Set(actionRows.flatMap((action) => (action.outcome === null ? [action.personalId] : [])));
  const fainted = (row?.state.fainted ?? []).map((mon) => ({
    species: mon.species,
    nickname: mon.nickname,
    level: mon.level,
    personalId: mon.personalId,
    waiting: mon.personalId !== null && waiting.has(mon.personalId),
  }));
  const actions = actionRows.map((action) => ({
    id: action.id,
    kind: action.kind,
    pokemon: action.pokemon,
    by: names.get(action.queuedBy) ?? "?",
    at: action.queuedAt.toISOString(),
    outcome: action.outcome,
    closedAt: action.closedAt?.toISOString() ?? null,
    reason: action.reason,
  }));
  const submitted = await submittedPcs(seriesRow.id);
  const cupPc = submitted && { at: submitted.get(playerRow.id)?.toISOString() ?? null };
  return { series: seriesRow, player: playerRow, current, minimum, game, flags, cupPc, fainted, actions };
}

adminGame.get("/:id/players/:player/game", async (c) => {
  const where = await found(c);
  if (where instanceof Response) return where;
  return c.json(await gameOf(where));
});

adminGame.post("/:id/players/:player/game/actions", async (c) => {
  const where = await found(c);
  if (where instanceof Response) return where;
  const reader = await readerOf(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const input = await body(c.req.raw, gameActionInput);
  if (!input) return c.json({ error: t(c).notAction }, 400);
  const queued = write((tx) => {
    if (tx.select({ state: series.state }).from(series).where(eq(series.id, where.series.id)).get()?.state === "finished") return "finished" as const;
    const held = tx
      .select({ state: playerState.state })
      .from(playerState)
      .where(and(eq(playerState.seriesId, where.series.id), eq(playerState.userId, where.player.id)))
      .get();
    const mon = held?.state.fainted.find((one) => one.personalId === input.personalId);
    if (!mon) return "notFainted" as const;
    const already = tx
      .select({ id: gameAction.id })
      .from(gameAction)
      .where(and(eq(gameAction.seriesId, where.series.id), eq(gameAction.userId, where.player.id), eq(gameAction.personalId, input.personalId), isNull(gameAction.outcome)))
      .get();
    if (already) return "waiting" as const;
    tx.insert(gameAction)
      .values({
        id: crypto.randomUUID(),
        seriesId: where.series.id,
        userId: where.player.id,
        kind: input.kind,
        personalId: input.personalId,
        pokemon: { species: mon.species, nickname: mon.nickname, level: mon.level },
        queuedBy: reader.id,
      })
      .run();
    return null;
  });
  if (queued === "notFainted") return c.json({ error: t(c).notFainted }, 404);
  if (queued === "waiting") return c.json({ error: t(c).waiting }, 409);
  if (queued === "finished") return c.json({ error: t(c).finished }, 409);
  return c.json(await gameOf(where), 201);
});
