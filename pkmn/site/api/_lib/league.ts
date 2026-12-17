import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { type Context, Hono } from "hono";
import type * as z from "zod";
import {
  banInput,
  BAN_MIN_MEMBERS,
  barredBan,
  bringCount,
  canBan,
  bestTries,
  covers,
  TOURNAMENT_BROUGHT,
  TOURNAMENT_MAX,
  TOURNAMENT_MIN,
  TOURNAMENT_TEAM_SIZE,
  type TournamentRules,
  tournamentRules,
  currentRound,
  tournamentInput,
  tournamentShape,
  tournamentSlots,
  type LeagueTournament,
  type MatchTournament,
  type TournamentDraw,
  type TournamentMember,
  type TournamentTeams,
  FAINTED_PER_GAME,
  fellProblem,
  type FinaleRun,
  type GameInput,
  gameInput,
  type HatchedEggs,
  type LeaguePage,
  type LeagueTry,
  type MatchMember,
  type MatchPage,
  type LeagueMode,
  type MatchTeam,
  type RoundTeamState,
  type GameDraft,
  type GameSummary,
  type GameSide,
  type LeagueGame,
  LEAGUE_COMBATS,
  MATCH_GAMES,
  nextGame,
  openInput,
  pairsHidden,
  pairsInput,
  PARTY_SIZE,
  pickInput,
  standings,
  storyMilestones,
  tryChange,
  type TryInput,
  tryInput,
  wins,
  type LeagueClock,
  type Scoring,
  winPoints,
} from "../../shared/league.js";
import type { TeamPool } from "../../shared/pool.js";
import type { SheetPokemon } from "../../shared/snapshot.js";
import { abilityLook, describeMember, itemName, moveLook, speciesTypes } from "../../shared/species.js";
import { backedBy, isFree, nextTeamName, type TeamMember, type TeamSlots } from "../../shared/team.js";
import { requireAdmin } from "./admin.js";
import { body } from "./body.js";
import { cancelTournament, type TournamentRefusal, tournamentSheets, tournamentState, openTournament, startTournament } from "./tournament.js";
import { readClock } from "./clock.js";
import { db, type Tx, write } from "./db.js";
import { seriesPool } from "./series-pool.js";
import { says } from "./i18n.js";
import { banIn, fixGame, matchTeamsOf, members, type Move, pickSix, readyGame, type ReadyGame, readyRoom, recordGame, type Refusal, type SideRow, sidesOf, started, teamsOn } from "./match.js";
import { arrivals, drawMissing, openRound, redrawRound, type RoundMove, type RoundRefusal, setPairs } from "./rounds.js";
import { tournament, game, leagueGame, leagueMatch, leagueRound, leagueTry, milestone, save, seriesPlayer, snapshot, team, teamSource, user } from "./schema.js";
import { liveOf } from "./live.js";
import type { SeriesSettings } from "../../shared/series-settings.js";
import { heldOf } from "./settings.js";
import { findShown, freeTeam, type SeriesRow, teamsSeenBy, type Viewer, viewer } from "./series-data.js";
import { tournamentKindOf, tournamentShowdown } from "../../shared/showdown.js";
import { matchFormatOf } from "./showdown-formats.js";
import { startTournamentGames, startWhenReady } from "./showdown-ready.js";
import { tournamentMilestone } from "./milestones.js";
import { hatchedIn, pokemonFields } from "./snapshot-parts.js";
import { carriedPokemon } from "./team-changes.js";
import { insertTeam, lockTryTeam } from "./teams.js";

const gameNumbers = Array.from({ length: MATCH_GAMES }, (_, at) => at + 1).join(", ");

