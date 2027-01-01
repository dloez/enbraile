import { and, desc, eq, getTableColumns, inArray } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { TOURNAMENT_PC_KIND, deathData, UNFINISHED_KIND, unfinishedData } from "../../shared/feed.js";
import type { GameEntry } from "../../shared/game-dex.js";
import { isKeptOut } from "../../shared/league.js";
import { zBuild } from "../../shared/games.js";
import { undoneBySave } from "../../shared/older-save.js";
import { type ActionGift, type AdminGame, type GameActionInput, type GameFlag, gameActionInput, type GiftCatalogue, type GiftDraw, giftDrawKind, SYNC_GEN } from "../../shared/sync.js";
import { requireAdmin } from "./admin.js";
import { body } from "./body.js";
import { db, type Reader, write } from "./db.js";
import { badgesOf, drawGift, TAUGHT_PACKAGE, taughtMachine } from "./gift-draw.js";
import { says } from "./i18n.js";
import { readerOf } from "./reader.js";
import { lastReset } from "./restart.js";
import { game, gameAction, playerState, series, seriesEvent, seriesPlayer, team, user } from "./schema.js";
import { submittedPcs } from "./series-data.js";
import { heldOf, strongLimitOf } from "./settings.js";
import { standing } from "./team-changes.js";

const t = says({
  en: {
    noSeries: "No such series",
    noPlayer: "No such player in this series",
    signIn: "Sign in first",
    notAction: "Not an action the game takes",
    notFainted: "That Pokémon is not among the player's fainted ones in the last sync",
    waiting: "A revive of that Pokémon already waits for the game",
    notHeld: "This series' game does not hold what you want to give",
    finished: "This series is finished: the game takes nothing more from the site",
    oldPackage: `The player's game does not run package v${TAUGHT_PACKAGE} yet, which a TM with a chosen move needs`,
    noDraw: "The site cannot draw gifts for this series' game",
    notSynced: "The player's game has not synced yet, so the site does not know their badges or their bag",
    nothingLeft: "Nothing is left to draw for this player",
  },
  es: {
    noSeries: "Esa serie no existe",
    noPlayer: "Ese jugador no está en esta serie",
    signIn: "Inicia sesión primero",
    notAction: "No es una acción que acepte el juego",
    notFainted: "Ese Pokémon no está entre los caídos del jugador en la última sincronización",
    waiting: "Ya hay una reanimación de ese Pokémon esperando al juego",
    notHeld: "El juego de esta serie no tiene lo que quieres dar",
    finished: "Esta serie ha terminado: el juego ya no recibe nada del sitio",
    oldPackage: `El juego del jugador aún no usa el paquete v${TAUGHT_PACKAGE}, que hace falta para una MT con un movimiento elegido`,
    noDraw: "El sitio no puede sortear regalos para el juego de esta serie",
    notSynced: "El juego del jugador aún no se ha sincronizado, así que el sitio no conoce sus medallas ni su mochila",
    nothingLeft: "No queda nada que sortear para este jugador",
  },
});

export const adminGame = new Hono();

adminGame.use(requireAdmin);

type Applied = Pick<typeof gameAction.$inferSelect, "kind" | "personalId" | "outcome" | "closedAt">;

const notInState = (action: Applied, stateAt: Date | undefined) => action.outcome === "applied" && action.closedAt !== null && stateAt !== undefined && action.closedAt > stateAt;

function revivedSince(actions: readonly Applied[], stateAt: Date | undefined): Map<number, number> {
  const revived = new Map<number, number>();
  for (const action of actions) if (action.kind === "revive" && notInState(action, stateAt) && action.personalId !== null) revived.set(action.personalId, (revived.get(action.personalId) ?? 0) + 1);
  return revived;
}

function stillFallen<M extends { personalId: number | null }>(fainted: readonly M[], revived: ReadonlyMap<number, number>): M[] {
  const left = new Map(revived);
  return fainted.filter((mon) => {
    const owed = mon.personalId === null ? 0 : (left.get(mon.personalId) ?? 0);
    if (owed > 0) left.set(mon.personalId!, owed - 1);
    return owed === 0;
  });
}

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

