import { and, asc, eq, inArray, or, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { requireAdmin } from "./admin.js";
import { db, ascNullsLast } from "./db.js";
import { documentPart } from "./snapshot-parts.js";
import { readObject } from "./files.js";
import { says } from "./i18n.js";
import { tournament, tournamentEntrant, gameSide, leagueGame, leagueMatch, leagueRound, leagueTry, milestone, save, series, seriesPlayer, showdownBattle, snapshot, team, user } from "./schema.js";
import { replayUrl } from "./battle-replays.js";
import type { Snapshot } from "../../shared/snapshot.js";
import { identitiesBy } from "./home.js";

const t = says({
  en: { noSeries: "No such series", noSnapshot: "No such snapshot", noBattle: "No such stored battle" },
  es: { noSeries: "Esa serie no existe", noSnapshot: "Esa captura no existe", noBattle: "Esa batalla guardada no existe" },
});

type Person = { id: string; name: string } | null;

async function people(): Promise<(id: string | null) => Person> {
  const rows = await db.select({ id: user.id, name: user.name }).from(user);
  const names = new Map(rows.map((row) => [row.id, row.name]));
  return (id) => (id ? { id, name: names.get(id) ?? "?" } : null);
}

const at = (value: Date | null) => value?.toISOString() ?? null;

async function seriesByNumber(raw: string) {
  const number = Number(raw);
  if (!Number.isInteger(number)) return undefined;
  const [row] = await db.select().from(series).where(eq(series.number, number));
  return row;
}

const snapshotDetails = {
  id: snapshot.id,
  series: series.number,
  seriesName: series.name,
  playerId: save.userId,
  milestone: milestone.name,
  milestonePosition: milestone.position,
  takenAt: snapshot.takenAt,
  uploadedBy: snapshot.uploadedBy,
  fileName: snapshot.fileName,
  fileSize: snapshot.fileSize,
  slot: snapshot.slot,
  hasRolledZip: snapshot.rolledKey,
  pokemon: snapshot.pokemon,
  fainted: snapshot.fainted,
  faintedSet: snapshot.faintedSet,
  faintedSetBy: snapshot.faintedSetBy,
  faintedSetAt: snapshot.faintedSetAt,
  lives: documentPart<Snapshot["lives"]>("$.lives"),
  livesSet: snapshot.livesSet,
  livesSetBy: snapshot.livesSetBy,
  livesSetAt: snapshot.livesSetAt,
  movedBy: snapshot.movedBy,
  movedAt: snapshot.movedAt,
};

function snapshotsQuery() {
  return db.select(snapshotDetails).from(snapshot).innerJoin(save, eq(save.id, snapshot.saveId)).innerJoin(series, eq(series.id, save.seriesId)).innerJoin(milestone, eq(milestone.id, snapshot.milestoneId));
}

type SnapshotRow = Awaited<ReturnType<ReturnType<typeof snapshotsQuery>["execute"]>>[number];

function snapshotView(row: SnapshotRow, person: (id: string | null) => Person) {
  return {
    id: row.id,
    series: { number: row.series, name: row.seriesName },
    player: person(row.playerId),
    milestone: { name: row.milestone, position: row.milestonePosition },
    takenAt: row.takenAt.toISOString(),
    uploadedBy: person(row.uploadedBy),
    file: { name: row.fileName, size: row.fileSize, slot: row.slot, rolledZip: row.hasRolledZip !== null },
    pokemon: row.pokemon,
    fainted: row.fainted,
    faintedOverride: row.faintedSet === null ? null : { count: row.faintedSet, by: person(row.faintedSetBy), at: at(row.faintedSetAt) },
    lives: row.lives,
    livesOverride: row.livesSet === null ? null : { count: row.livesSet, by: person(row.livesSetBy), at: at(row.livesSetAt) },
    moved: row.movedAt === null ? null : { by: person(row.movedBy), at: at(row.movedAt) },
  };
}

export const adminReads = new Hono();

adminReads.use(requireAdmin);

adminReads.get("/users", async (c) => {
  const rows = await db
    .select({ id: user.id, name: user.name, image: user.image, admin: user.admin, allowed: user.allowed, requestedAt: user.pkmnRequestedAt, createdAt: user.createdAt })
    .from(user)
    .orderBy(asc(user.createdAt));
  const memberships = await db
    .select({ userId: seriesPlayer.userId, series: series.number, state: series.state })
    .from(seriesPlayer)
    .innerJoin(series, eq(series.id, seriesPlayer.seriesId))
    .orderBy(asc(series.number));
  const home = new Map((await identitiesBy({ ids: rows.map((row) => row.id) })).map((identity) => [identity.id, identity]));
  return c.json(
    rows.map((row) => ({
      id: row.id,
      name: row.name,
      username: home.get(row.id)?.username ?? null,
      discordId: home.get(row.id)?.discordId ?? null,
      image: row.image,
      role: row.admin ? "admin" : row.allowed ? "player" : row.requestedAt ? "waiting" : "signedInOnly",
      requestedAt: at(row.requestedAt),
      createdAt: row.createdAt.toISOString(),
      series: memberships.filter((m) => m.userId === row.id).map((m) => ({ number: m.series, state: m.state })),
    })),
  );
});

adminReads.get("/snapshots", async (c) => {
  const filters: SQL[] = [];
  const seriesParam = c.req.query("series");
  if (seriesParam !== undefined) filters.push(eq(series.number, Number(seriesParam)));
  const player = c.req.query("player");
  if (player) filters.push(eq(save.userId, player));
  const [rows, person] = await Promise.all([
    snapshotsQuery()
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(asc(series.number), asc(save.userId), asc(milestone.position)),
    people(),
  ]);
  return c.json(rows.map((row) => snapshotView(row, person)));
});

adminReads.get("/snapshots/:id", async (c) => {
  const [[row], person] = await Promise.all([snapshotsQuery().where(eq(snapshot.id, c.req.param("id"))), people()]);
  if (!row) return c.json({ error: t(c).noSnapshot }, 404);
  const [contents] = await db.select({ data: snapshot.data, world: snapshot.world, missing: snapshot.missing, tmRolls: snapshot.tmRolls }).from(snapshot).where(eq(snapshot.id, row.id));
  return c.json({ ...snapshotView(row, person), ...contents });
});

adminReads.get("/league/:number", async (c) => {
  const found = await seriesByNumber(c.req.param("number"));
  if (!found) return c.json({ error: t(c).noSeries }, 404);
  const person = await people();

  const rounds = await db
    .select({ id: leagueRound.id, milestone: milestone.name, position: milestone.position, mode: leagueRound.mode, byeId: leagueRound.byeId, createdAt: leagueRound.createdAt })
    .from(leagueRound)
    .innerJoin(milestone, eq(milestone.id, leagueRound.milestoneId))
    .where(eq(leagueRound.seriesId, found.id))
    .orderBy(asc(milestone.position));
  const [theTournament] = await db.select().from(tournament).where(eq(tournament.seriesId, found.id));
  const entrants = theTournament ? await db.select().from(tournamentEntrant).where(eq(tournamentEntrant.tournamentId, theTournament.id)).orderBy(asc(tournamentEntrant.seed)) : [];

  const homes = [...rounds.map((round) => eq(leagueMatch.roundId, round.id)), ...(theTournament ? [eq(leagueMatch.tournamentId, theTournament.id)] : [])];
  const matches = homes.length ? await db.select().from(leagueMatch).where(or(...homes)).orderBy(asc(leagueMatch.position)) : [];
  const matchIds = matches.map((match) => match.id);
  const [games, sides, teams, battles] = matchIds.length
    ? await Promise.all([
        db.select().from(leagueGame).where(inArray(leagueGame.matchId, matchIds)).orderBy(asc(leagueGame.number)),
        db.select().from(gameSide).where(inArray(gameSide.matchId, matchIds)).orderBy(asc(gameSide.number)),
        db.select({ id: team.id, name: team.name, ownerId: team.ownerId, matchId: team.matchId, lockedAt: team.lockedAt, lockedBy: team.lockedBy }).from(team).where(inArray(team.matchId, matchIds)),
        db.select().from(showdownBattle).where(inArray(showdownBattle.matchId, matchIds)).orderBy(ascNullsLast(showdownBattle.number), asc(showdownBattle.endedAt)),
      ])
    : [[], [], [], []];
  const tournamentTeams = theTournament
    ? await db.select({ id: team.id, name: team.name, ownerId: team.ownerId, lockedAt: team.lockedAt, lockedBy: team.lockedBy, fixedBy: team.fixedBy, fixedAt: team.fixedAt }).from(team).where(eq(team.tournamentId, theTournament.id))
    : [];

  const matchView = (match: (typeof matches)[number]) => ({
    id: match.id,
    slot: match.slot,
    position: match.position,
    a: person(match.playerA),
    b: person(match.playerB),
    score: match.gamesA === null ? null : { a: match.gamesA, b: match.gamesB, faintedA: match.faintedA, faintedB: match.faintedB },
    createdAt: match.createdAt.toISOString(),
    teams: teams.filter((row) => row.matchId === match.id).map((row) => ({ id: row.id, name: row.name, owner: person(row.ownerId), locked: row.lockedAt ? { at: at(row.lockedAt), by: person(row.lockedBy) } : null })),
    games: [...new Set([...games.filter((g) => g.matchId === match.id).map((g) => g.number), ...sides.filter((s) => s.matchId === match.id).map((s) => s.number)])]
      .sort((x, y) => x - y)
      .map((number) => {
        const played = games.find((g) => g.matchId === match.id && g.number === number);
        return {
          number,
          result: played ? { winner: person(played.winnerId), faintedA: played.faintedA, faintedB: played.faintedB, replay: played.replay, recordedBy: person(played.recordedBy), recordedAt: at(played.recordedAt) } : null,
          sides: sides
            .filter((s) => s.matchId === match.id && s.number === number)
            .map((s) => ({ player: person(s.playerId), ban: s.ban, bannedAt: at(s.bannedAt), picks: s.picks, pickedAt: at(s.pickedAt) })),
        };
      }),
    battles: battles
      .filter((battle) => battle.matchId === match.id)
      .map((battle) => ({
        id: battle.id,
        game: battle.number,
        outcome: battle.outcome,
        winner: person(battle.winnerId),
        left: { a: battle.leftA, b: battle.leftB },
        endedAt: battle.endedAt.toISOString(),
        replayUrl: replayUrl(battle.id),
      })),
  });

  const [saves, tries, enrolled] = await Promise.all([
    db.select().from(save).where(eq(save.seriesId, found.id)),
    db.select().from(leagueTry).where(eq(leagueTry.seriesId, found.id)).orderBy(asc(leagueTry.loggedAt)),
    db.select({ userId: seriesPlayer.userId }).from(seriesPlayer).where(eq(seriesPlayer.seriesId, found.id)),
  ]);

  return c.json({
    series: { number: found.number, name: found.name, state: found.state },
    players: enrolled.map((row) => {
      const held = saves.find((s) => s.userId === row.userId);
      return {
        player: person(row.userId),
        hatched: held?.hatchedSet == null ? null : { count: held.hatchedSet, imported: held.hatchedImported, by: person(held.hatchedSetBy), at: at(held.hatchedSetAt) },
      };
    }),
    rounds: rounds.map((round) => ({
      milestone: { name: round.milestone, position: round.position },
      mode: round.mode,
      bye: person(round.byeId),
      createdAt: round.createdAt.toISOString(),
      matches: matches.filter((match) => match.roundId === round.id).map(matchView),
    })),
    tournament: theTournament
      ? {
          mode: theTournament.mode,
          state: theTournament.state,
          opened: { by: person(theTournament.openedBy), at: at(theTournament.openedAt) },
          started: theTournament.startedAt ? { by: person(theTournament.startedBy), at: at(theTournament.startedAt) } : null,
          entrants: entrants.map((entrant) => ({ seed: entrant.seed, player: person(entrant.playerId) })),
          teams: tournamentTeams.map((row) => ({
            id: row.id,
            name: row.name,
            owner: person(row.ownerId),
            locked: row.lockedAt ? { at: at(row.lockedAt), by: person(row.lockedBy) } : null,
            fixed: row.fixedAt ? { at: at(row.fixedAt), by: person(row.fixedBy) } : null,
          })),
          matches: matches.filter((match) => match.tournamentId === theTournament.id).map(matchView),
        }
      : null,
    tries: tries.map((row) => ({
      id: row.id,
      player: person(row.playerId),
      combatsWon: row.combatsWon,
      teamId: row.teamId,
      members: row.members,
      logged: { by: person(row.loggedBy), at: at(row.loggedAt) },
      edited: row.editedAt ? { by: person(row.editedBy), at: at(row.editedAt) } : null,
    })),
  });
});

adminReads.get("/battles/:id/log", async (c) => {
  const [battle] = await db.select({ logKey: showdownBattle.logKey }).from(showdownBattle).where(eq(showdownBattle.id, c.req.param("id")));
  if (!battle) return c.json({ error: t(c).noBattle }, 404);
  return c.text(Buffer.from(await readObject(battle.logKey)).toString("utf8"));
});