const t = says({
  en: {
    signIn: "Sign in first",
    noSeries: "No such series",
    noMatch: "No such match",
    badGame: `A winner of the two, each side's fainted from 0 to ${FAINTED_PER_GAME} and a replay link or none`,
    winner: "The winner must be one of the match's two players",
    closed: "The match is decided; fix one of its games instead",
    noGame: "No such game",
    past: "That would leave a game after the match is won",
    order: `The games must run ${gameNumbers} with none missing`,
    score: "That would not fit the score the match keeps from the Trainer League app",
    badTry: `Combats won from 0 to ${LEAGUE_COMBATS}, and where each Pokémon fell`,
    notPlayer: "Only the league's players log their Pokémon League tries, and an admin for any of them",
    noTeam: "No such team of the try's player",
    partySize: `A Pokémon League team brings 1 to ${PARTY_SIZE} Pokémon`,
    notFree: "A pasted team holds only Any Pokémon members",
    fell: "A Pokémon can only fall in a combat the try reached",
    noTry: "No such try",
    notYours: "Only the try's player or an admin changes it",
    teamByAdmin: "Only an admin changes the team a try was played with",
    tryTeam: "Pokémon League try",
    triesFromGame: "This series takes El Arma Definitiva's fights from the game: there are no tries to log",
    badMode: "Open or closed",
    badPairs: "Pairs of two players and the one who rests, or none",
    noRound: "No such league round",
    allOpen: "Every league round is already open",
    noDraw: "No other draw is left where nobody meets someone they have met",
    notNewest: "Only the newest league round's pairs can change",
    started: "A match of the league round has a game; its pairs stay",
    player: "Every player must be one of the league's",
    same: "A player cannot meet themselves",
    twice: "Each player goes in once",
    missing: "Every player of the league needs a pair or the rest",
    bye: "One player rests when the league has an odd number, and none otherwise",
    met: "Two of them have already met",
    later: "A later tournament match already has a game; fix that one first",
    tournamentStarted: "The tournament has already started",
    tournamentOpen: "The tournament is already open",
    noTournament: "The tournament has not been opened yet",
    roundsOpen: "Every league match needs its result before the tournament opens",
    noSheet: "Every entrant needs a Tournament snapshot before the tournament opens",
    tournamentUnsubmitted: (names: string) => `The tournament waits for every entrant's PC, and these have not submitted theirs from the game: ${names}. To leave someone out, cancel team building and open it again without them`,
    tournamentStrong: (most: number, from: number, upTo: number, names: string) =>
      `Over the limit of ${most} Pokémon of ${from} to ${upTo} base stat total: ${names}. They must change their team before the tournament starts; an admin unlocks one already locked`,
    tournamentBanned: (upTo: number, names: string) =>
      `No Pokémon above ${upTo} base stat total plays in the tournament: ${names}. They must change their team before the tournament starts; an admin unlocks one already locked`,
    building: "The tournament has not started yet",
    unbannable: `A team of fewer than ${BAN_MIN_MEMBERS} Pokémon cannot be banned`,
    tournamentSize: `The tournament needs an even number of players, from ${TOURNAMENT_MIN} to ${TOURNAMENT_MAX}`,
    badTournament: "The players who enter the tournament and its mode, open or closed",
    badBan: `The player who bans and one of the other's ${TOURNAMENT_TEAM_SIZE}`,
    badPick: (n: number) => `The player who picks and ${n} of their team`,
    notSide: "Only a player bans and picks, and only for themselves",
    noDraft: "This game's Pokémon are picked at Showdown's team preview",
    notReached: (a: string, b: string, milestone: string) => `This match opens once ${a} or ${b} reaches ${milestone}`,
    noBans: "This tournament's games have no bans",
    notOpen: "That game is not open for bans and picks",
    banned: "Your ban for this game is in",
    barred: "You won the last game, so you cannot ban the Pokémon you banned in it again",
    slot: "That is not one of the other player's Pokémon",
    bansFirst: "Both bans go in before the picks",
    picked: (n: number) => `Your ${n} for this game are in`,
    pick: (n: number, bans: boolean) => (bans ? `Pick ${n} of your Pokémon, none of them banned` : `Pick ${n} of your Pokémon`),
  },
  es: {
    signIn: "Inicia sesión primero",
    noSeries: "Esa serie no existe",
    noMatch: "Ese combate no existe",
    badGame: `Un ganador de los dos, los debilitados de cada lado de 0 a ${FAINTED_PER_GAME} y un enlace a la repetición o ninguno`,
    winner: "El ganador tiene que ser uno de los dos jugadores del combate",
    closed: "El combate está decidido; corrige una de sus partidas",
    noGame: "Esa partida no existe",
    past: "Quedaría una partida después de ganado el combate",
    order: `Las partidas tienen que ir ${gameNumbers} sin huecos`,
    score: "No encajaría con el resultado que el combate conserva de la app de la Liga",
    badTry: `Combates ganados de 0 a ${LEAGUE_COMBATS}, y dónde cayó cada Pokémon`,
    notPlayer: "Solo los jugadores de la liga anotan sus intentos de la Liga Pokémon, y un administrador los de cualquiera de ellos",
    noTeam: "El jugador del intento no tiene ese equipo",
    partySize: `Un equipo de la Liga Pokémon lleva de 1 a ${PARTY_SIZE} Pokémon`,
    notFree: "Un equipo pegado solo lleva miembros de Cualquier Pokémon",
    fell: "Un Pokémon solo puede caer en un combate al que llegó el intento",
    noTry: "Ese intento no existe",
    notYours: "Solo el jugador del intento o un administrador puede cambiarlo",
    teamByAdmin: "Solo un administrador cambia el equipo con el que se jugó un intento",
    tryTeam: "Intento de la Liga Pokémon",
    triesFromGame: "Esta serie toma del juego los combates de El Arma Definitiva: no hay intentos que anotar",
    badMode: "Abierta o cerrada",
    badPairs: "Parejas de dos jugadores y el que descansa, o ninguno",
    noRound: "Esa ronda de liga no existe",
    allOpen: "Todas las rondas de liga están ya abiertas",
    noDraw: "No queda otro sorteo en el que nadie repita rival",
    notNewest: "Solo cambian las parejas de la ronda de liga más reciente",
    started: "Un combate de la ronda de liga tiene una partida; sus parejas se quedan",
    player: "Cada jugador tiene que ser de la liga",
    same: "Un jugador no puede enfrentarse a sí mismo",
    twice: "Cada jugador va una sola vez",
    missing: "Cada jugador de la liga necesita pareja o descanso",
    bye: "Descansa un jugador cuando la liga es impar, y ninguno si no",
    met: "Dos de ellos ya se han enfrentado",
    later: "Un combate posterior del torneo ya tiene una partida; corrige ese antes",
    tournamentStarted: "El torneo ya ha empezado",
    tournamentOpen: "El torneo ya está abierto",
    noTournament: "El torneo aún no se ha abierto",
    roundsOpen: "Todos los combates de la liga necesitan su resultado antes de abrir el torneo",
    noSheet: "Cada participante necesita una instantánea de Torneo antes de abrir el torneo",
    tournamentUnsubmitted: (names: string) => `El torneo espera el PC de todos los participantes y estos no lo han enviado desde el juego: ${names}. Para dejar fuera a alguien, cancela la creación de equipos y ábrela de nuevo sin esa persona`,
    tournamentStrong: (most: number, from: number, upTo: number, names: string) =>
      `Pasan del límite de ${most} Pokémon con un total de estadísticas base de ${from} a ${upTo}: ${names}. Tienen que cambiar su equipo antes de que empiece el torneo; si ya está bloqueado, lo desbloquea un administrador`,
    tournamentBanned: (upTo: number, names: string) =>
      `Ningún Pokémon con más de ${upTo} de estadísticas base juega en el torneo: ${names}. Tienen que cambiar su equipo antes de que empiece el torneo; si ya está bloqueado, lo desbloquea un administrador`,
    building: "El torneo aún no ha empezado",
    unbannable: `No se puede vetar a un equipo de menos de ${BAN_MIN_MEMBERS} Pokémon`,
    tournamentSize: `El torneo necesita un número par de jugadores, de ${TOURNAMENT_MIN} a ${TOURNAMENT_MAX}`,
    badTournament: "Los jugadores que entran en el torneo y su modo, abierto o cerrado",
    badBan: `El jugador que veta y uno de los ${TOURNAMENT_TEAM_SIZE} del otro`,
    badPick: (n: number) => `El jugador que elige y ${n} de su equipo`,
    notSide: "Solo un jugador veta y elige, y solo por sí mismo",
    noDraft: "Los Pokémon de esta partida se eligen en la vista previa de Showdown",
    notReached: (a: string, b: string, milestone: string) => `Este combate se abre cuando ${a} o ${b} llegue a ${milestone}`,
    noBans: "Las partidas de este torneo no tienen vetos",
    notOpen: "Esa partida no está abierta para vetos y elecciones",
    banned: "Tu veto para esta partida ya está",
    barred: "Ganaste la partida anterior, así que no puedes volver a vetar el Pokémon que vetaste en ella",
    slot: "Ese no es uno de los Pokémon del otro jugador",
    bansFirst: "Primero van los dos vetos y luego las elecciones",
    picked: (n: number) => `Tus ${n} para esta partida ya están`,
    pick: (n: number, bans: boolean) => (bans ? `Elige ${n} de tus Pokémon, ninguno vetado` : `Elige ${n} de tus Pokémon`),
  },
});

export const league = new Hono();

async function scoringOf(row: SeriesRow, players: string[]): Promise<Omit<Scoring, "tournament"> | null> {
  const held = await heldOf(row.id);
  if (!held) return null;
  const live = row.ingestion === "automatic" ? await liveOf(row.id) : null;
  const runs = new Map<string, number>();
  const deaths = new Map<string, number>();
  const finale = new Map<string, FinaleRun>();
  for (const player of live ? players : []) {
    const own = live!(player);
    if (own.run) runs.set(player, own.run.total);
    const reached = own.run?.league;
    if (reached) finale.set(player, { won: reached.firstBlock + reached.secondBlock, fell: reached.fell });
    deaths.set(player, own.deaths);
  }
  return { weights: held.settings, run: runs, deaths, finale };
}