type SentEvent = Pick<typeof seriesEvent.$inferSelect, "id" | "kind" | "at" | "data">;

function saveFlags(events: readonly SentEvent[], held: Pick<typeof playerState.$inferSelect, "state" | "stateAt"> | undefined): GameFlag[] {
  if (!held) return [];
  const { counters } = held.state;
  const undone = undoneBySave(events, { at: held.stateAt, count: counters.events ?? null });
  const lost = undone.flatMap((event) => {
    const death = event.kind === "death" ? deathData.safeParse(event.data) : undefined;
    return death?.success ? [death.data] : [];
  });
  const over = events.some((event) => event.kind === "credits" || event.kind === TOURNAMENT_PC_KIND);
  const site = events.filter((event) => event.kind === "death").length;
  const game = counters.deaths ?? 0;
  return [
    ...(undone[0] ? [{ kind: "olderSave" as const, since: undone[0].at.toISOString(), events: undone.length, deaths: lost }] : []),
    ...(!over && game > site ? [{ kind: "missingDeaths" as const, game, site }] : []),
  ];
}

async function gameOf({ series: seriesRow, player: playerRow }: Found): Promise<AdminGame> {
  const { baseTotal } = await import("../../shared/dex.js");
  const held = await heldOf(seriesRow.id);
  const current = held?.version ?? null;
  const limit = strongLimitOf(held);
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
  const sent = row
    ? await db
        .select({ id: seriesEvent.id, kind: seriesEvent.kind, at: seriesEvent.at, data: seriesEvent.data })
        .from(seriesEvent)
        .where(and(eq(seriesEvent.seriesId, seriesRow.id), eq(seriesEvent.userId, playerRow.id)))
    : [];
  const unfinished = await db
    .select({ id: seriesEvent.id, at: seriesEvent.at, data: seriesEvent.data })
    .from(seriesEvent)
    .where(and(eq(seriesEvent.seriesId, seriesRow.id), eq(seriesEvent.userId, playerRow.id), eq(seriesEvent.kind, UNFINISHED_KIND)))
    .orderBy(desc(seriesEvent.at));
  const flags: GameFlag[] = [
    ...(wipe && row && row.state.pokemon.every((mon) => limit !== null && isKeptOut(baseTotal(mon.species), limit)) ? [{ kind: "wipe" as const, since: wipe.at.toISOString() }] : []),
    ...(row?.oldSettingsAt && row.settingsVersion !== null && current !== null ? [{ kind: "oldSettings" as const, since: row.oldSettingsAt.toISOString(), running: row.settingsVersion, current }] : []),
    ...saveFlags(sent, row),
    ...unfinished.flatMap(({ id, at, data }) => {
      const fight = unfinishedData.safeParse(data);
      return fight.success ? [{ kind: UNFINISHED_KIND, since: at.toISOString(), id, fight: fight.data } as const] : [];
    }),
  ];
  const synced: AdminGame["game"] = row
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
  const submitted = await submittedPcs(seriesRow.id);
  const actionRows = await db
    .select(getTableColumns(gameAction))
    .from(gameAction)
    .leftJoin(team, eq(team.id, gameAction.teamId))
    .where(and(eq(gameAction.seriesId, seriesRow.id), eq(gameAction.userId, playerRow.id), standing()))
    .orderBy(desc(gameAction.queuedAt));
  const adminIds = [...new Set(actionRows.flatMap((action) => action.queuedBy ?? []))];
  const admins = adminIds.length ? await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, adminIds)) : [];
  const names = new Map(admins.map((admin) => [admin.id, admin.name]));
  const waiting = new Set(actionRows.flatMap((action) => (action.kind === "revive" && action.outcome === null ? [action.personalId] : [])));
  const revived = revivedSince(actionRows, row?.stateAt);
  const fainted = stillFallen(row?.state.fainted ?? [], revived).map((mon) => ({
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
    gift: action.gift,
    change: action.change,
    by: action.queuedBy === null ? playerRow.name : (names.get(action.queuedBy) ?? "?"),
    at: action.queuedAt.toISOString(),
    outcome: action.outcome,
    closedAt: action.closedAt?.toISOString() ?? null,
    reason: action.reason,
    failure: action.failure,
    notInPc: notInState(action, submitted?.get(playerRow.id) ?? row?.stateAt),
  }));
  const tournamentPc = submitted && { at: submitted.get(playerRow.id)?.toISOString() ?? null };
  return { series: seriesRow, player: playerRow, current, minimum, game: synced, flags, tournamentPc, reset: lastReset(db, seriesRow.id, playerRow.id)?.toISOString() ?? null, fainted, actions };
}

