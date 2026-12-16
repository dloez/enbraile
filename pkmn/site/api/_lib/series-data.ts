import { and, asc, count, eq, exists, getTableColumns, inArray, isNotNull, isNull, ne, not, notExists, or, type SQL, sql } from "drizzle-orm";
import { alias, type AnySQLiteTable } from "drizzle-orm/sqlite-core";
import { type CupMatch, cupRunning, leagueSeen, pairsHidden, type SavedCup, type SeriesSaves, savesSeen } from "../../shared/league.js";
import { type AdminSeries, CHECKLIST_TEXT, type SeriesGate, startChecklist, type TrainerLive } from "../../shared/series.js";
import { cupMilestoneOf, epilogueOf } from "../../shared/save-upload.js";
import { db, folded } from "./db.js";
import { cup, cupEntrant, examQuestion, game, leagueMatch, leagueRound, leagueTry, milestone, save, series, seriesPlayer, seriesSettings, snapshot, team, teamSource, user } from "./schema.js";
import { takenSnapshot } from "./snapshot-parts.js";
import { listedMilestones } from "./milestones.js";
import { readerOf } from "./reader.js";

export type FullSeriesRow = typeof series.$inferSelect;

export type SeriesRow = Omit<FullSeriesRow, "rules" | "rulesEs">;

const { rules: _rules, rulesEs: _rulesEs, ...seriesColumns } = getTableColumns(series);

export { seriesColumns };

export type Viewer = { id: string; admin?: boolean | null };

export function seriesListed(reader: Viewer | undefined): SQL {
  if (reader?.admin) return ne(series.state, "draft");
  const own = reader
    ? exists(
        db
          .select({ one: sql`1` })
          .from(seriesPlayer)
          .where(and(eq(seriesPlayer.seriesId, series.id), eq(seriesPlayer.userId, reader.id))),
      )
    : undefined;
  return and(ne(series.state, "draft"), own ? or(eq(series.hidden, false), own) : eq(series.hidden, false))!;
}

function examOwed(reader: Viewer): SQL {
  return and(
    eq(series.examGate, true),
    ne(series.state, "draft"),
    exists(
      db
        .select({ one: sql`1` })
        .from(seriesPlayer)
        .where(and(eq(seriesPlayer.seriesId, series.id), eq(seriesPlayer.userId, reader.id), isNull(seriesPlayer.examPassedAt))),
    ),
  )!;
}

function saveOwed(reader: Viewer): SQL {
  return and(
    eq(series.saveGate, true),
    eq(series.state, "running"),
    exists(
      db
        .select({ one: sql`1` })
        .from(seriesPlayer)
        .where(and(eq(seriesPlayer.seriesId, series.id), eq(seriesPlayer.userId, reader.id), isNotNull(seriesPlayer.addedAt), isNull(seriesPlayer.enteredAt))),
    ),
  )!;
}

export function seriesShown(reader: Viewer | undefined): SQL {
  return reader && !reader.admin ? and(seriesListed(reader), not(examOwed(reader)), not(saveOwed(reader)))! : seriesListed(reader);
}

export type OwedGate = { id: string; number: number; gate: SeriesGate };

export async function gatesOwed(reader: Viewer): Promise<OwedGate[]> {
  if (reader.admin) return [];
  const columns = { id: series.id, number: series.number };
  const exams = await db.select(columns).from(series).where(examOwed(reader));
  const saves = await db.select(columns).from(series).where(and(saveOwed(reader), not(examOwed(reader))));
  return [...exams.map((one) => ({ ...one, gate: "exam" as const })), ...saves.map((one) => ({ ...one, gate: "save" as const }))].sort((a, b) => a.number - b.number);
}

export const mainRunning = (): SQL => and(eq(series.state, "running"), eq(series.hidden, false))!;