const setter = alias(user, "setter");

async function hatchedOf(seriesId: string, players: string[]): Promise<HatchedEggs[]> {
  if (players.length === 0) return [];
  const ranked = db
    .select({
      player: save.userId,
      id: snapshot.id,
      at: snapshot.takenAt,
      rank: sql<number>`row_number() over (partition by ${save.userId} order by ${milestone.position} desc)`.as("rank"),
    })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, seriesId), inArray(save.userId, players)))
    .as("ranked");
  const saved = await db
    .select({ player: ranked.player, count: sql<number>`${hatchedIn("pokemon")} + ${hatchedIn("fainted")}`.mapWith(Number), at: ranked.at })
    .from(ranked)
    .innerJoin(snapshot, eq(snapshot.id, ranked.id))
    .where(eq(ranked.rank, 1));
  const set = await db
    .select({ player: save.userId, count: save.hatchedSet, by: setter.name, at: save.hatchedSetAt, imported: save.hatchedImported })
    .from(save)
    .leftJoin(setter, eq(setter.id, save.hatchedSetBy))
    .where(and(eq(save.seriesId, seriesId), inArray(save.userId, players)));
  return players.map((player) => {
    const latest = saved.find((row) => row.player === player);
    const fromSave = latest?.count ?? null;
    const hand = set.find((row) => row.player === player && row.count !== null && row.at !== null && !(row.imported && latest && latest.at > row.at));
    return {
      player,
      count: hand?.count ?? fromSave ?? 0,
      saved: fromSave,
      set: hand ? { by: hand.imported ? null : hand.by, at: hand.at!.toISOString() } : null,
    };
  });
}

async function tournamentOf(seriesId: string, settings: SeriesSettings | null): Promise<LeagueTournament | null> {
  const [held] = await db.select().from(tournament).where(eq(tournament.seriesId, seriesId));
  if (!held) return null;
  const { seeds, rows, draw } = await tournamentState(db, held.id);
  const games = rows.length
    ? await db.select({ matchId: leagueGame.matchId, winner: leagueGame.winnerId }).from(leagueGame).where(inArray(leagueGame.matchId, rows.map((r) => r.id)))
    : [];
  const won = (match: string | undefined, player: string | null) => games.filter((g) => g.matchId === match && g.winner === player).length;
  const teams = await db.select({ ownerId: team.ownerId, size: team.size, lockedAt: team.lockedAt }).from(team).where(eq(team.tournamentId, held.id));
  const locked = teams.filter((one) => one.lockedAt !== null).map((one) => one.ownerId);
  const rules = tournamentRules(held.mode, settings);
  const at = tournamentMilestone(db, seriesId);
  const sheets = at?.scored ? tournamentSheets(db, seriesId, at) : null;
  return {
    mode: held.mode,
    team: teams.length ? Math.max(...teams.map((one) => one.size)) : rules.team,
    brought: rules.brought,
    state: held.state,
    locked: seeds.filter((player) => locked.includes(player)),
    submitted: sheets && seeds.filter((player) => sheets.has(player)),
    seeds,
    slots: draw.slots.map((slot) => {
      const row = rows.find((r) => r.slot === slot.key && r.playerA === slot.a && r.playerB === slot.b);
      return {
        key: slot.key,
        kind: slot.kind,
        left: slot.left,
        match: row?.id ?? null,
        a: slot.a,
        b: slot.b,
        gamesA: row?.gamesA ?? null,
        gamesB: row?.gamesB ?? null,
        faintedA: row?.faintedA ?? null,
        faintedB: row?.faintedB ?? null,
        wonA: won(row?.id, slot.a),
        wonB: won(row?.id, slot.b),
      };
    }),
    group: draw.group,
    champion: draw.champion,
    at: (held.startedAt ?? held.openedAt).toISOString(),
  };
}

async function finishedOf(seriesId: string, players: string[]): Promise<string[]> {
  const milestones = await db.select({ id: milestone.id, mark: milestone.mark }).from(milestone).where(eq(milestone.seriesId, seriesId)).orderBy(asc(milestone.position));
  const story = storyMilestones(milestones);
  if (story.length === 0 || players.length === 0) return [];
  const done = await db
    .selectDistinct({ player: save.userId })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .where(and(eq(save.seriesId, seriesId), inArray(save.userId, players), inArray(snapshot.milestoneId, story)));
  return players.filter((player) => done.some((row) => row.player === player));
}