adminGame.get("/:id/players/:player/game", async (c) => {
  const where = await found(c);
  if (where instanceof Response) return where;
  return c.json(await gameOf(where));
});

async function catalogueOf(seriesId: string): Promise<GiftCatalogue> {
  const [row] = await db.select({ game: series.gameId, items: game.items, dex: game.dex, build: game.baseBuild }).from(series).leftJoin(game, eq(game.id, series.gameId)).where(eq(series.id, seriesId));
  return { game: row?.game ?? null, items: row?.items ?? [], dex: row?.dex ?? null, draws: zBuild(row?.build ?? null) };
}

adminGame.get("/:id/players/:player/game/gifts", async (c) => {
  const where = await found(c);
  if (where instanceof Response) return where;
  return c.json(await catalogueOf(where.series.id));
});

adminGame.get("/:id/players/:player/game/draw/:kind", async (c) => {
  const where = await found(c);
  if (where instanceof Response) return where;
  const kind = giftDrawKind.safeParse(c.req.param("kind"));
  if (!kind.success) return c.json({ error: t(c).notAction }, 400);
  const { items, dex, draws } = await catalogueOf(where.series.id);
  const settings = (await heldOf(where.series.id))?.settings;
  if (!draws || !settings) return c.json({ error: t(c).noDraw }, 409);
  const mine = and(eq(playerState.seriesId, where.series.id), eq(playerState.userId, where.player.id));
  const [held] = await db.select({ state: playerState.state, stateAt: playerState.stateAt, package: playerState.packageVersion }).from(playerState).where(mine);
  if (!held) return c.json({ error: t(c).notSynced }, 409);
  if (kind.data === "tm" && (held.package ?? 0) < TAUGHT_PACKAGE) return c.json({ error: t(c).oldPackage }, 409);
  const queued = await db
    .select({ kind: gameAction.kind, personalId: gameAction.personalId, outcome: gameAction.outcome, closedAt: gameAction.closedAt, gift: gameAction.gift })
    .from(gameAction)
    .where(and(eq(gameAction.seriesId, where.series.id), eq(gameAction.userId, where.player.id), eq(gameAction.kind, "giftItem")));
  const given = queued.flatMap(({ gift, ...action }) => (gift?.kind === "giftItem" && gift.item.move && (action.outcome === null || notInState(action, held.stateAt)) ? [{ item: gift.item.item, move: gift.item.move }] : []));
  const { dexFor } = await import("../../shared/dex.js");
  const moves = dexFor(SYNC_GEN).moves;
  const moveId = (move: GameEntry) => moves.get(move.nameEn ?? move.id).id;
  const gift = drawGift(kind.data, { items, dex, state: held.state, package: held.package, windows: settings.windows, catchMax: settings.catchMax, given, moveId });
  if (!gift) return c.json({ error: t(c).nothingLeft }, 409);
  return c.json({ gift, badges: badgesOf(held.state) } satisfies GiftDraw);
});

type Refusal = "notFainted" | "waiting" | "notHeld" | "finished" | "oldPackage";

type Wanted = Pick<typeof gameAction.$inferInsert, "personalId" | "pokemon" | "gift">;