export async function seriesHiddenFrom(reader: Viewer, ids?: readonly string[]): Promise<string[]> {
  if (reader.admin || ids?.length === 0) return [];
  const rows = await db
    .select({ id: series.id })
    .from(series)
    .where(and(ids ? inArray(series.id, [...ids]) : undefined, not(seriesShown(reader))));
  return rows.map((row) => row.id);
}

const aliased = <T extends AnySQLiteTable>(table: T, name: string) => ({ as: sql`${table} ${sql.identifier(name)}`, columns: alias(table, name) });

const shownMatch = aliased(leagueMatch, "shown_match");
const shownCup = aliased(cup, "shown_cup");
const shownRound = aliased(leagueRound, "shown_round");
const lockedTeam = aliased(team, "locked_team");

function lockedOn(match: typeof shownMatch.columns): SQL {
  const locked = lockedTeam.columns;
  return sql`(select count(*) from ${lockedTeam.as} where ${locked.matchId} = ${match.id} and ${locked.lockedAt} is not null)`;
}

export const leagueTeam = (): SQL => or(isNotNull(team.matchId), isNotNull(team.cupId))!;

export const freeTeam = (): SQL => and(isNull(team.matchId), isNull(team.cupId))!;

export function revealed(): SQL<boolean> {
  const [m, r, c] = [shownMatch.columns, shownRound.columns, shownCup.columns];
  const e = cupEntrant;
  const locked = lockedTeam.columns;
  return sql`(exists (select 1 from ${shownMatch.as}
    left join ${shownRound.as} on ${r.id} = ${m.roundId}
    where ${m.id} = ${team.matchId} and (${m.gamesA} is not null or (${r.mode} = 'open' and ${lockedOn(m)} = 2)))
  or exists (select 1 from ${shownCup.as}
    where ${c.id} = ${team.cupId} and ${c.mode} = 'open' and ${c.state} = 'started' and not exists (select 1 from ${e}
      where ${e.cupId} = ${c.id} and not exists (select 1 from ${lockedTeam.as}
        where ${locked.cupId} = ${e.cupId} and ${locked.ownerId} = ${e.playerId} and ${locked.lockedAt} is not null))))`.mapWith(Boolean);
}

async function closedCupTeamsSeen(reader: Viewer): Promise<SQL | undefined> {
  const cups = await db.select({ id: cup.id }).from(cup).where(eq(cup.mode, "closed"));
  if (cups.length === 0) return undefined;
  const ids = cups.map((one) => one.id);
  const entrants = await db.select({ cupId: cupEntrant.cupId, player: cupEntrant.playerId }).from(cupEntrant).where(inArray(cupEntrant.cupId, ids)).orderBy(asc(cupEntrant.seed));
  const matches = await db
    .select({
      cupId: leagueMatch.cupId,
      slot: leagueMatch.slot,
      a: leagueMatch.playerA,
      b: leagueMatch.playerB,
      gamesA: leagueMatch.gamesA,
      gamesB: leagueMatch.gamesB,
      faintedA: leagueMatch.faintedA,
      faintedB: leagueMatch.faintedB,
    })
    .from(leagueMatch)
    .where(inArray(leagueMatch.cupId, ids));
  const shown = ids.flatMap((id) => {
    const seeds = entrants.filter((one) => one.cupId === id).map((one) => one.player);
    const mine = matches.filter((one) => one.cupId === id);
    const running = cupRunning(seeds, new Map(mine.filter((one) => one.slot !== null).map(({ cupId: _cup, slot, ...match }) => [slot!, match satisfies CupMatch])));
    const met = mine.filter((one) => one.gamesA !== null && (one.a === reader.id || one.b === reader.id)).map((one) => (one.a === reader.id ? one.b : one.a));
    const owners = [...new Set([...seeds.filter((player) => !running.has(player)), ...met])];
    return owners.length ? [and(eq(team.cupId, id), inArray(team.ownerId, owners))] : [];
  });
  return shown.length ? or(...shown) : undefined;
}