export async function leagueOf(row: SeriesRow, reader: Viewer): Promise<LeaguePage> {
  const roundMilestones = await db
    .select({ id: milestone.id, name: milestone.name })
    .from(milestone)
    .where(and(eq(milestone.seriesId, row.id), eq(milestone.mark, "round")))
    .orderBy(asc(milestone.position));
  const rounds = await db.select().from(leagueRound).where(eq(leagueRound.seriesId, row.id));
  const matches = rounds.length
    ? await db.select().from(leagueMatch).where(inArray(leagueMatch.roundId, rounds.map((r) => r.id))).orderBy(asc(leagueMatch.position))
    : [];
  const withGames = matches.length
    ? new Set(
        (await db.selectDistinct({ matchId: leagueGame.matchId }).from(leagueGame).where(inArray(leagueGame.matchId, matches.map((m) => m.id)))).map((g) => g.matchId),
      )
    : new Set<string>();
  const roundTeams = matches.length ? await db.select({ matchId: team.matchId, ownerId: team.ownerId, lockedAt: team.lockedAt }).from(team).where(inArray(team.matchId, matches.map((m) => m.id))) : [];
  const teamState = (matchId: string, player: string): RoundTeamState => {
    const one = roundTeams.find((held) => held.matchId === matchId && held.ownerId === player);
    return one ? (one.lockedAt ? "locked" : "building") : "save";
  };
  const enrolled = await db
    .select({ id: user.id, name: user.name })
    .from(seriesPlayer)
    .innerJoin(user, eq(user.id, seriesPlayer.userId))
    .where(eq(seriesPlayer.seriesId, row.id));
  const paired = new Set([...matches.flatMap((m) => [m.playerA, m.playerB]), ...rounds.flatMap((r) => (r.byeId ? [r.byeId] : []))]);
  const missing = [...paired].filter((id) => !enrolled.some((p) => p.id === id));
  const outside = missing.length ? await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, missing)) : [];
  const players = [...enrolled, ...outside];
  players.sort((x, y) => x.name.localeCompare(y.name));
  const known = new Set(players.map((p) => p.id));
  const scoring = await scoringOf(row, players.map((p) => p.id));
  const arrived = scoring ? arrivals(db, row.id) : [];
  const reached = (milestoneId: string, player: string) => arrived.some((one) => one.milestoneId === milestoneId && one.player === player);
  const logged = scoring ? [] : await db.select().from(leagueTry).where(eq(leagueTry.seriesId, row.id)).orderBy(asc(leagueTry.loggedAt), asc(leagueTry.id));
  const linked = logged.flatMap((one) => (one.teamId ? [one.teamId] : []));
  const seen = new Set(linked.length ? (await db.select({ id: team.id }).from(team).where(and(inArray(team.id, linked), await teamsSeenBy(reader)))).map((r) => r.id) : []);
  const counted = new Map<string, number>();
  const tries = logged
    .filter((one) => known.has(one.playerId))
    .map((one) => {
      const number = (counted.get(one.playerId) ?? 0) + 1;
      counted.set(one.playerId, number);
      const members = one.members.map((member) => ({ ...member, ...describeMember(member.species, member.species) }));
      return { id: one.id, player: one.playerId, number, combatsWon: one.combatsWon, members, team: one.teamId !== null && seen.has(one.teamId) ? one.teamId : null, at: one.loggedAt.toISOString() };
    });
  const best = bestTries(tries);
  const listed: LeagueTry[] = tries.map((one) => ({ ...one, best: best.get(one.player)?.id === one.id }));
  const placed = roundMilestones.map((m, index) => ({ number: index + 1, milestone: m, round: rounds.find((r) => r.milestoneId === m.id) }));
  const ordered = placed.filter((r) => r.round !== undefined);
  const next = placed.find((r) => r.round === undefined);
  const [onGame] = row.gameId ? await db.select({ name: game.name }).from(game).where(eq(game.id, row.gameId)) : [];
  const combats = new Map([...best].map(([player, one]) => [player, one.combatsWon]));
  const [tournamentHeld] = scoring ? await db.select({ id: tournament.id }).from(tournament).where(eq(tournament.seriesId, row.id)) : [];
  const draw = tournamentHeld ? tournamentState(db, tournamentHeld.id).draw : null;
  const table = (results: typeof matches, over: TournamentDraw | null) =>
    standings(
      players.map((p) => p.id),
      results.map((m) => ({ a: m.playerA, b: m.playerB, gamesA: m.gamesA, gamesB: m.gamesB, faintedA: m.faintedA, faintedB: m.faintedB })),
      combats,
      row.id,
      scoring && { ...scoring, tournament: over },
    );
  return {
    number: row.number,
    name: row.name,
    game: onGame?.name ?? null,
    roundMilestones: roundMilestones.map((m) => m.name),
    players,
    rounds: ordered.map(({ number, milestone: m, round }) => {
      const own = matches.filter((match) => match.roundId === round!.id);
      const hidden = reader.admin
        ? null
        : pairsHidden(reader.id, {
            mode: round!.mode,
            bye: round!.byeId,
            matches: own.map((match) => ({
              id: match.id,
              a: match.playerA,
              b: match.playerB,
              decided: match.gamesA !== null,
              locked: roundTeams.filter((held) => held.matchId === match.id && held.lockedAt !== null).map((held) => held.ownerId),
            })),
          });
      const unseen = own.filter((match) => hidden?.matches.has(match.id));
      const mine = own.find((match) => match.playerA === reader.id || match.playerB === reader.id);
      const heldBack = hidden?.yours && mine ? (teamState(mine.id, reader.id) === "save" ? "upload" : "lock") : null;
      return {
        number,
        milestone: m.name,
        mode: round!.mode,
        bye: hidden?.bye ? null : round!.byeId,
        started: own.some((match) => match.gamesA !== null || withGames.has(match.id)),
        settled: !scoring || arrived.some((one) => one.milestoneId === m.id) || own.some((match) => match.gamesA !== null || withGames.has(match.id)),
        matches: own
          .filter((match) => !hidden?.matches.has(match.id))
          .map((match) => ({
            id: match.id,
            a: match.playerA,
            b: match.playerB,
            gamesA: match.gamesA,
            gamesB: match.gamesB,
            faintedA: match.faintedA,
            faintedB: match.faintedB,
            teamA: teamState(match.id, match.playerA),
            teamB: teamState(match.id, match.playerB),
            open: !scoring || !!reader.admin || match.gamesA !== null || withGames.has(match.id) || reached(m.id, match.playerA) || reached(m.id, match.playerB),
          })),
        hidden: hidden && unseen.length > 0 ? { pairs: unseen.length, toPlay: unseen.filter((match) => match.gamesA === null).length, yours: heldBack } : null,
      };
    }),
    next: next ? { number: next.number, milestone: next.milestone.name } : null,
    current: currentRound(ordered.map(({ number, round }) => ({ number, toPlay: matches.filter((match) => match.roundId === round!.id && match.gamesA === null).length })), !scoring),
    standings: table(matches, draw),
    after: ordered.map((_, index) => table(matches.filter((m) => ordered.slice(0, index + 1).some(({ round }) => round!.id === m.roundId)), null)),
    tries: listed,
    hatched: scoring ? [] : await hatchedOf(row.id, players.map((p) => p.id)),
    tournament: await tournamentOf(row.id, (await heldOf(row.id))?.settings ?? null),
    finished: reader.admin ? await finishedOf(row.id, players.map((p) => p.id)) : null,
    scored: scoring !== null,
    admin: !!reader.admin,
  };
}

league.get("/:number/league", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  return c.json(await leagueOf(row, reader));
});

function tournamentPlace(page: LeaguePage, matchId: string): MatchTournament | null {
  const held = page.tournament;
  const at = held?.slots.find((slot) => slot.match === matchId);
  if (!held || !at) return null;
  const next = tournamentSlots(held.seeds.length).find((slot) => [slot.a, slot.b].some((feed) => "winner" in feed && feed.winner === at.key));
  const drawn = next && held.slots.find((slot) => slot.key === next.key);
  const winner = at.gamesA !== null && at.gamesB !== null ? (at.gamesA > at.gamesB ? at.a : at.b) : null;
  const other = drawn && winner ? (drawn.a === winner ? drawn.b : drawn.b === winner ? drawn.a : null) : null;
  const opponent = other ? (page.players.find((p) => p.id === other)?.name ?? null) : null;
  return { kind: at.kind, left: at.left, group: tournamentShape(held.seeds.length).half, onward: next ? { left: next.left ?? 0, opponent } : null, building: held.state === "building" };
}

type Sheets = ReadonlyMap<string, readonly Pick<SheetPokemon, "species" | "nickname" | "ability">[]>;

const sheetPokemon = pokemonFields("species", "nickname", "ability");