function giftOf(input: Exclude<GameActionInput, { kind: "revive" }>, { items, dex, draws }: GiftCatalogue): ActionGift | null {
  if (input.kind === "giftItem") {
    if (input.move !== undefined) {
      const move = draws ? dex?.moves.find((entry) => entry.id === input.move) : undefined;
      const machine = move && taughtMachine(items, input.item, move);
      return machine ? { kind: input.kind, item: machine, count: 1, move: input.move } : null;
    }
    const item = items.find((entry) => entry.item === input.item);
    return item ? { kind: input.kind, item, count: input.count } : null;
  }
  if (input.kind === "giftEgg") return { kind: input.kind };
  const species = dex?.species.find((entry) => entry.id === input.species);
  const form = species?.forms.find((entry) => entry.form === input.form);
  const ability = dex?.abilities.find((entry) => entry.id === input.ability) ?? null;
  const moves = input.moves.flatMap((id) => dex?.moves.find((entry) => entry.id === id) ?? []);
  if (!species || !form || (input.ability !== null && !ability) || moves.length < input.moves.length) return null;
  return { kind: input.kind, species: { id: species.id, name: species.name }, form, level: input.level, nature: input.nature, ability, moves, shiny: input.shiny };
}

function reviveOf(tx: Reader, where: Found, personalId: number): Wanted | Refusal {
  const held = tx
    .select({ state: playerState.state, stateAt: playerState.stateAt })
    .from(playerState)
    .where(and(eq(playerState.seriesId, where.series.id), eq(playerState.userId, where.player.id)))
    .get();
  const asked = tx
    .select({ kind: gameAction.kind, personalId: gameAction.personalId, outcome: gameAction.outcome, closedAt: gameAction.closedAt })
    .from(gameAction)
    .where(and(eq(gameAction.seriesId, where.series.id), eq(gameAction.userId, where.player.id), eq(gameAction.personalId, personalId), eq(gameAction.kind, "revive")))
    .all();
  const mon = stillFallen(held?.state.fainted ?? [], revivedSince(asked, held?.stateAt)).find((one) => one.personalId === personalId);
  if (!mon) return "notFainted";
  return asked.some((action) => action.outcome === null) ? "waiting" : { personalId, pokemon: { species: mon.species, nickname: mon.nickname, level: mon.level } };
}

const REFUSED = { notFainted: 404, waiting: 409, notHeld: 404, finished: 409, oldPackage: 409 } as const satisfies Record<Refusal, number>;

adminGame.post("/:id/players/:player/game/actions", async (c) => {
  const where = await found(c);
  if (where instanceof Response) return where;
  const reader = await readerOf(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const input = await body(c.req.raw, gameActionInput);
  if (!input) return c.json({ error: t(c).notAction }, 400);
  const gift = input.kind === "revive" ? null : giftOf(input, await catalogueOf(where.series.id));
  const refused = write((tx): Refusal | null => {
    if (tx.select({ state: series.state }).from(series).where(eq(series.id, where.series.id)).get()?.state === "finished") return "finished";
    if (input.kind === "giftItem" && input.move !== undefined && gift) {
      const mine = and(eq(playerState.seriesId, where.series.id), eq(playerState.userId, where.player.id));
      if ((tx.select({ package: playerState.packageVersion }).from(playerState).where(mine).get()?.package ?? 0) < TAUGHT_PACKAGE) return "oldPackage";
    }
    const wanted = input.kind === "revive" ? reviveOf(tx, where, input.personalId) : gift ? { gift } : "notHeld";
    if (typeof wanted === "string") return wanted;
    tx.insert(gameAction)
      .values({ id: crypto.randomUUID(), seriesId: where.series.id, userId: where.player.id, kind: input.kind, queuedBy: reader.id, reason: input.reason, ...wanted })
      .run();
    return null;
  });
  if (refused) return c.json({ error: t(c)[refused] }, REFUSED[refused]);
  return c.json(await gameOf(where), 201);
});