export async function teamsSeenBy(reader: Viewer): Promise<SQL | undefined> {
  if (reader.admin) return undefined;
  const logged = (await db.selectDistinct({ seriesId: leagueTry.seriesId }).from(leagueTry)).map((row) => row.seriesId);
  const seen = await leaguesSeenBy(reader, logged);
  const held = logged.filter((id) => !seen(id));
  const tryShown = held.length
    ? notExists(
        db
          .select({ id: leagueTry.id })
          .from(leagueTry)
          .where(and(eq(leagueTry.teamId, team.id), inArray(leagueTry.seriesId, held))),
      )
    : undefined;
  const shown = or(eq(team.ownerId, reader.id), and(freeTeam(), eq(team.private, false), tryShown), revealed(), await closedCupTeamsSeen(reader));
  const away = await seriesHiddenFrom(reader);
  return away.length ? and(shown, notInSeries(away)) : shown;
}

export function notInSeries(away: string[]): SQL {
  const one = { one: sql`1` };
  return and(
    notExists(
      db
        .select(one)
        .from(teamSource)
        .innerJoin(snapshot, eq(snapshot.id, teamSource.snapshotId))
        .innerJoin(save, eq(save.id, snapshot.saveId))
        .where(and(eq(teamSource.teamId, team.id), inArray(save.seriesId, away))),
    ),
    notExists(
      db
        .select(one)
        .from(leagueTry)
        .where(and(eq(leagueTry.teamId, team.id), inArray(leagueTry.seriesId, away))),
    ),
    notExists(
      db
        .select(one)
        .from(leagueMatch)
        .leftJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
        .leftJoin(cup, eq(cup.id, leagueMatch.cupId))
        .where(and(eq(leagueMatch.id, team.matchId), or(inArray(leagueRound.seriesId, away), inArray(cup.seriesId, away)))),
    ),
    notExists(
      db
        .select(one)
        .from(cup)
        .where(and(eq(cup.id, team.cupId), inArray(cup.seriesId, away))),
    ),
  )!;
}

export async function hiddenPairs(reader: Viewer, matchIds: readonly string[]): Promise<Set<string>> {
  if (reader.admin || matchIds.length === 0) return new Set();
  const asked = await db.selectDistinct({ roundId: leagueMatch.roundId }).from(leagueMatch).where(inArray(leagueMatch.id, [...matchIds]));
  const roundIds = asked.flatMap((row) => (row.roundId ? [row.roundId] : []));
  if (roundIds.length === 0) return new Set();
  const rounds = await db.select({ id: leagueRound.id, mode: leagueRound.mode, bye: leagueRound.byeId }).from(leagueRound).where(inArray(leagueRound.id, roundIds));
  const matches = await db
    .select({ id: leagueMatch.id, roundId: leagueMatch.roundId, a: leagueMatch.playerA, b: leagueMatch.playerB, gamesA: leagueMatch.gamesA })
    .from(leagueMatch)
    .where(inArray(leagueMatch.roundId, roundIds));
  const locked = await db
    .select({ matchId: team.matchId, ownerId: team.ownerId })
    .from(team)
    .where(and(inArray(team.matchId, matches.map((match) => match.id)), isNotNull(team.lockedAt)));
  return new Set(
    rounds.flatMap((round) => [
      ...pairsHidden(reader.id, {
        mode: round.mode,
        bye: round.bye,
        matches: matches
          .filter((match) => match.roundId === round.id)
          .map((match) => ({
            id: match.id,
            a: match.a,
            b: match.b,
            decided: match.gamesA !== null,
            locked: locked.filter((held) => held.matchId === match.id).map((held) => held.ownerId),
          })),
      }).matches,
    ]),
  );
}

export type SeenSave = (seriesId: string, owner: string, milestoneId: string | null) => boolean;