function matchMember(member: TeamMember | null, sheets: Sheets): MatchMember | null {
  if (!member) return null;
  let nickname: string | null = member.nickname ?? null;
  if (!isFree(member)) {
    const mon = sheets.get(member.source)?.[member.index];
    if (!mon || mon.species !== member.species) return null;
    nickname ??= mon.nickname;
  }
  const look = describeMember(member.species, member.species);
  const item = member.item ? itemName(member.item) : null;
  return {
    nickname: nickname && nickname.toLowerCase() !== look.name.toLowerCase() ? nickname : null,
    species: look.name,
    item: member.item && item ? { id: member.item, name: item } : null,
    types: speciesTypes(member.species),
    sprite: look.sprite,
  };
}

async function tournamentIdOf(matchId: string): Promise<string | null> {
  const [row] = await db.select({ tournamentId: leagueMatch.tournamentId }).from(leagueMatch).where(eq(leagueMatch.id, matchId));
  return row?.tournamentId ?? null;
}

async function matchTeams(
  row: SeriesRow,
  matchId: string,
  players: { a: string; b: string },
  round: { milestone: string; unplayed: boolean } | null,
  mode: LeagueMode,
  reader: Viewer,
): Promise<{ a: MatchTeam; b: MatchTeam }> {
  const inTournament = round === null;
  const seen = await teamsSeenBy(reader);
  const held = await db
    .select({ id: team.id, name: team.name, ownerId: team.ownerId, slots: team.slots, lockedAt: team.lockedAt, seen: seen ? sql<boolean>`(${seen})`.mapWith(Boolean) : sql<boolean>`1`.mapWith(Boolean) })
    .from(team)
    .where(teamsOn({ id: matchId, tournamentId: inTournament ? await tournamentIdOf(matchId) : null, playerA: players.a, playerB: players.b }));
  const shownIds = held.filter((one) => one.seen).map((one) => one.id);
  const sheetRows = shownIds.length
    ? await db
        .select({ id: snapshot.id, pokemon: sheetPokemon })
        .from(teamSource)
        .innerJoin(snapshot, eq(snapshot.id, teamSource.snapshotId))
        .where(inArray(teamSource.teamId, shownIds))
    : [];
  const sheets = new Map(sheetRows.map((one) => [one.id, one.pokemon]));
  const tournamentAt = inTournament ? tournamentMilestone(db, row.id) : null;
  const sheet = inTournament ? (tournamentAt?.scored ? undefined : tournamentAt?.name) : round.unplayed ? round.milestone : undefined;
  const side = (player: string): MatchTeam => {
    const one = held.find((h) => h.ownerId === player);
    if (!one) return sheet ? { state: "waiting", milestone: sheet } : { state: "none" };
    if (!one.seen) return { state: "hidden", locked: one.lockedAt !== null, reveal: mode === "closed" ? "result" : inTournament ? "all" : "both" };
    return { state: "shown", id: one.id, name: one.name, locked: one.lockedAt !== null, members: one.slots.map((member) => matchMember(member, sheets)) };
  };
  return { a: side(players.a), b: side(players.b) };
}

export async function matchOf(row: SeriesRow, matchId: string, reader: Viewer): Promise<MatchPage | null> {
  const page = await leagueOf(row, reader);
  const round = page.rounds.find((r) => r.matches.some((m) => m.id === matchId));
  const slot = page.tournament?.slots.find((s) => s.match === matchId);
  const match = round?.matches.find((m) => m.id === matchId && m.open) ?? (slot?.a && slot.b ? { ...slot, id: matchId, a: slot.a, b: slot.b } : undefined);
  const mode = round?.mode ?? page.tournament?.mode;
  if (!match || !mode) return null;
  const games = await db.select().from(leagueGame).where(eq(leagueGame.matchId, matchId)).orderBy(asc(leagueGame.number));
  const played = games.map((g) => ({ number: g.number, winner: g.winnerId, faintedA: g.faintedA, faintedB: g.faintedB, replay: g.replay }));
  const won = wins(match, played);
  const seeds = round ? [] : (page.tournament?.seeds ?? []);
  const side = (id: string) => {
    const standing = page.standings.find((s) => s.player === id);
    const seed = seeds.indexOf(id);
    return { id, name: page.players.find((p) => p.id === id)?.name ?? "?", place: standing?.place ?? null, points: standing?.points ?? 0, seed: seed < 0 ? null : seed + 1 };
  };
  const whole = covers(match, played);
  const teams = await matchTeams(row, matchId, match, round ? { milestone: round.milestone, unplayed: match.gamesA === null } : null, mode, reader);
  const settings = (await heldOf(row.id))?.settings ?? null;
  const rules = tournamentRules(mode, settings);
  const drafted = !round && rules.draft && page.tournament?.state !== "building";
  const sides = drafted ? await sidesOf(db, matchId) : [];
  const held = drafted ? await matchTeamsOf(db, { id: matchId, tournamentId: await tournamentIdOf(matchId), playerA: match.a, playerB: match.b }) : [];
  const owes = owesBan(match, rules, held);
  const plain = round !== undefined || rules.draft;
  const format = matchFormatOf(row.number, plain ? row.showdown : tournamentShowdown(row.showdown, rules.brought), !settings ? "closed" : round ? mode : tournamentKindOf(mode));
  return {
    id: match.id,
    number: page.number,
    name: page.name,
    round: round ? { number: round.number, milestone: round.milestone } : null,
    tournament: round ? null : tournamentPlace(page, matchId),
    a: side(match.a),
    b: side(match.b),
    teams,
    gamesA: match.gamesA,
    gamesB: match.gamesB,
    faintedA: match.faintedA,
    faintedB: match.faintedB,
    games: played,
    unrecorded: whole ? { a: 0, b: 0 } : { a: (match.gamesA ?? 0) - won.gamesA, b: (match.gamesB ?? 0) - won.gamesB },
    next: nextGame(match, played),
    draft: drafted ? draftOf(match, played, mode, rules, teams, sides, held, owes, reader) : null,
    summaries: drafted ? summariesOf(match, played, teams, sides, owes, reader) : [],
    showdown: showdownLinks(
      matchId,
      await readyGame(db, { id: matchId, tournamentId: round ? null : await tournamentIdOf(matchId), playerA: match.a, playerB: match.b, gamesA: match.gamesA, gamesB: match.gamesB }),
      match,
      reader,
    ),
    format: round || !rules.draft ? format : { ...format, brought: format.brought !== null && format.brought < rules.brought ? format.brought : null },
    winPoints: winPoints(settings),
    synced: row.ingestion === "automatic",
    admin: !!reader.admin,
  };
}

function showdownLinks(matchId: string, ready: ReadyGame | null, players: { a: string; b: string }, reader: Viewer): MatchPage["showdown"] {
  const client = process.env.SHOWDOWN_CLIENT_URL?.replace(/\/+$/, "");
  if (!ready) return null;
  const playing = reader.id === players.a || reader.id === players.b;
  return {
    game: ready.number,
    play: client && playing ? `${client}/` : null,
    watch: client && !playing ? `${client}/${readyRoom(matchId, ready)}` : null,
  };
}

