import { createPrivateKey, type KeyObject, sign, timingSafeEqual } from "node:crypto";
import { Team } from "@pkmn/sets";
import { and, desc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { type Context, Hono } from "hono";
import * as z from "zod";
import { FAINTED_PER_GAME } from "../../shared/league.js";
import { broughtOf, SHOWDOWN_KEY_ALGORITHM, SHOWDOWN_KEY_ID, SHOWDOWN_GAME_KINDS, SHOWDOWN_SERVER_ID, showdownBattleRoom, showdownFormatName, showdownName, SITE_ROOM, toID } from "../../shared/showdown.js";
import { TEAM_SIZE } from "../../shared/team.js";
import { readerOf } from "./reader.js";
import { db } from "./db.js";
import { readObject } from "./files.js";
import { says } from "./i18n.js";
import { matchOf } from "./league.js";
import { keepBattleLog, replayUrl } from "./battle-replays.js";
import { readyFormatName, readyGame, type ReadyGame, readyRoom, type ReadySix, recordGame } from "./match.js";
import { tournament, leagueMatch, leagueRound, series, seriesEvent, showdownBattle, team, user } from "./schema.js";
import { mainRunning, seesSeries, type SeriesRow, seriesColumns, type Viewer, viewer } from "./series-data.js";
import { showdownFormats } from "./showdown-formats.js";
import { teamPageOf } from "./teams.js";

const PLAYER = "2";
const ADMIN = "3";

const t = says({
  en: {
    signIn: "Sign in on the site first, then reload Showdown.",
    waiting: "An admin has not let you in on the site yet.",
    onlyYours: (name: string) => `You can only use your site name, ${name}.`,
    noName: "Your site name needs a letter Showdown can use. Change it on Discord and sign in again.",
    guestName: "Showdown keeps names starting with \"guest\" for guests. Change your name on Discord and sign in again.",
    taken: (id: string) => `Another player's site name is also "${id}" on Showdown. One of you must change it on Discord.`,
    badChallenge: "The Showdown server sent a broken challenge. Reload the page.",
    noKey: "The site has no Showdown login key.",
    unknown: "The site does not answer this Showdown request.",
    notServer: "Only the Showdown server may ask this.",
    badFinish: "The battle's finish does not read.",
    noGame: "No league game has this battle.",
    notPlayers: "The battle's players are not its match's.",
    noReplay: "No such replay",
    replayOf: (a: string, b: string) => `${a} vs. ${b}: replay`,
    noTeam: "This team is not on the site, or not yours. Reload Showdown.",
    badReplay: "The replay does not read.",
  },
  es: {
    signIn: "Inicia sesión primero en la web y vuelve a cargar Showdown.",
    waiting: "Un administrador aún no te ha dado acceso en la web.",
    onlyYours: (name: string) => `Solo puedes usar tu nombre de la web, ${name}.`,
    noName: "Tu nombre en la web necesita una letra que Showdown pueda usar. Cámbialo en Discord y vuelve a iniciar sesión.",
    guestName: "Showdown reserva los nombres que empiezan por \"guest\" para los invitados. Cambia tu nombre en Discord y vuelve a iniciar sesión.",
    taken: (id: string) => `El nombre de otro jugador también es "${id}" en Showdown. Uno de los dos debe cambiarlo en Discord.`,
    badChallenge: "El servidor de Showdown envió un reto roto. Vuelve a cargar la página.",
    noKey: "La web no tiene clave de inicio de sesión de Showdown.",
    unknown: "La web no responde a esta petición de Showdown.",
    notServer: "Solo el servidor de Showdown puede preguntar esto.",
    badFinish: "El final de la batalla no se puede leer.",
    noGame: "Ninguna partida de la liga tiene esta batalla.",
    notPlayers: "Los jugadores de la batalla no son los de su partida.",
    noReplay: "No existe esa repetición",
    replayOf: (a: string, b: string) => `${a} vs. ${b}: repetición`,
    noTeam: "Este equipo no está en la web o no es tuyo. Vuelve a cargar Showdown.",
    badReplay: "La repetición no se puede leer.",
  },
});

let loginKey: KeyObject | undefined;

function key(): KeyObject | undefined {
  const pem = process.env.SHOWDOWN_LOGIN_KEY;
  if (!pem) return undefined;
  loginKey ??= createPrivateKey(pem.replace(/\\n/g, "\n"));
  return loginKey;
}

function challengeOf(challstr: string): string | undefined {
  for (const delim of ["|", "%7C", ";"]) {
    const parts = challstr.split(delim);
    if (parts.length > 1) return parts[0] === SHOWDOWN_KEY_ID && parts[1] && toID(parts[1]) === parts[1] ? parts[1] : undefined;
  }
  return undefined;
}

type Reader = { id: string; name: string; admin: boolean; allowed: boolean };

async function reader(c: Context): Promise<Reader | undefined> {
  const found = await readerOf(c.req.raw);
  if (!found) return undefined;
  const { id, name, admin, allowed } = found;
  return { id, name, admin, allowed };
}

async function nameRefusal(c: Context, who: Reader, userid: string): Promise<string | undefined> {
  if (!who.admin && !who.allowed) return t(c).waiting;
  if (!/[a-z]/.test(userid)) return t(c).noName;
  if (userid.startsWith("guest")) return t(c).guestName;
  const others = await db
    .select({ id: user.id, name: user.name })
    .from(user)
    .where(or(eq(user.admin, true), eq(user.allowed, true)));
  if (others.some((other) => other.id !== who.id && toID(showdownName(other.name)) === userid)) return t(c).taken(userid);
  return undefined;
}

async function assertion(c: Context, who: Reader | undefined, challstr: string, asked?: string): Promise<string> {
  if (!who) return `;;${t(c).signIn}`;
  const name = showdownName(who.name);
  const userid = toID(name);
  if (asked && asked !== userid) return `;;${t(c).onlyYours(name)}`;
  const refusal = await nameRefusal(c, who, userid);
  if (refusal) return `;;${refusal}`;
  const challenge = challengeOf(challstr);
  if (!challenge) return `;;${t(c).badChallenge}`;
  const signer = key();
  if (!signer) return `;;${t(c).noKey}`;
  const data = `${challenge},${userid},${who.admin ? ADMIN : PLAYER},${Math.floor(Date.now() / 1000)},${SHOWDOWN_SERVER_ID}`;
  return `${data};${sign(SHOWDOWN_KEY_ALGORITHM, Buffer.from(data), signer).toString("hex")}`;
}

async function params(c: Context): Promise<Record<string, string>> {
  const body = c.req.method === "POST" ? await c.req.parseBody() : {};
  const all: Record<string, string> = { ...c.req.query() };
  for (const [name, value] of Object.entries(body)) if (typeof value === "string") all[name] = value;
  return all;
}

const dispatch = (response: object) => `]${JSON.stringify(response)}`;

const may = (who: Reader | undefined): who is Reader => Boolean(who && (who.admin || who.allowed));

const FREE_TEAM_FORMAT = "gen9customgame";
const BOX = 24;

const showdownTeamId = (id: string) => Number.parseInt(id.replace(/-/g, "").slice(0, 13), 16) + 1;

async function teamText(teamId: string, owner: Viewer, keep: (at: number) => boolean = () => true): Promise<string> {
  const page = await teamPageOf(teamId, owner);
  if (!page) return "";
  const { liveSlots, stockOf } = await import("../../shared/member-mon.js");
  const { showdownTeam } = await import("../../shared/showdown-team.js");
  const stocks = new Map(page.sources.map((source) => [source.id, stockOf(source)]));
  return showdownTeam(
    liveSlots(page.slots, stocks).map((member, at) => (keep(at) ? member : null)),
    stocks,
    page.battleLevel,
  );
}

async function importTeam(teamId: string, owner: Reader) {
  const text = await teamText(teamId, { id: owner.id, admin: owner.admin });
  if (!text) return undefined;
  return Team.import(text);
}

const ownedTeams = (who: Reader) => db.select({ id: team.id, name: team.name, private: team.private }).from(team).where(eq(team.ownerId, who.id)).orderBy(sql`${team.updatedAt} desc`).all();

const closedFormatId = (row: { number: number; showdown: SeriesRow["showdown"] }) => toID(showdownFormatName(row.number, row.showdown, "closed"));

async function freeTeamFormat(): Promise<string> {
  const [running] = await db.select({ number: series.number, showdown: series.showdown }).from(series).where(mainRunning()).orderBy(desc(series.number)).limit(1);
  return running ? closedFormatId(running) : FREE_TEAM_FORMAT;
}

async function teamFormats(who: Reader): Promise<Map<string, string>> {
  const rows = await db
    .select({ id: team.id, number: series.number, showdown: series.showdown })
    .from(team)
    .leftJoin(leagueMatch, eq(leagueMatch.id, team.matchId))
    .leftJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .leftJoin(tournament, or(eq(tournament.id, team.tournamentId), eq(tournament.id, leagueMatch.tournamentId)))
    .innerJoin(series, or(eq(series.id, leagueRound.seriesId), eq(series.id, tournament.seriesId)))
    .where(eq(team.ownerId, who.id));
  return new Map(rows.map((row) => [row.id, closedFormatId(row)]));
}

const teamName = (name: string) => name.replace(/[|\\/\r\n]+/g, " ").trim();

async function teamsOf(who: Reader) {
  const listed = [];
  const formats = await teamFormats(who);
  const free = await freeTeamFormat();
  for (const row of await ownedTeams(who)) {
    const imported = await importTeam(row.id, who);
    if (!imported?.team.length) continue;
    listed.push({
      teamid: showdownTeamId(row.id),
      name: teamName(row.name),
      format: formats.get(row.id) ?? free,
      capacity: imported.team.length > TEAM_SIZE ? BOX : TEAM_SIZE,
      team: imported.team.map((set) => set.species ?? set.name ?? "").join(","),
      private: row.private,
    });
  }
  return listed;
}

async function packedTeam(who: Reader, teamid: number): Promise<string | undefined> {
  if (!Number.isSafeInteger(teamid)) return undefined;
  const row = (await ownedTeams(who)).find((one) => showdownTeamId(one.id) === teamid);
  if (!row) return undefined;
  const imported = await importTeam(row.id, who);
  return imported?.team.length ? imported.pack() : undefined;
}

export const showdown = new Hono();

const serverAsking = (query: Record<string, string>) => query.serverid === SHOWDOWN_SERVER_ID && matchesSecret(query.servertoken ?? "");

const replayInput = z.object({
  id: z.string().max(200),
  log: z.string().min(1).max(5_000_000),
  players: z.string().max(200),
  format: z.string().min(1).max(100),
});

const FREE_REPLAY = /^([a-z0-9]+)-[0-9]+$/;

async function addReplay(c: Context, asked: unknown, trusted: boolean, ip: string): Promise<object> {
  if (!trusted) return { errorip: ip };
  const read = replayInput.safeParse(asked);
  if (!read.success) return { actionerror: t(c).badReplay };
  const { id, log, players, format } = read.data;
  if (await gameOfRoom(`${BATTLE_PREFIX}${id}`)) return { replayid: id };
  const names = players.split(",");
  if (FREE_REPLAY.exec(id)?.[1] !== toID(format) || names.length < 2 || names.some((name) => !name || name.length > 18)) return { actionerror: t(c).badReplay };
  const logKey = await keepBattleLog(id, log);
  await db
    .insert(showdownBattle)
    .values({ id, logKey, players: names, format })
    .onConflictDoUpdate({ target: showdownBattle.id, set: { players: names, format, endedAt: new Date() }, setWhere: isNull(showdownBattle.matchId) });
  return { replayid: id };
}

showdown.on(["GET", "POST"], "/action.php", async (c) => {
  const query = await params(c);
  if (query.json !== undefined && !query.act) {
    const asked = await Promise.resolve()
      .then((): unknown => JSON.parse(query.json))
      .catch(() => null);
    if (!Array.isArray(asked)) return c.text(dispatch({ actionerror: t(c).unknown }));
    const trusted = serverAsking(query);
    const ip = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || "?";
    const answers = [];
    for (const one of asked) {
      const act = typeof one === "object" && one !== null && "act" in one ? one.act : undefined;
      answers.push(act === "addreplay" ? await addReplay(c, one, trusted, ip) : { actionerror: t(c).unknown });
    }
    return c.text(dispatch(answers));
  }
  const who = await reader(c);
  if (query.act === "upkeep") {
    if (!who) return c.text(dispatch({ loggedin: false, username: "", assertion: "" }));
    const text = await assertion(c, who, query.challstr ?? query.challenge ?? "");
    return c.text(dispatch({ loggedin: !text.startsWith(";"), username: showdownName(who.name), assertion: text }));
  }
  if (query.act === "getassertion") {
    return c.text(await assertion(c, who, query.challstr ?? query.challenge ?? "", toID(query.userid ?? "")));
  }
  if (query.act === "getteams") return c.text(dispatch({ teams: may(who) ? await teamsOf(who) : [] }));
  if (query.act === "getteam") {
    const packed = may(who) ? await packedTeam(who, Number(query.teamid)) : undefined;
    return c.text(dispatch(packed ? { team: packed } : { actionerror: t(c).noTeam }));
  }
  return c.text(dispatch({ actionerror: t(c).unknown }));
});

function matchesSecret(given: string, prefix = ""): boolean {
  const secret = process.env.SHOWDOWN_SECRET;
  if (!secret) return false;
  const want = Buffer.from(`${prefix}${secret}`);
  const sent = Buffer.from(given);
  return want.length === sent.length && timingSafeEqual(want, sent);
}

const fromServer = (c: Context) => matchesSecret(c.req.header("authorization") ?? "", "Bearer ");

export async function fromShowdownServer(c: Context): Promise<boolean> {
  if (!c.req.path.startsWith("/api/showdown/")) return false;
  if (fromServer(c)) return true;
  return c.req.path === "/api/showdown/action.php" && serverAsking(await params(c));
}

type Allowed = { id: string; name: string; admin: boolean };

async function allowedUsers(): Promise<(Allowed & { showdown: string })[]> {
  const rows = await db.select({ id: user.id, name: user.name, admin: user.admin }).from(user).where(or(eq(user.admin, true), eq(user.allowed, true)));
  return rows.map((row) => ({ id: row.id, name: row.name, admin: Boolean(row.admin), showdown: toID(showdownName(row.name)) }));
}

type Playable = { match: typeof leagueMatch.$inferSelect; row: SeriesRow; ready: ReadyGame };

async function playable(): Promise<Playable[]> {
  const rows = await db
    .select({ match: leagueMatch, row: seriesColumns })
    .from(leagueMatch)
    .leftJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .leftJoin(tournament, eq(tournament.id, leagueMatch.tournamentId))
    .innerJoin(series, or(eq(series.id, leagueRound.seriesId), eq(series.id, tournament.seriesId)))
    .where(and(isNull(leagueMatch.gamesA), ne(series.state, "draft")));
  const games: Playable[] = [];
  for (const { match, row } of rows) {
    const ready = await readyGame(db, match);
    if (ready) games.push({ match, row, ready });
  }
  if (!games.length) return games;
  const stored = new Set(
    (await db.select({ matchId: showdownBattle.matchId, number: showdownBattle.number }).from(showdownBattle).where(inArray(showdownBattle.matchId, games.map((game) => game.match.id)))).map(
      (one) => `${one.matchId}:${one.number}`,
    ),
  );
  return games.filter((game) => !stored.has(`${game.match.id}:${game.ready.number}`));
}

const sixText = (six: ReadySix, owner: Viewer) => teamText(six.team, owner, (at) => six.slots.includes(at));

async function battleOf(game: Playable, everyone: (Allowed & { showdown: string })[]) {
  const owners = await db.select({ id: user.id, name: user.name, admin: user.admin }).from(user).where(inArray(user.id, game.ready.sixes.map((six) => six.player)));
  const players = [];
  for (const six of game.ready.sixes) {
    const owner = owners.find((one) => one.id === six.player);
    if (!owner) return null;
    const team = await sixText(six, { id: owner.id, admin: owner.admin });
    if (!team) return null;
    players.push({ id: toID(showdownName(owner.name)), team });
  }
  const readers = everyone.filter((one) => !one.admin);
  const seen = [];
  for (const one of readers) if ((await seesSeries(one, game.row)) && (await matchOf(game.row, game.match.id, one))) seen.push(one.showdown);
  return {
    room: readyRoom(game.match.id, game.ready),
    format: readyFormatName(game.ready),
    players,
    watchers: seen.length === readers.length ? null : seen,
  };
}

showdown.get("/formats", async (c) => {
  if (!fromServer(c)) return c.json({ error: t(c).notServer }, 401);
  return c.json({ formats: await showdownFormats() });
});

showdown.get("/players/:userid", async (c) => {
  if (!fromServer(c)) return c.json({ error: t(c).notServer }, 401);
  const everyone = await allowedUsers();
  const asked = everyone.filter((one) => one.showdown === c.req.param("userid"));
  if (asked.length !== 1) return c.json({ games: [], watch: [] });
  const [asker] = asked;
  const battles = [];
  const watch = [];
  for (const game of await playable()) {
    if (game.match.playerA === asker.id || game.match.playerB === asker.id) {
      const battle = await battleOf(game, everyone);
      if (battle) battles.push(battle);
    } else if ((await seesSeries(asker, game.row)) && (await matchOf(game.row, game.match.id, asker))) watch.push(readyRoom(game.match.id, game.ready));
  }
  return c.json({ games: battles, watch });
});

const finish = z.object({
  room: z.string().max(200),
  winner: z.string().max(50),
  players: z.tuple([z.string().max(50), z.string().max(50)]),
  score: z.tuple([z.int().min(0), z.int().min(0)]),
  log: z.string().min(1).max(5_000_000),
});

const BATTLE_PREFIX = "battle-";

export const battleId = (room: string) => room.slice(BATTLE_PREFIX.length);

export async function gameOfRoom(room: string) {
  const found = SITE_ROOM.exec(room);
  if (!found) return null;
  const ids = await db.select({ id: leagueMatch.id }).from(leagueMatch);
  const named = ids.find((one) => toID(one.id) === found[2]);
  const [match] = named ? await db.select().from(leagueMatch).where(eq(leagueMatch.id, named.id)) : [];
  if (!match) return null;
  const row = await seriesOfMatch(match.id);
  const number = Number(found[3]);
  return row && SHOWDOWN_GAME_KINDS.some((kind) => showdownBattleRoom(match.id, number, row.number, row.showdown, kind) === room) ? { match, number } : null;
}

const clampFainted = (brought: number, left: number) => Math.max(0, Math.min(FAINTED_PER_GAME, brought - left));

showdown.post("/battles", async (c) => {
  if (!fromServer(c)) return c.json({ error: t(c).notServer }, 401);
  const read = finish.safeParse(await c.req.json().catch(() => null));
  if (!read.success) return c.json({ error: t(c).badFinish }, 400);
  const body = read.data;
  const id = battleId(body.room);
  const [held] = await db.select({ id: showdownBattle.id }).from(showdownBattle).where(eq(showdownBattle.id, id));
  if (held) return c.json({ ok: true, stored: false });
  const found = await gameOfRoom(body.room);
  if (!found) return c.json({ error: t(c).noGame }, 404);
  const { match, number } = found;
  const everyone = await allowedUsers();
  const siteOf = (showdownId: string) => everyone.find((one) => one.showdown === showdownId)?.id;
  const sides = body.players.map(siteOf);
  const atA = sides.indexOf(match.playerA);
  const atB = sides.indexOf(match.playerB);
  if (atA < 0 || atB < 0 || atA === atB) return c.json({ error: t(c).notPlayers }, 409);
  const winnerId = body.winner === "" ? null : siteOf(body.winner);
  if (winnerId !== null && winnerId !== match.playerA && winnerId !== match.playerB) return c.json({ error: t(c).notPlayers }, 409);
  const logKey = await keepBattleLog(id, body.log);
  const [claimed] = await db
    .insert(showdownBattle)
    .values({ id, matchId: match.id, number, winnerId, leftA: body.score[atA], leftB: body.score[atB], logKey, outcome: "pending" })
    .onConflictDoNothing()
    .returning({ id: showdownBattle.id });
  if (!claimed) return c.json({ ok: true, stored: false });
  const settle = (outcome: (typeof showdownBattle.$inferInsert)["outcome"]) => db.update(showdownBattle).set({ outcome }).where(eq(showdownBattle.id, id)).run();
  try {
    if (winnerId === null) {
      await settle("tie");
      return c.json({ ok: true, stored: true, outcome: "tie" });
    }
    const ready = await readyGame(db, match);
    if (!ready || ready.number !== number) {
      await settle("notNext");
      return c.json({ ok: true, stored: true, outcome: "notNext" });
    }
    const brought = (player: string) => broughtOf(ready.format.showdown, ready.sixes.find((six) => six.player === player)?.slots.length ?? 0);
    const moved = await recordGame(
      match.id,
      {
        winner: winnerId,
        faintedA: clampFainted(brought(match.playerA), body.score[atA]),
        faintedB: clampFainted(brought(match.playerB), body.score[atB]),
        replay: replayUrl(id),
      },
      null,
    );
    const outcome = moved.done ? "recorded" : "refused";
    await settle(outcome);
    return c.json({ ok: true, stored: true, outcome, ...(moved.done ? {} : { refused: moved.refused }) });
  } catch (error) {
    await db.delete(showdownBattle).where(eq(showdownBattle.id, id));
    throw error;
  }
});

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function seriesOfMatch(matchId: string): Promise<SeriesRow | undefined> {
  const [found] = await db
    .select({ row: seriesColumns })
    .from(leagueMatch)
    .leftJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .leftJoin(tournament, eq(tournament.id, leagueMatch.tournamentId))
    .innerJoin(series, or(eq(series.id, leagueRound.seriesId), eq(series.id, tournament.seriesId)))
    .where(eq(leagueMatch.id, matchId));
  return found?.row;
}

async function leagueSides(matchId: string, reader: { id: string; admin?: boolean | null }): Promise<string[] | null> {
  const row = await seriesOfMatch(matchId);
  if (!row || !(await seesSeries({ id: reader.id, admin: Boolean(reader.admin) }, row))) return null;
  const page = await matchOf(row, matchId, { id: reader.id, admin: Boolean(reader.admin) });
  return page ? [page.a.name, page.b.name] : null;
}

async function fightSides(eventId: string, players: string[] | null, reader: Viewer): Promise<string[] | null> {
  const [event] = await db.select({ seriesId: seriesEvent.seriesId }).from(seriesEvent).where(eq(seriesEvent.id, eventId));
  return event && (await seesSeries(reader, { id: event.seriesId })) ? players : null;
}

async function sidesOf(battle: typeof showdownBattle.$inferSelect, reader: Viewer): Promise<string[] | null> {
  if (battle.matchId !== null) return leagueSides(battle.matchId, reader);
  return battle.eventId === null ? battle.players : fightSides(battle.eventId, battle.players, reader);
}

showdown.get("/replays/:id", async (c) => {
  const reader = await viewer(c.req.raw);
  const missing = () => c.text(t(c).noReplay, 404);
  if (!reader) return missing();
  const id = c.req.param("id");
  const [battle] = await db.select().from(showdownBattle).where(eq(showdownBattle.id, id));
  if (!battle) return missing();
  const sides = await sidesOf(battle, reader);
  if (!sides) return missing();
  const log = Buffer.from(await readObject(battle.logKey)).toString("utf8");
  const title = escapeHtml(t(c).replayOf(sides[0] ?? "", sides[1] ?? ""));
  return c.html(`<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title></head>
<body><input type="hidden" name="replayid" value="${escapeHtml(id)}">
<script type="text/plain" class="battle-log-data">${log.replace(/\//g, "\\/")}</script>
<script src="/js/replay-embed.js"></script></body></html>
`);
});