export async function seriesSaves(ids: readonly string[]): Promise<Map<string, SeriesSaves>> {
  const marks = await db
    .select({ seriesId: milestone.seriesId, id: milestone.id, mark: milestone.mark, roundGymId: milestone.roundGymId })
    .from(milestone)
    .where(inArray(milestone.seriesId, ids))
    .orderBy(asc(milestone.position));
  const scored = new Set((await db.selectDistinct({ id: seriesSettings.seriesId }).from(seriesSettings).where(inArray(seriesSettings.seriesId, ids))).map((one) => one.id));
  const players = await db.select({ seriesId: seriesPlayer.seriesId, id: seriesPlayer.userId }).from(seriesPlayer).where(inArray(seriesPlayer.seriesId, ids));
  const taken = await db
    .select({ seriesId: save.seriesId, owner: save.userId, milestoneId: snapshot.milestoneId })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .where(and(inArray(save.seriesId, ids), takenSnapshot()));
  const rounds = await db
    .select({ id: leagueRound.id, seriesId: leagueRound.seriesId, milestoneId: leagueRound.milestoneId, mode: leagueRound.mode, bye: leagueRound.byeId })
    .from(leagueRound)
    .where(inArray(leagueRound.seriesId, ids));
  const matches = rounds.length
    ? await db
        .select({ id: leagueMatch.id, roundId: leagueMatch.roundId, a: leagueMatch.playerA, b: leagueMatch.playerB, gamesA: leagueMatch.gamesA })
        .from(leagueMatch)
        .where(inArray(leagueMatch.roundId, rounds.map((round) => round.id)))
    : [];
  const locked = matches.length
    ? await db
        .select({ matchId: team.matchId, ownerId: team.ownerId })
        .from(team)
        .where(and(inArray(team.matchId, matches.map((match) => match.id)), isNotNull(team.lockedAt)))
    : [];
  const cups = await db.select({ id: cup.id, seriesId: cup.seriesId, mode: cup.mode }).from(cup).where(inArray(cup.seriesId, ids));
  const closed = cups.filter((one) => one.mode === "closed").map((one) => one.id);
  const entrants = closed.length
    ? await db.select({ cupId: cupEntrant.cupId, player: cupEntrant.playerId }).from(cupEntrant).where(inArray(cupEntrant.cupId, closed)).orderBy(asc(cupEntrant.seed))
    : [];
  const cupMatches = closed.length
    ? await db
        .select({
          cupId: leagueMatch.cupId,
          slot: leagueMatch.slot,
          a: leagueMatch.playerA,
          b: leagueMatch.playerB,
          gamesA: leagueMatch.gamesA,
          gamesB: leagueMatch.gamesB,
          faintedA: leagueMatch.faintedA,
          faintedB: leagueMatch.faintedB,
        })
        .from(leagueMatch)
        .where(inArray(leagueMatch.cupId, closed))
    : [];
  const savedCup = (seriesId: string): SavedCup | null => {
    const held = cups.find((one) => one.seriesId === seriesId);
    if (!held) return null;
    return {
      mode: held.mode,
      seeds: entrants.filter((one) => one.cupId === held.id).map((one) => one.player),
      played: new Map(cupMatches.filter((one) => one.cupId === held.id && one.slot !== null).map(({ cupId: _cup, slot, ...match }) => [slot!, match satisfies CupMatch])),
    };
  };
  return new Map(
    ids.map((id) => [
      id,
      {
        milestones: marks.filter((at) => at.seriesId === id),
        taken: new Map(
          players
            .filter((player) => player.seriesId === id)
            .map((player) => [player.id, taken.filter((one) => one.seriesId === id && one.owner === player.id).map((one) => one.milestoneId)]),
        ),
        rounds: rounds
          .filter((round) => round.seriesId === id)
          .map((round) => ({
            milestoneId: round.milestoneId,
            mode: round.mode,
            bye: round.bye,
            matches: matches
              .filter((match) => match.roundId === round.id)
              .map((match) => ({
                id: match.id,
                a: match.a,
                b: match.b,
                decided: match.gamesA !== null,
                locked: locked.filter((held) => held.matchId === match.id).map((held) => held.ownerId),
              })),
          })),
        cup: savedCup(id),
        cupMilestoneId: cupMilestoneOf(marks.filter((at) => at.seriesId === id), scored.has(id))?.id ?? null,
      },
    ]),
  );
}