type TeamsHeld = Awaited<ReturnType<typeof matchTeamsOf>>;

function sizeOf(held: TeamsHeld, player: string): number {
  return members(held.find((one) => one.ownerId === player)?.slots ?? []);
}

function owesBan(match: { a: string; b: string }, rules: TournamentRules, held: TeamsHeld): (player: string) => boolean {
  return (player) => rules.bans && canBan(sizeOf(held, player === match.a ? match.b : match.a));
}

function draftOf(
  match: { a: string; b: string; gamesA: number | null; gamesB: number | null },
  games: LeagueGame[],
  mode: LeagueMode,
  rules: TournamentRules,
  teams: { a: MatchTeam; b: MatchTeam },
  sides: SideRow[],
  held: TeamsHeld,
  owes: (player: string) => boolean,
  reader: Viewer,
): GameDraft | null {
  const next = nextGame(match, games);
  const number = next ?? games.at(-1)?.number ?? null;
  if (number === null) return null;
  const at = (player: string, n: number) => sides.find((side) => side.playerId === player && side.number === n);
  const bothBanned = [match.a, match.b].every((player) => !owes(player) || at(player, number)?.ban != null);
  const bothPicked = [match.a, match.b].every((player) => at(player, number)?.picks != null);
  const side = (player: string, shown: boolean): GameSide => {
    const mine = at(player, number);
    const own = reader.id === player;
    const other = player === match.a ? match.b : match.a;
    return {
      bans: owes(player),
      brings: bringCount(rules.brought, sizeOf(held, player), owes(other) && at(other, number)?.ban != null),
      banned: mine?.ban != null,
      ban: own || bothBanned ? (mine?.ban ?? null) : null,
      barred: own && rules.bans ? barredBan(player, number, games, (n) => at(player, n)?.ban ?? null) : null,
      picked: mine?.picks != null,
      picks: own || (bothPicked && shown) ? (mine?.picks ?? null) : null,
    };
  };
  return {
    number,
    bans: rules.bans,
    brought: rules.brought,
    open: next !== null && started({ playerA: match.a, playerB: match.b }, mode, held),
    a: side(match.a, teams.a.state === "shown"),
    b: side(match.b, teams.b.state === "shown"),
  };
}

function summariesOf(
  match: { a: string; b: string },
  games: LeagueGame[],
  teams: { a: MatchTeam; b: MatchTeam },
  sides: SideRow[],
  owes: (player: string) => boolean,
  reader: Viewer,
): GameSummary[] {
  return games.map(({ number }) => {
    const at = (player: string) => sides.find((side) => side.playerId === player && side.number === number);
    const [a, b] = [at(match.a), at(match.b)];
    const bothBanned = (!owes(match.a) || a?.ban != null) && (!owes(match.b) || b?.ban != null);
    const bothPicked = a?.picks != null && b?.picks != null;
    const side = (player: string, own: SideRow | undefined, team: MatchTeam, facing: MatchTeam) => ({
      ban: facing.state === "shown" && (reader.id === player || bothBanned) ? (own?.ban ?? null) : null,
      picks: team.state === "shown" && (reader.id === player || bothPicked) ? (own?.picks ?? null) : null,
    });
    return { number, a: side(match.a, a, teams.a, teams.b), b: side(match.b, b, teams.b, teams.a) };
  });
}

league.get("/:number/league/clock", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  return c.json({ clock: readClock(db) } satisfies LeagueClock);
});

league.get("/:number/league/matches/:id", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const page = await matchOf(row, c.req.param("id"), reader);
  if (page) return c.json(page);
  const league = await leagueOf(row, reader);
  const round = league.rounds.find((r) => r.matches.some((m) => m.id === c.req.param("id")));
  const closed = round?.matches.find((m) => m.id === c.req.param("id"));
  if (!round || !closed) return c.json({ error: t(c).noMatch }, 404);
  const nameOf = (id: string) => league.players.find((p) => p.id === id)?.name ?? "?";
  return c.json({ error: t(c).notReached(nameOf(closed.a), nameOf(closed.b), round.milestone) }, 409);
});

const refusalStatus: Record<Refusal, 400 | 403 | 404 | 409> = {
  noMatch: 404,
  winner: 400,
  order: 409,
  closed: 409,
  noGame: 404,
  past: 409,
  score: 409,
  later: 409,
  notSide: 403,
  noDraft: 409,
  noBans: 409,
  notOpen: 409,
  building: 409,
  unbannable: 409,
  banned: 409,
  barred: 409,
  slot: 400,
  bansFirst: 409,
  picked: 409,
  pick: 400,
};

const tournamentGame = (page: MatchPage) => ({ brought: page.draft?.brought ?? TOURNAMENT_BROUGHT, bans: page.draft?.bans ?? true });

function refusalText(c: Context, refused: Refusal, page: MatchPage): string {
  const said = t(c);
  const { brought, bans } = tournamentGame(page);
  if (refused === "pick") return said.pick(brought, bans);
  return refused === "picked" ? said.picked(brought) : said[refused];
}

async function moveOn(c: Context, make: (matchId: string, input: GameInput, by: string) => Move) {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number") ?? "", reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const matchId = c.req.param("id") ?? "";
  const page = await matchOf(row, matchId, reader);
  if (!page) return c.json({ error: t(c).noMatch }, 404);
  const input = await body(c.req.raw, gameInput);
  if (!input) return c.json({ error: t(c).badGame }, 400);
  const moved = await make(matchId, input, reader.id);
  if (!moved.done) return c.json({ error: refusalText(c, moved.refused, page) }, refusalStatus[moved.refused]);
  await startWhenReady(matchId);
  return c.json(await matchOf(row, matchId, reader));
}

async function draftOn<S extends z.ZodType>(c: Context, schema: S, bad: (page: MatchPage) => string, make: (matchId: string, number: number, input: z.infer<S>, by: string) => Move | Promise<Move>) {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number") ?? "", reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const matchId = c.req.param("id") ?? "";
  const page = await matchOf(row, matchId, reader);
  if (!page) return c.json({ error: t(c).noMatch }, 404);
  const input = await body(c.req.raw, schema);
  if (!input) return c.json({ error: bad(page) }, 400);
  const moved = await make(matchId, Number(c.req.param("game")), input, reader.id);
  if (!moved.done) return c.json({ error: refusalText(c, moved.refused, page) }, refusalStatus[moved.refused]);
  return c.json(await matchOf(row, matchId, reader));
}

league.post("/:number/league/matches/:id/games/:game/ban", (c) => draftOn(c, banInput, () => t(c).badBan, (matchId, number, input, by) => banIn(matchId, number, input.player, input.slot, by)));

league.post("/:number/league/matches/:id/games/:game/pick", (c) =>
  draftOn(c, pickInput, (page) => t(c).badPick(tournamentGame(page).brought), async (matchId, number, input, by) => {
    const moved = await pickSix(matchId, number, input.player, input.slots, by);
    if (moved.done) await startWhenReady(matchId);
    return moved;
  }),
);

