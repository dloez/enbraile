import { and, eq, inArray, isNotNull, isNull, like, or } from "drizzle-orm";
import { abortUploadsUnder, deleteObject, objectsUnder } from "./files.js";
import { db, write } from "./db.js";
import { dropIfUnused, savePrefix } from "./ingest.js";
import { extrasPrefix } from "./player-keys.js";
import { tournament, leagueMatch, leagueRound, leagueTry, playerState, pokemonTag, save, series, seriesEvent, showdownBattle, snapshot, team, teamSource } from "./schema.js";
import { freed, freezeLivePc } from "./teams.js";

async function filesOf(seriesId: string) {
  const snapshots = await db
    .select({ fileKey: snapshot.fileKey, rolledKey: snapshot.rolledKey })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .where(eq(save.seriesId, seriesId));
  const battles = await db
    .select({ logKey: showdownBattle.logKey })
    .from(showdownBattle)
    .innerJoin(leagueMatch, eq(leagueMatch.id, showdownBattle.matchId))
    .leftJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .leftJoin(tournament, eq(tournament.id, leagueMatch.tournamentId))
    .where(or(eq(leagueRound.seriesId, seriesId), eq(tournament.seriesId, seriesId)));
  const fights = await db.select({ logKey: showdownBattle.logKey }).from(showdownBattle).innerJoin(seriesEvent, eq(seriesEvent.id, showdownBattle.eventId)).where(eq(seriesEvent.seriesId, seriesId));
  return { kept: snapshots.flatMap((row) => [row.fileKey, row.rolledKey]), logs: [...battles, ...fights].map((row) => row.logKey) };
}

export async function deleteHiddenSeries(seriesId: string): Promise<boolean> {
  const files = await filesOf(seriesId);
  const deleted = write((tx) => {
    const held = tx
      .select({ id: series.id })
      .from(series)
      .where(and(eq(series.id, seriesId), eq(series.hidden, true)))
      .get();
    if (!held) return false;
    const snapshots = tx
      .select({ id: snapshot.id, data: snapshot.data })
      .from(snapshot)
      .innerJoin(save, eq(save.id, snapshot.saveId))
      .where(eq(save.seriesId, seriesId))
      .all();
    const ids = snapshots.map((one) => one.id);
    const tryTeams = tx
      .select({ id: leagueTry.teamId })
      .from(leagueTry)
      .where(and(eq(leagueTry.seriesId, seriesId), isNotNull(leagueTry.teamId)))
      .all()
      .flatMap((row) => (row.id ? [row.id] : []));
    if (tryTeams.length) tx.update(team).set({ lockedAt: null, lockedBy: null }).where(inArray(team.id, tryTeams)).run();
    const resting = tx
      .selectDistinct({ id: team.id, slots: team.slots })
      .from(team)
      .innerJoin(teamSource, eq(teamSource.teamId, team.id))
      .where(and(inArray(teamSource.snapshotId, ids), isNull(team.matchId), isNull(team.tournamentId)))
      .all();
    for (const one of resting) {
      const slots = snapshots.reduce((kept, sheet) => freed(kept, sheet.id, sheet.data.pokemon), one.slots);
      tx.update(team).set({ slots, anyPokemon: true }).where(eq(team.id, one.id)).run();
    }
    for (const { userId } of tx.select({ userId: playerState.userId }).from(playerState).where(eq(playerState.seriesId, seriesId)).all()) freezeLivePc(tx, seriesId, userId);
    for (const id of ids) tx.delete(pokemonTag).where(like(pokemonTag.key, `snap:${id}:%`)).run();
    tx.delete(tournament).where(eq(tournament.seriesId, seriesId)).run();
    tx.delete(leagueRound).where(eq(leagueRound.seriesId, seriesId)).run();
    tx.delete(series).where(eq(series.id, seriesId)).run();
    return true;
  });
  if (!deleted) return false;
  for (const prefix of [savePrefix(seriesId), extrasPrefix(seriesId)]) {
    await abortUploadsUnder(prefix).catch(() => undefined);
    for (const object of await objectsUnder(prefix).catch(() => [])) await deleteObject(object.key).catch(() => undefined);
  }
  for (const key of files.logs) await deleteObject(key).catch(() => undefined);
  for (const key of files.kept) await dropIfUnused(key);
  return true;
}