export async function savesSeenBy(reader: Viewer, seriesIds: readonly string[]): Promise<SeenSave> {
  const ids = [...new Set(seriesIds)];
  if (reader.admin || ids.length === 0) return () => true;
  const away = new Set(await seriesHiddenFrom(reader, ids));
  const rules = new Map([...(await seriesSaves(ids.filter((id) => !away.has(id))))].map(([id, saves]) => [id, savesSeen(reader.id, saves)]));
  return (seriesId, owner, milestoneId) => rules.get(seriesId)?.(owner, milestoneId) ?? false;
}

export function liveSeen(seen: SeenSave, seriesId: string, owner: string, takenAt: readonly string[]): boolean {
  const latest = takenAt.at(-1);
  return (latest === undefined || seen(seriesId, owner, latest)) && seen(seriesId, owner, null);
}

export async function leaguesSeenBy(reader: Viewer, seriesIds: readonly string[]): Promise<(seriesId: string) => boolean> {
  const ids = [...new Set(seriesIds)];
  if (reader.admin || ids.length === 0) return () => true;
  const away = new Set(await seriesHiddenFrom(reader, ids));
  const seen = new Set([...(await seriesSaves(ids.filter((id) => !away.has(id))))].flatMap(([id, saves]) => (leagueSeen(reader.id, saves) ? [id] : [])));
  return (seriesId) => seen.has(seriesId);
}

export async function viewer(request: Request) {
  return (await readerOf(request)) ?? undefined;
}

async function findWhere(param: string, reader: Viewer, shown: SQL): Promise<SeriesRow | undefined> {
  const number = Number(param);
  if (!Number.isInteger(number)) return undefined;
  const [row] = await db
    .select(seriesColumns)
    .from(series)
    .where(and(eq(series.number, number), reader.admin ? undefined : shown));
  return row;
}

export const findShown = (param: string, reader: Viewer) => findWhere(param, reader, seriesShown(reader));

export const findTakingSaves = (param: string, reader: Viewer) => findWhere(param, reader, and(seriesListed(reader), not(examOwed(reader)))!);

export const findListed = (param: string, reader: Viewer) => findWhere(param, reader, seriesListed(reader));

export async function findRules(param: string, reader: Viewer): Promise<FullSeriesRow | undefined> {
  const number = Number(param);
  if (!Number.isInteger(number)) return undefined;
  const openDraft = and(eq(series.state, "draft"), eq(series.hidden, false));
  const [row] = await db
    .select()
    .from(series)
    .where(and(eq(series.number, number), reader.admin ? undefined : or(seriesShown(reader), openDraft)));
  return row;
}

export async function seesSeries(reader: Viewer, row: Pick<SeriesRow, "id">): Promise<boolean> {
  if (reader.admin) return true;
  const [seen] = await db.select({ id: series.id }).from(series).where(and(eq(series.id, row.id), seriesShown(reader)));
  return seen !== undefined;
}

export function mayUpload(reader: Viewer, row: SeriesRow, playerId: string): boolean {
  if (row.state === "draft") return false;
  if (reader.admin) return true;
  return reader.id === playerId && row.ingestion === "manual" && row.state === "running";
}

export async function milestonesOf(seriesId: string) {
  return db
    .select({ id: milestone.id, name: milestone.name, mark: milestone.mark, roundGymId: milestone.roundGymId })
    .from(milestone)
    .where(eq(milestone.seriesId, seriesId))
    .orderBy(asc(milestone.position));
}