league.post("/:number/league/matches/:id/games", requireAdmin, (c) => moveOn(c, recordGame));

league.put("/:number/league/matches/:id/games/:game", requireAdmin, async (c) => {
  const number = Number(c.req.param("game"));
  if (!Number.isInteger(number)) return c.json({ error: t(c).noGame }, 404);
  return moveOn(c, (matchId, input, by) => fixGame(matchId, number, input, by));
});

const roundStatus: Record<RoundRefusal, 400 | 404 | 409> = {
  noRound: 404,
  allOpen: 409,
  tournamentOpen: 409,
  noDraw: 409,
  notNewest: 409,
  started: 409,
  player: 400,
  same: 400,
  twice: 400,
  missing: 400,
  bye: 400,
  met: 409,
};

async function roundMove(c: Context, make: (seriesId: string) => RoundMove | null | Promise<RoundMove | null>) {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number") ?? "", reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const moved = await make(row.id);
  if (!moved) return c.json({ error: t(c).badPairs }, 400);
  if (!moved.done) return c.json({ error: t(c)[moved.refused] }, roundStatus[moved.refused]);
  return c.json(await leagueOf(row, reader));
}

league.post("/:number/league/rounds", requireAdmin, async (c) => {
  const input = await body(c.req.raw, openInput);
  if (!input) return c.json({ error: t(c).badMode }, 400);
  return roundMove(c, async (seriesId) => ((await heldOf(seriesId)) ? drawMissing(seriesId) : openRound(seriesId, input.mode)));
});

const roundNumber = (c: Context) => Number(c.req.param("round"));

league.post("/:number/league/rounds/:round/draw", requireAdmin, (c) => roundMove(c, (seriesId) => redrawRound(seriesId, roundNumber(c))));

league.put("/:number/league/rounds/:round/pairs", requireAdmin, (c) =>
  roundMove(c, async (seriesId) => {
    const input = await body(c.req.raw, pairsInput);
    return input ? setPairs(seriesId, roundNumber(c), input) : null;
  }),
);

const tournamentRefusal: Record<TournamentRefusal, { status: 400 | 404 | 409; say: "tournamentStarted" | "tournamentOpen" | "noTournament" | "roundsOpen" | "noSheet" | "tournamentSize" | "player" | "twice" }> = {
  exists: { status: 409, say: "tournamentOpen" },
  started: { status: 409, say: "tournamentStarted" },
  noTournament: { status: 404, say: "noTournament" },
  roundsOpen: { status: 409, say: "roundsOpen" },
  noSheet: { status: 409, say: "noSheet" },
  size: { status: 400, say: "tournamentSize" },
  player: { status: 400, say: "player" },
  twice: { status: 400, say: "twice" },
};

league.post("/:number/league/tournament", requireAdmin, async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const input = await body(c.req.raw, tournamentInput);
  if (!input) return c.json({ error: t(c).badTournament }, 400);
  const page = await leagueOf(row, reader);
  const moved = await openTournament(row.id, page.standings.map((s) => s.player), input.players, input.mode, reader.id);
  if (!moved.done) return c.json({ error: t(c)[tournamentRefusal[moved.refused].say] }, tournamentRefusal[moved.refused].status);
  return c.json(await leagueOf(row, reader));
});

league.delete("/:number/league/tournament", requireAdmin, async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const moved = await cancelTournament(row.id);
  if (!moved.done) return c.json({ error: t(c)[tournamentRefusal[moved.refused].say] }, tournamentRefusal[moved.refused].status);
  return c.json(await leagueOf(row, reader));
});

league.post("/:number/league/tournament/start", requireAdmin, async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const moved = await startTournament(row.id, reader.id);
  if (!moved.done && moved.refused === "unsubmitted") {
    const names = (await leagueOf(row, reader)).players.filter((p) => moved.players.includes(p.id)).map((p) => p.name);
    return c.json({ error: t(c).tournamentUnsubmitted(names.join(", ")) }, 409);
  }
  if (!moved.done && moved.refused === "banned") {
    const { players } = await leagueOf(row, reader);
    const names = moved.teams.map(({ player, species }) => `${players.find((p) => p.id === player)?.name ?? player} (${species.join(", ")})`);
    return c.json({ error: t(c).tournamentBanned(moved.limit.upTo, names.join(", ")) }, 409);
  }
  if (!moved.done && moved.refused === "strong") {
    const { most, from, upTo } = moved.limit;
    const names = (await leagueOf(row, reader)).players.filter((p) => moved.players.includes(p.id)).map((p) => p.name);
    return c.json({ error: t(c).tournamentStrong(most, from, upTo, names.join(", ")) }, 409);
  }
  if (!moved.done) return c.json({ error: t(c)[tournamentRefusal[moved.refused].say] }, tournamentRefusal[moved.refused].status);
  const [held] = await db.select({ id: tournament.id }).from(tournament).where(eq(tournament.seriesId, row.id));
  if (held) await startTournamentGames(held.id);
  return c.json(await leagueOf(row, reader));
});

function tournamentMember(member: TeamMember | null, sheets: Sheets): TournamentMember | null {
  const look = matchMember(member, sheets);
  if (!member || !look) return null;
  const ability = member.ability ?? (isFree(member) ? null : (sheets.get(member.source)?.[member.index]?.ability ?? null));
  const named = ability ? abilityLook(ability) : null;
  return {
    ...look,
    ability: ability && named ? { id: ability, ...named } : null,
    moves: member.moves.flatMap((move) => (move ? [{ id: move, ...moveLook(move) }] : [])),
  };
}

league.get("/:number/league/tournament/teams", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const [held] = await db.select({ id: tournament.id, mode: tournament.mode }).from(tournament).where(eq(tournament.seriesId, row.id));
  if (!held) return c.json({ error: t(c).noTournament }, 404);
  const { seeds } = await tournamentState(db, held.id);
  const seen = await teamsSeenBy(reader);
  const owned = await db
    .select({ id: team.id, name: team.name, ownerId: team.ownerId, slots: team.slots, lockedAt: team.lockedAt, seen: seen ? sql<boolean>`(${seen})`.mapWith(Boolean) : sql<boolean>`1`.mapWith(Boolean) })
    .from(team)
    .where(eq(team.tournamentId, held.id));
  const shownIds = owned.filter((one) => one.seen).map((one) => one.id);
  const sheetRows = shownIds.length
    ? await db
        .select({ teamId: teamSource.teamId, id: snapshot.id, takenAt: snapshot.takenAt, pokemon: pokemonFields("species", "nickname", "ability", "nature", "personalId") })
        .from(teamSource)
        .innerJoin(snapshot, eq(snapshot.id, teamSource.snapshotId))
        .where(inArray(teamSource.teamId, shownIds))
    : [];
  const sheetsOf = ({ id, ownerId, lockedAt }: (typeof owned)[number]) =>
    new Map(sheetRows.flatMap((one) => (one.teamId === id ? [[one.id, row.ingestion === "automatic" ? carriedPokemon(db, row.id, ownerId, lockedAt, one.takenAt, one.pokemon) : one.pokemon] as const] : [])));
  const teams: TournamentTeams["teams"] = seeds.map((player) => {
    const one = owned.find((h) => h.ownerId === player);
    if (!one) return { player, team: { state: "none" } };
    if (!one.seen) return { player, team: { state: "hidden", locked: one.lockedAt !== null, reveal: held.mode === "closed" ? "result" : "all" } };
    const sheets = sheetsOf(one);
    return { player, team: { state: "shown", id: one.id, name: one.name, locked: one.lockedAt !== null, members: one.slots.map((member) => tournamentMember(member, sheets)) } };
  });
  return c.json({ teams } satisfies TournamentTeams);
});