export async function submittedPcs(seriesId: string): Promise<Map<string, Date> | null> {
  const target = epilogueOf(await milestonesOf(seriesId));
  if (!target) return null;
  const rows = await db
    .select({ userId: save.userId, takenAt: snapshot.takenAt })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .where(and(eq(save.seriesId, seriesId), eq(snapshot.milestoneId, target.id), takenSnapshot()));
  return new Map(rows.map((row) => [row.userId, row.takenAt]));
}

export async function trainersOf(seriesId: string, reader: Viewer, live: ((userId: string) => TrainerLive) | null) {
  const players = await db
    .select({ id: user.id, name: user.name })
    .from(seriesPlayer)
    .innerJoin(user, eq(user.id, seriesPlayer.userId))
    .where(eq(seriesPlayer.seriesId, seriesId))
    .orderBy(asc(folded(user.name)));
  const saves = await db
    .select({ userId: save.userId, progress: milestone.name, progressSetBy: save.progressSetBy, progressSetAt: save.progressSetAt })
    .from(save)
    .leftJoin(milestone, eq(milestone.id, save.progressId))
    .where(eq(save.seriesId, seriesId));
  const taken = await db
    .select({
      userId: save.userId,
      milestoneId: snapshot.milestoneId,
      milestone: milestone.name,
      pokemon: snapshot.pokemon,
      fainted: snapshot.fainted,
      faintedSet: snapshot.faintedSet,
      faintedSetBy: snapshot.faintedSetBy,
      faintedSetAt: snapshot.faintedSetAt,
      livesLeft: sql<number | null>`cast(${snapshot.data} ->> '$.lives.left' as integer)`,
      livesStart: sql<number | null>`cast(${snapshot.data} ->> '$.lives.start' as integer)`,
      livesSet: snapshot.livesSet,
      livesSetBy: snapshot.livesSetBy,
      livesSetAt: snapshot.livesSetAt,
      movedBy: snapshot.movedBy,
      movedAt: snapshot.movedAt,
      playTime: sql<number | null>`cast(${snapshot.data} ->> '$.playTime' as real)`,
      rolledKey: snapshot.rolledKey,
      missing: snapshot.missing,
    })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, seriesId), takenSnapshot()))
    .orderBy(asc(milestone.position));
  const seen = await savesSeenBy(reader, [seriesId]);
  const submitted = live ? await submittedPcs(seriesId) : null;
  const teamCounts = players.length
    ? await db
        .select({ ownerId: team.ownerId, teams: count() })
        .from(team)
        .where(and(inArray(team.ownerId, players.map((p) => p.id)), await teamsSeenBy(reader)))
        .groupBy(team.ownerId)
    : [];
  const names = reader.admin
    ? await namesOf([...saves.map((s) => s.progressSetBy), ...taken.flatMap((t) => [t.faintedSetBy, t.livesSetBy, t.movedBy])])
    : new Map<string, string>();
  const byHand = (by: string | null, at: Date | null) => (by && at ? { by: names.get(by) ?? by, at: at.toISOString() } : null);
  return players.map((player) => {
    const own = saves.find((s) => s.userId === player.id);
    const snapshots = taken
      .filter((row) => row.userId === player.id && seen(seriesId, row.userId, row.milestoneId))
      .map((row) => ({
        milestone: row.milestone,
        pokemon: row.pokemon,
        fainted: row.faintedSet ?? row.fainted,
        playTime: row.playTime,
        lives: row.livesLeft === null ? null : { left: row.livesSet ?? row.livesLeft, start: row.livesStart },
        zip: row.rolledKey !== null && (!!reader.admin || reader.id === player.id),
        missing: row.missing,
        ...(reader.admin
          ? { sources: { savedFainted: row.fainted, fainted: row.faintedSet === null ? null : byHand(row.faintedSetBy, row.faintedSetAt), savedLives: row.livesLeft, lives: row.livesSet === null ? null : byHand(row.livesSetBy, row.livesSetAt), moved: byHand(row.movedBy, row.movedAt) } }
          : {}),
      }));
    const handProgress = own?.progress ?? null;
    return {
      ...player,
      progress: handProgress ?? snapshots.at(-1)?.milestone ?? null,
      teams: teamCounts.find((t) => t.ownerId === player.id)?.teams ?? 0,
      snapshots,
      live: live && liveSeen(seen, seriesId, player.id, taken.filter((row) => row.userId === player.id).map((row) => row.milestoneId)) ? live(player.id) : null,
      cupPc: submitted?.get(player.id)?.toISOString() ?? null,
      ...(reader.admin ? { sources: { progress: handProgress === null ? null : byHand(own?.progressSetBy ?? null, own?.progressSetAt ?? null) } } : {}),
    };
  });
}