const filled = (slots: TeamSlots) => slots.filter((member) => member !== null);

type TryTeam = TryInput["team"];

async function tryMembers(c: Context, player: string, picked: TryTeam): Promise<{ slots: TeamSlots } | Response> {
  let slots: TeamSlots;
  if ("id" in picked) {
    const [held] = await db.select({ slots: team.slots }).from(team).where(and(eq(team.id, picked.id), eq(team.ownerId, player), freeTeam()));
    if (!held) return c.json({ error: t(c).noTeam }, 404);
    slots = held.slots;
  } else {
    slots = picked.slots;
    if (!backedBy(slots, [], true)) return c.json({ error: t(c).notFree }, 400);
  }
  const members = filled(slots);
  if (members.length === 0 || members.length > PARTY_SIZE) return c.json({ error: t(c).partySize }, 400);
  return { slots };
}

function placeTryTeam(c: Context, tx: Tx, picked: TryTeam, player: string, pool: TeamPool, by: string): string {
  if ("id" in picked) {
    lockTryTeam(tx, picked.id, by);
    return picked.id;
  }
  const names = tx.select({ name: team.name }).from(team).where(eq(team.ownerId, player)).all();
  const id = crypto.randomUUID();
  insertTeam(tx, {
    id,
    ownerId: player,
    name: nextTeamName(names.map((n) => n.name), t(c).tryTeam),
    anyPokemon: true,
    slots: picked.slots,
    pool,
    sources: [],
    locked: { at: new Date(), by },
    private: false,
  });
  return id;
}

league.post("/:number/league/tries", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const page = await leagueOf(row, reader);
  if (page.scored) return c.json({ error: t(c).triesFromGame }, 409);
  if (!reader.admin && !page.players.some((p) => p.id === reader.id)) return c.json({ error: t(c).notPlayer }, 403);
  const input = await body(c.req.raw, tryInput);
  if (!input) return c.json({ error: t(c).badTry }, 400);
  const player = reader.admin ? input.player : reader.id;
  if (!player || (input.player !== undefined && input.player !== player) || !page.players.some((p) => p.id === player)) return c.json({ error: t(c).notPlayer }, 403);
  const read = await tryMembers(c, player, input.team);
  if (read instanceof Response) return read;
  const members = filled(read.slots);
  if (input.fell.length !== members.length) return c.json({ error: t(c).badTry }, 400);
  if (fellProblem(input.combatsWon, input.fell)) return c.json({ error: t(c).fell }, 400);
  write((tx) => {
    const teamId = placeTryTeam(c, tx, input.team, player, seriesPool(tx, row.id), reader.id);
    tx.insert(leagueTry)
      .values({
      id: crypto.randomUUID(),
      seriesId: row.id,
      playerId: player,
      teamId,
      combatsWon: input.combatsWon,
      members: members.map((member, at) => ({ species: member.species, fell: input.fell[at] ?? null })),
      loggedBy: reader.id,
      })
      .run();
  });
  return c.json(await leagueOf(row, reader));
});

async function changeTry(c: Context, change: (id: string, reader: Viewer, row: SeriesRow) => Promise<Response | null>) {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number") ?? "", reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const id = c.req.param("id") ?? "";
  const [held] = await db.select({ playerId: leagueTry.playerId }).from(leagueTry).where(and(eq(leagueTry.id, id), eq(leagueTry.seriesId, row.id)));
  if (!held) return c.json({ error: t(c).noTry }, 404);
  if (!reader.admin && held.playerId !== reader.id) return c.json({ error: t(c).notYours }, 403);
  const refused = await change(id, reader, row);
  return refused ?? c.json(await leagueOf(row, reader));
}

league.put("/:number/league/tries/:id", (c) =>
  changeTry(c, async (id, reader, row) => {
    if (await heldOf(row.id)) return c.json({ error: t(c).triesFromGame }, 409);
    const input = await body(c.req.raw, tryChange);
    if (!input) return c.json({ error: t(c).badTry }, 400);
    if (input.team && !reader.admin) return c.json({ error: t(c).teamByAdmin }, 403);
    const [held] = await db.select({ members: leagueTry.members, playerId: leagueTry.playerId, teamId: leagueTry.teamId }).from(leagueTry).where(eq(leagueTry.id, id));
    if (!held) return c.json({ error: t(c).noTry }, 404);
    const picked = input.team;
    let species = held.members.map((member) => member.species);
    if (picked) {
      const read = await tryMembers(c, held.playerId, picked);
      if (read instanceof Response) return read;
      species = filled(read.slots).map((member) => member.species);
    }
    if (input.fell.length !== species.length) return c.json({ error: t(c).badTry }, 400);
    if (fellProblem(input.combatsWon, input.fell)) return c.json({ error: t(c).fell }, 400);
    write((tx) => {
      let teamId = held.teamId;
      if (picked) {
        teamId = placeTryTeam(c, tx, picked, held.playerId, seriesPool(tx, row.id), reader.id);
        if (held.teamId && held.teamId !== teamId) {
          const other = tx
            .select({ id: leagueTry.id })
            .from(leagueTry)
            .where(and(eq(leagueTry.teamId, held.teamId), ne(leagueTry.id, id)))
            .limit(1)
            .get();
          if (!other) tx.update(team).set({ lockedAt: null, lockedBy: null, private: true }).where(eq(team.id, held.teamId)).run();
        }
      }
      tx.update(leagueTry)
        .set({
          teamId,
          combatsWon: input.combatsWon,
          members: species.map((one, at) => ({ species: one, fell: input.fell[at] ?? null })),
          editedBy: reader.id,
          editedAt: new Date(),
        })
        .where(eq(leagueTry.id, id))
        .run();
    });
    return null;
  }),
);

league.delete("/:number/league/tries/:id", (c) =>
  changeTry(c, async (id) => {
    await db.delete(leagueTry).where(eq(leagueTry.id, id));
    return null;
  }),
);