async function namesOf(ids: (string | null)[]): Promise<Map<string, string>> {
  const wanted = [...new Set(ids.filter((id): id is string => id !== null))];
  if (wanted.length === 0) return new Map();
  const rows = await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, wanted));
  return new Map(rows.map((row) => [row.id, row.name]));
}

export async function plays(seriesId: string, userId: string): Promise<boolean> {
  const [row] = await db
    .select({ userId: seriesPlayer.userId })
    .from(seriesPlayer)
    .where(and(eq(seriesPlayer.seriesId, seriesId), eq(seriesPlayer.userId, userId)));
  return row !== undefined;
}

export async function gameOf(row: SeriesRow) {
  if (!row.gameId) return undefined;
  const [found] = await db.select({ name: game.name, fileKey: game.fileKey, fileName: game.fileName, fileSize: game.fileSize, releaseManifest: game.releaseManifest, baseBuild: game.baseBuild, items: game.items }).from(game).where(eq(game.id, row.gameId));
  return found;
}

async function otherRunning(row: SeriesRow): Promise<string | null> {
  const [running] = await db
    .select({ name: series.name })
    .from(series)
    .where(and(mainRunning(), ne(series.id, row.id)));
  return running?.name ?? null;
}

export async function adminView(row: FullSeriesRow, text: (typeof CHECKLIST_TEXT)["en"] = CHECKLIST_TEXT.en): Promise<AdminSeries> {
  const players = await db.select({ id: seriesPlayer.userId }).from(seriesPlayer).where(eq(seriesPlayer.seriesId, row.id));
  const milestones = listedMilestones(db, row.id);
  const chosen = await gameOf(row);
  const running = await otherRunning(row);
  const [exam] = await db.select({ questions: count() }).from(examQuestion).where(eq(examQuestion.seriesId, row.id));
  const examQuestions = exam?.questions ?? 0;
  const [taken] = await db.select({ snapshots: count() }).from(snapshot).innerJoin(save, eq(save.id, snapshot.saveId)).where(and(eq(save.seriesId, row.id), takenSnapshot()));
  return {
    id: row.id,
    number: row.number,
    name: row.name,
    gameId: row.gameId,
    scene: row.scene,
    showdown: row.showdown,
    battleLevel: row.battleLevel,
    ingestion: row.ingestion,
    siteSpends: row.siteSpends,
    rules: row.rules,
    rulesEs: row.rulesEs,
    state: row.state,
    hidden: row.hidden,
    examGate: row.examGate,
    saveGate: row.saveGate,
    examQuestions,
    playerIds: players.map((p) => p.id),
    milestones,
    snapshots: taken?.snapshots ?? 0,
    checklist:
      row.state === "draft"
        ? startChecklist({ rules: row.rules, rulesEs: row.rulesEs, gameHasFile: chosen?.fileKey != null, milestones: milestones.length, hidden: row.hidden, examGate: row.examGate, examQuestions, otherRunning: running }, text)
        : [],
    otherRunning: running,
    startedAt: row.startedAt?.toISOString() ?? null,
    finishedAt: row.finishedAt?.toISOString() ?? null,
  };
}
