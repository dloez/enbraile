import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useState } from "react";
import { Segmented } from "@/components/controls";
import { readPage } from "@/components/page";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { LeagueFrame } from "@/components/page-frames";
import { modeName, PairsCard, RoundAdmin } from "@/league/round-admin";
import { TournamentView, tournamentStatus } from "@/league/tournament";
import { EggsCell, EggsEdit, EggsEditor, EggsLine } from "@/league/eggs";
import { FinaleBest, FinaleView, finaleLabel } from "@/league/finale";
import { combatsLabel, finaleName, Pips, Tries } from "@/league/tries";
import { api } from "@/lib/api";
import { useSeries } from "@/series/series-context";
import { authClient } from "@/lib/auth-client";
import { pointsText } from "@/lib/records";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import {
  type HatchedEggs,
  POINTS_PER_WIN,
  type LeagueMatch,
  type LeagueRound,
  type LeaguePage as League,
  leaguePage,
  type PairsInput,
  played,
  type RoundTeamState,
  type ScoreParts,
  type Standing,
  winnerOf,
} from "../../shared/league";

const t = messages({
  en: {
    failed: "Something went wrong",
    title: "League",
    view: "View",
    overview: "Rounds",
    rounds: "Table",
    season: "Season",
    pickRound: "League round to show",
    winner: "Winner",
    faintedN: (n: number) => `${n} fainted`,
    recapPlayed: "Played",
    recapSweeps: "2–0 sweeps",
    recapFainted: "Pokémon fainted",
    recapMost: (n: number) => `Most fainted, ${n}`,
    gainedIn: (n: number) => `won a point in league round ${n}`,
    wonIn: (n: number) => `Won in league round ${n}`,
    standingsAfter: (n: number) => `Standings after league round ${n}`,
    vsMark: "VS",
    skyLabel: (place: number, name: string, points: number, wins: number, losses: number) => `${place}. ${name}, ${pointsText(points)} points, ${wins}–${losses}`,
    tournament: "Tournament",
    status: (open: number, all: number, done: number, total: number) => `${open} of ${all} league rounds · ${done} of ${total} played`,
    statusAt: (round: number, all: number, done: number, total: number) => `League round ${round} of ${all} · ${done} of ${total} played`,
    standings: "Standings",
    place: "#",
    trainer: "Trainer",
    points: "Points",
    pts: (n: number) => (n === 1 ? "pt" : "pts"),
    wl: "W–L",
    games: "Games",
    fainted: "Fainted",
    eggs: "Eggs hatched",
    you: "You",
    beat: (names: string) => `Ahead of ${names} on head-to-head`,
    lostTo: (names: string) => `Behind ${names} on head-to-head`,
    drawn: "Tie settled by a draw",
    fewerDeaths: (names: string) => `Ahead of ${names} with fewer deaths`,
    moreDeaths: (names: string) => `Behind ${names} with more deaths`,
    wonSeries: "Wins the series",
    sharesSeries: (names: string) => `Shares the series win with ${names}`,
    fromRun: "Run",
    fromBattles: "Battles",
    scoredFrom: (run: string, battles: string) => `Run ${run} · Battles ${battles}`,
    roundPoints: (n: number) => `Won in league round ${n}`,
    gainedPoints: (points: string, n: number) => `won ${points} points in league round ${n}`,
    fromWins: "Wins",
    fromCombats: "Pokémon League combats",
    pointsFrom: (wins: number, combats: number) => `${wins} from wins, ${combats} from the Pokémon League`,
    round: (n: number) => `League round ${n}`,
    short: (n: number) => `R${n}`,
    stage: (n: number, milestone: string) => `League round ${n} · ${milestone}`,
    vs: (name: string) => `vs ${name}`,
    allPlayed: "All played",
    toPlay: (n: number) => `${n} to play`,
    bye: (name: string) => `${name} rests`,
    waiting: (milestone: string) => `Reach ${milestone} and upload its snapshot to get your team`,
    lockToSeeAll: "Lock your league team to see this round's pairs",
    hiddenPair: "Hidden pair",
    hiddenPairs: (n: number) => (n === 1 ? "1 pair shows once both its players lock" : `${n} pairs show once both their players lock`),
    matchLabel: (a: string, b: string, score: string | null) => `${a} vs ${b}, ${score ?? "to play"}`,
    roundLabel: (a: string, b: string, n: number, score: string | null) => `${a} vs ${b}, league round ${n}, ${score ?? "to play"}`,
    headToHead: "Head to head",
    noRounds: "No league round has been opened yet",
    notThere: "Not there yet",
    opens: (milestone: string) => `opens when either reaches ${milestone}`,
    teamStates: { locked: "Locked", building: "Building", save: "Needs the save" } satisfies Record<RoundTeamState, string>,
    teamsLabel: (a: string, stateA: string, b: string, stateB: string) => `${a}: ${stateA}, ${b}: ${stateB}`,
  },
  es: {
    failed: "Algo ha fallado",
    title: "Liga",
    view: "Vista",
    overview: "Rondas",
    rounds: "Tabla",
    season: "Temporada",
    pickRound: "Ronda de liga a mostrar",
    winner: "Ganador",
    faintedN: (n: number) => `${n} debilitados`,
    recapPlayed: "Jugados",
    recapSweeps: "Victorias 2–0",
    recapFainted: "Pokémon debilitados",
    recapMost: (n: number) => `Más debilitados, ${n}`,
    gainedIn: (n: number) => `ganó un punto en la ronda de liga ${n}`,
    wonIn: (n: number) => `Ganó en la ronda de liga ${n}`,
    standingsAfter: (n: number) => `Clasificación tras la ronda de liga ${n}`,
    vsMark: "VS",
    skyLabel: (place: number, name: string, points: number, wins: number, losses: number) => `${place}. ${name}, ${pointsText(points)} puntos, ${wins}–${losses}`,
    tournament: "Torneo",
    status: (open: number, all: number, done: number, total: number) => `${open} de ${all} rondas de liga · ${done} de ${total} jugados`,
    statusAt: (round: number, all: number, done: number, total: number) => `Ronda de liga ${round} de ${all} · ${done} de ${total} jugados`,
    standings: "Clasificación",
    place: "#",
    trainer: "Entrenador",
    points: "Puntos",
    pts: (n: number) => (n === 1 ? "pt" : "pts"),
    wl: "V–D",
    games: "Partidas",
    fainted: "Debilitados",
    eggs: "Eclosionados",
    you: "Tú",
    beat: (names: string) => `Por delante de ${names} en el cara a cara`,
    lostTo: (names: string) => `Por detrás de ${names} en el cara a cara`,
    drawn: "Empate decidido por sorteo",
    fewerDeaths: (names: string) => `Por delante de ${names} por tener menos muertes`,
    moreDeaths: (names: string) => `Por detrás de ${names} por tener más muertes`,
    wonSeries: "Gana la serie",
    sharesSeries: (names: string) => `Comparte la victoria de la serie con ${names}`,
    fromRun: "Partida",
    fromBattles: "Combates",
    scoredFrom: (run: string, battles: string) => `Partida ${run} · Combates ${battles}`,
    roundPoints: (n: number) => `Ganados en la ronda de liga ${n}`,
    gainedPoints: (points: string, n: number) => `ganó ${points} puntos en la ronda de liga ${n}`,
    fromWins: "Victorias",
    fromCombats: "Combates de la Liga Pokémon",
    pointsFrom: (wins: number, combats: number) => `${wins} por victorias, ${combats} por la Liga Pokémon`,
    round: (n: number) => `Ronda de liga ${n}`,
    short: (n: number) => `R${n}`,
    stage: (n: number, milestone: string) => `Ronda de liga ${n} · ${milestone}`,
    vs: (name: string) => `contra ${name}`,
    allPlayed: "Todo jugado",
    toPlay: (n: number) => `${n} por jugar`,
    bye: (name: string) => `${name} descansa`,
    waiting: (milestone: string) => `Llega a ${milestone} y sube su captura para tener tu equipo`,
    lockToSeeAll: "Bloquea tu equipo de liga para ver las parejas de esta ronda",
    hiddenPair: "Pareja oculta",
    hiddenPairs: (n: number) => (n === 1 ? "1 pareja se ve cuando sus dos jugadores bloqueen" : `${n} parejas se ven cuando sus dos jugadores bloqueen`),
    matchLabel: (a: string, b: string, score: string | null) => `${a} contra ${b}, ${score ?? "por jugar"}`,
    roundLabel: (a: string, b: string, n: number, score: string | null) => `${a} contra ${b}, ronda de liga ${n}, ${score ?? "por jugar"}`,
    headToHead: "Cara a cara",
    noRounds: "Aún no se ha abierto ninguna ronda de liga",
    notThere: "Aún no ha llegado",
    opens: (milestone: string) => `se abre cuando uno llegue a ${milestone}`,
    teamStates: { locked: "Bloqueado", building: "Montando", save: "Falta la captura" } satisfies Record<RoundTeamState, string>,
    teamsLabel: (a: string, stateA: string, b: string, stateB: string) => `${a}: ${stateA}, ${b}: ${stateB}`,
  },
});

const FROM = "/series/$number/league";

export type LeagueView = "overview" | "rounds" | "tries" | "tournament";

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

function score(match: LeagueMatch, side: "a" | "b" = "a"): string | null {
  if (!played(match)) return null;
  return side === "a" ? `${match.gamesA}–${match.gamesB}` : `${match.gamesB}–${match.gamesA}`;
}

export function LeaguePage() {
  const { number } = useParams({ from: FROM });
  const { view = "overview" } = useSearch({ from: FROM });
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const { league: held, setLeague: share } = useSeries();
  const [read, setRead] = useState<League | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRead(null);
    setError(null);
    api(`/series/${encodeURIComponent(number)}/league`, leaguePage).then(setRead, (caught: unknown) => setError(message(caught)));
  }, [number]);

  const league = read ?? held?.page ?? null;
  const setLeague = (page: League) => {
    setRead(page);
    share(page);
  };

  if (error) {
    return (
      <main className={cn(readPage, "py-7 sm:py-9")}>
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      </main>
    );
  }
  if (!league) return <LeagueFrame />;

  const names = new Map(league.players.map((p) => [p.id, p.name]));
  const nameOf = (id: string) => names.get(id) ?? "?";
  const me = session?.user.id && names.has(session.user.id) ? session.user.id : null;
  const views = [
    { value: "overview", label: t.overview },
    { value: "rounds", label: t.rounds },
    { value: "tries", label: finaleName(league.scored) },
    { value: "tournament", label: t.tournament },
  ] as const;

  return (
    <>
      <LeagueBar
        view={view}
        views={views}
        status={view === "tournament" && league.tournament ? tournamentStatus(league.tournament) : leagueStatus(league)}
        onView={(value) => void navigate({ to: FROM, params: { number }, search: value === "overview" ? {} : { view: value }, replace: true })}
      />
      <main className={cn(readPage, "gap-7 pt-6 pb-10 sm:gap-9 sm:pt-7 sm:pb-12")}>
        {view === "rounds" ? (
          <TableView league={league} me={me} nameOf={nameOf} onChange={setLeague} />
        ) : view === "tries" && league.scored ? (
          <FinaleView league={league} me={me} nameOf={nameOf} />
        ) : view === "tries" ? (
          <Tries league={league} me={me} nameOf={nameOf} onChange={setLeague} />
        ) : view === "tournament" ? (
          <TournamentView league={league} nameOf={nameOf} onChange={setLeague} />
        ) : (
          <Rounds league={league} me={me} nameOf={nameOf} onChange={setLeague} />
        )}
      </main>
    </>
  );
}

function LeagueBar({
  view,
  views,
  status,
  onView,
}: { view: LeagueView; views: readonly { value: LeagueView; label: string }[]; status: string; onView: (view: LeagueView) => void }) {
  return (
    <div className={cn(readPage, "flex-none pt-4 sm:pt-5.5")}>
      <h2 className="sr-only">{t.title}</h2>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <Segmented
          label={t.view}
          size="lg"
          options={views}
          value={view}
          onChange={onView}
          className="w-full sm:w-auto max-sm:[&>button]:px-1.5 max-sm:[&>button]:text-lg/none max-sm:[&>button]:whitespace-normal"
        />
        <p className="m-0 flex flex-col font-heading leading-[1.05] sm:items-end">
          <span className="text-base text-muted-foreground sm:text-lg">{t.season}</span>
          <span className="text-xl sm:text-2xl">{status}</span>
        </p>
      </div>
    </div>
  );
}

type Named = { league: League; me: string | null; nameOf: (id: string) => string };

function tieNote(row: Standing, nameOf: (id: string) => string): string | null {
  if (row.won) return row.won.with.length ? t.sharesSeries(row.won.with.map(nameOf).join(", ")) : t.wonSeries;
  if (!row.tie) return null;
  if (row.tie.beat.length) return t.beat(row.tie.beat.map(nameOf).join(", "));
  if (row.tie.lostTo.length) return t.lostTo(row.tie.lostTo.map(nameOf).join(", "));
  if (row.tie.fewerDeaths.length) return t.fewerDeaths(row.tie.fewerDeaths.map(nameOf).join(", "));
  if (row.tie.moreDeaths.length) return t.moreDeaths(row.tie.moreDeaths.map(nameOf).join(", "));
  return t.drawn;
}

const battlesOf = (parts: ScoreParts) => parts.league + parts.tournament;

function partsText(parts: ScoreParts): string {
  return t.scoredFrom(parts.run === null ? "—" : pointsText(parts.run), pointsText(battlesOf(parts)));
}

const STANDING_COLUMNS = "grid-cols-[30px_minmax(0,1fr)_52px] sm:grid-cols-[56px_minmax(10rem,1fr)_84px_72px_84px_84px_150px_112px]";

const SCORED_COLUMNS = "grid-cols-[30px_minmax(0,1fr)_52px] sm:grid-cols-[56px_minmax(10rem,1fr)_84px_72px_84px_84px_200px]";

function StandingsTable({ league, me, nameOf, onChange }: Named & { onChange: (league: League) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const columns = league.scored ? SCORED_COLUMNS : STANDING_COLUMNS;
  const eggsOf = (player: string): HatchedEggs => league.hatched.find((h) => h.player === player) ?? { player, count: 0, saved: null, set: null };
  return (
    <section aria-labelledby="standings-title" className="flex flex-col gap-2">
      <h2 id="standings-title" className="m-0 font-heading text-3xl font-normal sm:text-[2.125rem]">
        {t.standings}
      </h2>
      <div role="table" aria-labelledby="standings-title">
        <div role="rowgroup" className="hidden sm:block">
          <div role="row" className={cn("grid min-h-10 items-center border-b-3 font-heading text-lg text-muted-foreground", columns)}>
            <span role="columnheader" className="text-center">
              {t.place}
            </span>
            <span role="columnheader">{t.trainer}</span>
            <span role="columnheader" className="text-center text-yellow">
              {t.points}
            </span>
            <span role="columnheader" className="text-center">
              {t.wl}
            </span>
            <span role="columnheader" className="text-center">
              {t.games}
            </span>
            <span role="columnheader" className="text-center">
              {t.fainted}
            </span>
            <span role="columnheader" className="text-center">
              {finaleName(league.scored)}
            </span>
            {!league.scored && (
              <span role="columnheader" className="text-center">
                {t.eggs}
              </span>
            )}
          </div>
        </div>
        <div role="rowgroup">
          {league.standings.map((row) => {
            const name = nameOf(row.player);
            const note = tieNote(row, nameOf);
            const first = row.place === 1;
            const eggs = eggsOf(row.player);
            const open = league.admin && editing === row.player;
            const toggle = () => setEditing(open ? null : row.player);
            return (
              <div key={row.player} className={cn("border-b-2 border-border/60", row.player === me && "bg-yellow/6")}>
                <div role="row" className={cn("grid min-h-17 items-center gap-2.5 py-2 pr-2 pl-1 text-foreground hover:bg-row-hi/60 sm:min-h-20 sm:gap-0 sm:p-0", row.parts && "sm:py-2", columns)}>
                  <span role="cell" className={cn("text-center font-heading text-[2rem] sm:text-5xl", first ? "text-yellow" : "text-faint")}>
                    {row.place}
                  </span>
                  <span role="cell" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    <PlayerBadge name={name} colour={playerColour(name)} size="row" />
                    <span className="flex min-w-0 flex-col gap-1 leading-[1.05]">
                      <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                        <Link
                          to="/players/$player"
                          params={{ player: row.player }}
                          className="truncate rounded-sm font-heading text-[1.625rem] text-foreground outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-3xl"
                        >
                          {name}
                        </Link>
                        {row.player === me && <span className="rounded-sm bg-yellow px-1.5 font-heading text-sm text-ink sm:text-[0.9375rem]">{t.you}</span>}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:hidden">
                        {league.scored ? <FinaleBest run={row.finale} size="sm" /> : <Pips won={row.best ?? 0} size="sm" />}
                        <span className="sr-only">{league.scored ? finaleLabel(row) : combatsLabel(row.best)}</span>
                        <span className="font-heading text-[1.0625rem] whitespace-nowrap text-muted-foreground">
                          {row.wins}–{row.losses} · {row.gamesWon}–{row.gamesLost}
                        </span>
                      </span>
                      {!league.scored && (
                        <span className="flex sm:hidden">
                          {league.admin ? <EggsEdit won={row.eggsWon} eggs={eggs} name={name} open={open} onClick={toggle} compact /> : <EggsLine won={row.eggsWon} eggs={eggs} />}
                        </span>
                      )}
                      {row.parts && <span className="font-heading text-[1.0625rem] leading-none text-subtle sm:text-lg sm:leading-none">{partsText(row.parts)}</span>}
                      {note && <span className="text-xs font-bold text-muted-foreground sm:text-[0.8125rem]">{note}</span>}
                    </span>
                  </span>
                  <span role="cell" className="flex flex-col items-end leading-[0.95] sm:items-center">
                    <span className={cn("font-heading", row.parts ? "text-3xl sm:text-4xl" : "text-4xl sm:text-[2.75rem]", first ? "text-yellow" : "text-foreground")}>{pointsText(row.points)}</span>
                    <span className="font-heading text-sm text-muted-foreground sm:hidden">{t.pts(row.points)}</span>
                  </span>
                  <span role="cell" className="hidden text-center font-heading text-[1.625rem] sm:block">
                    {row.wins}–{row.losses}
                  </span>
                  <span role="cell" className="hidden text-center font-heading text-2xl text-muted-foreground sm:block">
                    {row.gamesWon}–{row.gamesLost}
                  </span>
                  <span role="cell" className="hidden text-center font-heading text-2xl text-muted-foreground sm:block">
                    {row.fainted}
                  </span>
                  <span role="cell" className="hidden items-center justify-center gap-2 sm:flex">
                    {league.scored ? <FinaleBest run={row.finale} size="md" /> : <Pips won={row.best ?? 0} size="md" />}
                    <span className="sr-only">{league.scored ? finaleLabel(row) : combatsLabel(row.best)}</span>
                  </span>
                  {!league.scored && (
                    <span role="cell" className="hidden items-center justify-center sm:flex">
                      {league.admin ? <EggsEdit won={row.eggsWon} eggs={eggs} name={name} open={open} onClick={toggle} /> : <EggsCell won={row.eggsWon} eggs={eggs} />}
                    </span>
                  )}
                </div>
                {open && (
                  <EggsEditor
                    key={`${row.player}:${eggs.count}:${eggs.set?.at ?? ""}`}
                    number={league.number}
                    player={row.player}
                    name={name}
                    won={row.eggsWon}
                    eggs={eggs}
                    onDone={onChange}
                    onClose={() => setEditing(null)}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function leagueStatus(league: League): string {
  const matches = league.rounds.flatMap((r) => r.matches);
  const done = matches.filter(played).length + hiddenPlayed(league);
  const total = matches.length + hiddenPairs(league);
  return league.scored && league.current !== null ? t.statusAt(league.current, league.roundMilestones.length, done, total) : t.status(league.rounds.length, league.roundMilestones.length, done, total);
}

function hiddenPairs(league: League): number {
  return league.rounds.reduce((sum, round) => sum + (round.hidden?.pairs ?? 0), 0);
}

function hiddenPlayed(league: League): number {
  return league.rounds.reduce((sum, round) => sum + (round.hidden ? round.hidden.pairs - round.hidden.toPlay : 0), 0);
}

function TableView({ league, me, nameOf, onChange }: Named & { onChange: (league: League) => void }) {
  return (
    <>
      <StandingsTable league={league} me={me} nameOf={nameOf} onChange={onChange} />
      {league.rounds.length > 0 && <HeadToHead league={league} me={me} nameOf={nameOf} />}
    </>
  );
}

function Rounds({ league, me, nameOf, onChange }: Named & { onChange: (league: League) => void }) {
  const [draft, setDraft] = useState<PairsInput | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const round = league.rounds.find((r) => r.number === (picked ?? league.current));
  const pairing = league.scored ? round : league.rounds.at(-1);
  const left = round ? round.matches.filter((m) => !played(m)).length + (round.hidden?.toPlay ?? 0) : 0;
  const hidden = round?.hidden;
  const table = round ? (league.after[league.rounds.indexOf(round)] ?? league.standings) : league.standings;
  const placeOf = (id: string) => table.find((row) => row.player === id)?.place ?? null;
  return (
    <>
      {league.admin && <RoundAdmin league={league} round={round} draft={draft} onDraft={setDraft} onChange={onChange} />}
      {!round ? (
        <p className="m-0 py-10 text-center font-heading text-3xl text-faint">{t.noRounds}</p>
      ) : (
        <section aria-labelledby="round-title" className="flex flex-col gap-4 sm:gap-5">
          <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
            <h2 id="round-title" className="m-0 font-heading text-[2.5rem] leading-[0.85] font-normal sm:text-5xl">
              {t.round(round.number)}
            </h2>
            <span className="font-heading text-xl text-muted-foreground sm:text-2xl">{round.milestone}</span>
            {round.mode === "closed" && <span className="rounded-md bg-cell px-2 font-heading text-xl text-subtle">{modeName(round.mode)}</span>}
            <span className={cn("font-heading text-xl sm:text-2xl", left ? "text-warning" : "text-green")}>{left ? t.toPlay(left) : t.allPlayed}</span>
            <div role="radiogroup" aria-label={t.pickRound} className="flex w-full gap-1.5 sm:ml-auto sm:w-auto">
              {league.roundMilestones.map((milestone, index) => {
                const number = index + 1;
                const opened = league.rounds.some((r) => r.number === number);
                const on = number === round.number;
                return (
                  <button
                    key={milestone}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={t.stage(number, milestone)}
                    disabled={!opened}
                    onClick={() => {
                      if (league.scored) setDraft(null);
                      setPicked(number === league.current ? null : number);
                    }}
                    className={cn(
                      "h-10 flex-1 rounded-[9px] border-3 pb-0.5 font-heading text-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-12 sm:flex-none",
                      on ? "border-primary bg-border text-white" : opened ? "cursor-pointer border-border text-muted-foreground hover:border-primary hover:text-white" : "border-dashed border-cell text-faint",
                    )}
                  >
                    {t.short(number)}
                  </button>
                );
              })}
            </div>
          </div>
          {draft && round === pairing ? (
            <PairsCard league={league} round={round} draft={draft} onDraft={setDraft} nameOf={nameOf} />
          ) : (
            <ol className="m-0 flex list-none flex-col gap-3 p-0 sm:gap-3.5">
              {round.matches.map((match) => (
                <li key={match.id}>
                  <FightBanner number={league.number} match={match} mine={match.a === me || match.b === me} scored={league.scored} milestone={round.milestone} states={(league.scored || round === pairing) && !played(match)} nameOf={nameOf} placeOf={placeOf} />
                </li>
              ))}
              {Array.from({ length: hidden?.pairs ?? 0 }, (_, at) => (
                <li key={`hidden-${at}`}>
                  <HiddenBanner />
                </li>
              ))}
            </ol>
          )}
          {hidden && (
            <p className="m-0 font-heading text-xl text-subtle sm:text-2xl">
              {hidden.yours === "upload" ? t.waiting(round.milestone) : hidden.yours === "lock" ? t.lockToSeeAll : t.hiddenPairs(hidden.pairs)}
            </p>
          )}
          {round.bye && <p className="m-0 font-heading text-xl text-muted-foreground sm:text-2xl">{t.bye(nameOf(round.bye))}</p>}
          <RoundRecap round={round} nameOf={nameOf} />
        </section>
      )}
      {league.standings.length > 0 && <Skyline league={league} me={me} nameOf={nameOf} round={round ?? null} />}
    </>
  );
}

const MATCH = "/series/$number/league/matches/$id";

const TEAM_TONE: Record<RoundTeamState, string> = { locked: "text-green", building: "text-warning", save: "text-faint" };

const BANNER = "grid h-18 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center overflow-hidden rounded-2xl bg-box sm:h-21";

function tint(a: string, b: string): CSSProperties {
  const fill = (name: string) => `color-mix(in srgb, var(--player-${playerColour(name) + 1}) 30%, var(--box))`;
  return { backgroundImage: `linear-gradient(90deg, ${fill(a)} 0%, var(--box) 44%, var(--box) 56%, ${fill(b)} 100%)` };
}

function FightBanner({
  number,
  match,
  mine,
  scored,
  milestone,
  states,
  nameOf,
  placeOf,
}: {
  number: number;
  match: LeagueMatch;
  mine: boolean;
  scored: boolean;
  milestone: string;
  states: boolean;
  nameOf: (id: string) => string;
  placeOf: (id: string) => number | null;
}) {
  const done = played(match);
  const winner = winnerOf(match);
  const label = t.matchLabel(nameOf(match.a), nameOf(match.b), score(match));
  const stateName = (team: RoundTeamState) => (scored && team === "save" ? t.notThere : t.teamStates[team]);
  const side = (id: string, team: RoundTeamState, fainted: number | null, right: boolean) => {
    const name = nameOf(id);
    const place = placeOf(id);
    const facts = [place === null ? null : `#${place}`, winner === id ? t.winner : null, done && fainted !== null ? t.faintedN(fainted) : null].filter(Boolean).join(" · ");
    return (
      <span aria-hidden="true" className={cn("flex min-w-0 items-center gap-2.5 sm:gap-5", right ? "flex-row-reverse pr-3 sm:pr-8" : "pl-3 sm:pl-8", winner && winner !== id && "opacity-50 grayscale")}>
        <PlayerBadge name={name} colour={playerColour(name)} size="row" />
        <span className={cn("flex h-8.5 min-w-0 flex-col justify-center gap-0.5 leading-none sm:h-12.5", right && "items-end")}>
          <span className={cn("max-w-full flex-none truncate font-heading text-2xl leading-none sm:text-[2rem]", winner === id ? "text-yellow" : "text-white")}>{name}</span>
          <span className={cn("max-w-full flex-none truncate font-heading text-sm sm:text-lg", states ? TEAM_TONE[team] : "text-muted-foreground")}>
            {states ? stateName(team) : facts || "\u00a0"}
          </span>
        </span>
      </span>
    );
  };
  const named = states ? `${label}; ${t.teamsLabel(nameOf(match.a), stateName(match.teamA), nameOf(match.b), stateName(match.teamB))}` : label;
  const body = (
    <>
      {side(match.a, match.teamA, match.faintedA, false)}
      <span
        aria-hidden="true"
        className={cn(
          "mx-1 grid h-11 w-18 -skew-x-12 place-items-center rounded-lg border-3 border-ink sm:mx-3 sm:h-14 sm:w-32",
          done ? "bg-ink" : "bg-round",
          !done && mine && "animate-track-bob motion-reduce:animate-none",
        )}
      >
        <span className="skew-x-12 font-heading text-3xl leading-none whitespace-nowrap text-white tabular-nums sm:text-[2.75rem]">{score(match) ?? t.vsMark}</span>
      </span>
      {side(match.b, match.teamB, match.faintedB, true)}
    </>
  );
  const frame = cn(BANNER, "text-foreground outline-3 outline-offset-0", mine ? "outline-trophy-rim" : "outline-transparent");
  if (!match.open)
    return (
      <div role="group" aria-label={`${named}; ${t.opens(milestone)}`} title={t.opens(milestone)} style={tint(nameOf(match.a), nameOf(match.b))} className={frame}>
        {body}
      </div>
    );
  return (
    <Link to={MATCH} params={{ number: String(number), id: match.id }} aria-label={named} style={tint(nameOf(match.a), nameOf(match.b))} className={cn(frame, "hover:outline-primary focus-visible:outline-primary")}>
      {body}
    </Link>
  );
}

function HiddenBanner() {
  const unknown = (right: boolean) => (
    <span aria-hidden="true" className={cn("flex items-center gap-2.5 sm:gap-5", right ? "flex-row-reverse pr-3 sm:pr-8" : "pl-3 sm:pl-8")}>
      <span className="grid size-8.5 place-items-center rounded-lg border-3 border-dashed border-cell-hi font-heading text-2xl text-faint sm:size-10 sm:text-[1.625rem]">?</span>
      <span className="font-heading text-2xl text-faint sm:text-[2.125rem]">???</span>
    </span>
  );
  return (
    <div role="group" aria-label={t.hiddenPair} className={cn(BANNER, "border-3 border-dashed border-cell")}>
      {unknown(false)}
      <span aria-hidden="true" className="mx-1 grid h-11 w-18 -skew-x-12 place-items-center rounded-lg border-3 border-ink bg-cell sm:mx-3 sm:h-14 sm:w-32">
        <span className="skew-x-12 font-heading text-3xl leading-none text-faint sm:text-[2.75rem]">{t.vsMark}</span>
      </span>
      {unknown(true)}
    </div>
  );
}

function RoundRecap({ round, nameOf }: { round: LeagueRound; nameOf: (id: string) => string }) {
  const done = round.matches.filter(played);
  if (done.length === 0) return null;
  const total = round.matches.length + (round.hidden?.pairs ?? 0);
  const sweeps = done.filter((m) => Math.min(m.gamesA ?? 0, m.gamesB ?? 0) === 0).length;
  const sides = done.flatMap((m) => [
    { id: m.a, fainted: m.faintedA ?? 0 },
    { id: m.b, fainted: m.faintedB ?? 0 },
  ]);
  const fainted = sides.reduce((sum, side) => sum + side.fainted, 0);
  const worst = sides.reduce((top, side) => (side.fainted > top.fainted ? side : top), sides[0]!);
  const stats = [
    { value: `${done.length}/${total}`, label: t.recapPlayed },
    { value: String(sweeps), label: t.recapSweeps },
    { value: String(fainted), label: t.recapFainted },
    { value: nameOf(worst.id), label: t.recapMost(worst.fainted) },
  ];
  return (
    <dl className="m-0 grid grid-cols-2 gap-y-4 border-y-2 border-border/60 py-4 sm:grid-cols-4 sm:py-5">
      {stats.map((stat, at) => (
        <div key={stat.label} className={cn("flex flex-col-reverse items-center gap-0.5 px-2", at % 2 === 1 && "border-l-2 border-border/60", at === 2 && "sm:border-l-2")}>
          <dt className="text-center font-heading text-base text-muted-foreground sm:text-lg">{stat.label}</dt>
          <dd className="m-0 max-w-full truncate font-heading text-[2rem] leading-none sm:text-[2.5rem]">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Skyline({ league, me, nameOf, round }: Named & { round: LeagueRound | null }) {
  const at = round ? league.rounds.findIndex((r) => r.number === round.number) : -1;
  const pointsAt = (index: number, player: string) => league.after[index]?.find((row) => row.player === player)?.parts?.league ?? 0;
  const gained = new Map(
    league.scored
      ? league.players.flatMap(({ id }) => (pointsAt(at, id) > pointsAt(at - 1, id) ? [[id, pointsAt(at, id) - pointsAt(at - 1, id)] as const] : []))
      : (round?.matches ?? []).flatMap((match) => [winnerOf(match)].flatMap((id) => (id === null ? [] : [[id, POINTS_PER_WIN] as const]))),
  );
  const back = at >= 0 && round !== null && league.current !== null && round.number < league.current;
  const rows = back ? (league.after[at] ?? league.standings) : league.standings;
  const columns = { gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` };
  const tallest = Math.max(1, ...rows.map((row) => (row.parts ? Math.max(0, row.parts.run ?? 0) + battlesOf(row.parts) : row.points)));
  const scale = league.scored ? { "--unit": `calc(var(--sky) / ${tallest})` } : {};
  const segment = "relative grid w-full place-items-center border-3 border-ink font-heading text-lg leading-none text-ink shadow-[inset_0_-4px_0_var(--edge)] sm:text-2xl";
  const blocks = league.scored ? { minHeight: "1.75rem" } : { backgroundImage: "repeating-linear-gradient(to top, transparent 0 calc(var(--unit) - 2px), var(--edge) calc(var(--unit) - 2px) var(--unit))" };
  return (
    <section aria-labelledby="sky-title" className="flex flex-col gap-4 sm:gap-5">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <h2 id="sky-title" className="m-0 font-heading text-[2.25rem] leading-none font-normal sm:text-[2.5rem]">
          {back && round ? t.standingsAfter(round.number) : t.standings}
        </h2>
        <span aria-hidden="true" className="flex flex-wrap items-center gap-x-4 gap-y-1 font-heading text-lg text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-3.5 rounded-[4px] border-2 border-ink bg-cyan" />
            {league.scored ? t.fromBattles : t.fromWins}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-3.5 rounded-[4px] border-2 border-ink bg-yellow" />
            {league.scored ? t.fromRun : t.fromCombats}
          </span>
          {round && gained.size > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="rounded-sm bg-green px-1.5 text-sm leading-5 text-ink sm:text-base">+{league.scored ? "" : POINTS_PER_WIN}</span>
              {league.scored ? t.roundPoints(round.number) : t.wonIn(round.number)}
            </span>
          )}
        </span>
      </div>
      <ol className={cn("m-0 grid list-none items-end gap-2 border-b-3 border-border p-0 sm:gap-8 sm:px-10", league.scored ? "[--sky:11rem] sm:[--sky:17rem]" : "[--unit:0.875rem] sm:[--unit:1.375rem]")} style={{ ...columns, ...scale }}>
        {rows.map((row) => {
          const name = nameOf(row.player);
          const wins = row.parts ? battlesOf(row.parts) : row.wins * POINTS_PER_WIN;
          const combats = row.parts ? (row.parts.run ?? 0) : row.points - wins;
          const fresh = gained.get(row.player);
          return (
            <li key={row.player} className="min-w-0">
              <Link
                to="/players/$player"
                params={{ player: row.player }}
                aria-label={`${t.skyLabel(row.place, name, row.points, row.wins, row.losses)}; ${row.parts ? partsText(row.parts) : t.pointsFrom(wins, combats)}${fresh && round ? `; ${league.scored ? t.gainedPoints(pointsText(fresh), round.number) : t.gainedIn(round.number)}` : ""}`}
                className="group flex flex-col items-center gap-2 rounded-t-lg pt-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:gap-2.5"
              >
                <span aria-hidden="true" className={cn("flex items-center gap-1.5", league.scored && "max-sm:flex-col max-sm:gap-0.5")}>
                  <span className={cn("font-heading leading-none", row.parts ? "text-2xl sm:text-[2.25rem]" : "text-[1.75rem] sm:text-[2.75rem]", row.place === 1 ? "text-yellow" : "text-white")}>{pointsText(row.points)}</span>
                  {fresh !== undefined && <span className="rounded-sm bg-green px-1 font-heading text-sm leading-5 text-ink sm:px-1.5 sm:text-base">+{pointsText(fresh)}</span>}
                </span>
                <span aria-hidden="true" className="transition-transform group-hover:-translate-y-1 motion-reduce:transition-none">
                  <PlayerBadge name={name} colour={playerColour(name)} size="row" />
                </span>
                <span aria-hidden="true" className="flex w-full flex-col-reverse">
                  {wins > 0 && (
                    <span className={cn(segment, "bg-cyan", combats <= 0 && "rounded-t-md")} style={{ ...blocks, height: `calc(${wins} * var(--unit))` }}>
                      {pointsText(wins)}
                    </span>
                  )}
                  {combats > 0 && (
                    <span className={cn(segment, "rounded-t-md bg-yellow", wins > 0 && "border-b-0")} style={{ ...blocks, height: `calc(${combats} * var(--unit))` }}>
                      {pointsText(combats)}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <div aria-hidden="true" className="grid gap-2 sm:gap-8 sm:px-10" style={columns}>
        {rows.map((row) => (
          <span key={row.player} className="flex min-w-0 flex-col items-center gap-0.5 font-heading leading-none">
            <span className="flex max-w-full items-baseline gap-1.5">
              <span className={cn("text-base sm:text-xl", row.place === 1 ? "text-yellow" : "text-muted-foreground")}>#{row.place}</span>
              <span className="truncate text-lg sm:text-[1.625rem]">{nameOf(row.player)}</span>
            </span>
            <span className="text-sm text-muted-foreground sm:text-lg">
              {row.wins}–{row.losses}
            </span>
            {row.player === me && <span className="mt-1 rounded-sm bg-yellow px-1.5 text-sm text-ink sm:text-base">{t.you}</span>}
          </span>
        ))}
      </div>
    </section>
  );
}

function HeadToHead({ league, me, nameOf }: Named) {
  const order = league.standings.map((row) => row.player);
  const meet = (x: string, y: string) => {
    for (const round of league.rounds) {
      for (const match of round.matches) {
        if (match.a === x && match.b === y) return { round: round.number, match, side: "a" as const };
        if (match.a === y && match.b === x) return { round: round.number, match, side: "b" as const };
      }
    }
    return null;
  };
  const columns = { gridTemplateColumns: `var(--h2h-head) repeat(${order.length}, minmax(0, 1fr)) var(--h2h-tail)` };
  return (
    <section aria-labelledby="h2h" className="flex flex-col gap-2.5">
      <h2 id="h2h" className="m-0 px-1 font-heading text-3xl font-normal">
        {t.headToHead}
      </h2>
      <div
        role="table"
        aria-label={t.headToHead}
        className="overflow-hidden rounded-[18px] border-3 bg-card [--h2h-head:44px] [--h2h-tail:0px] sm:[--h2h-head:220px] sm:[--h2h-tail:110px]"
      >
        <div role="row" className="grid min-h-10 items-center border-b-3 bg-box sm:min-h-13" style={columns}>
          <span role="columnheader" className="font-heading text-[1.3125rem] text-muted-foreground sm:px-5">
            <span className="sr-only sm:not-sr-only">{t.trainer}</span>
          </span>
          {order.map((id) => {
            const name = nameOf(id);
            return (
              <span key={id} role="columnheader" aria-label={name} className="flex items-center justify-center gap-2 font-heading text-[1.3125rem] text-subtle">
                <PlayerBadge name={name} colour={playerColour(name)} size="cell" />
                <span aria-hidden="true" className="hidden truncate lg:inline">
                  {name}
                </span>
              </span>
            );
          })}
          <span role="columnheader" className="hidden text-center font-heading text-[1.3125rem] text-muted-foreground sm:block">
            {t.wl}
          </span>
        </div>
        {league.standings.map((row, index) => {
          const name = nameOf(row.player);
          return (
            <div
              key={row.player}
              role="row"
              className={cn("grid min-h-12.5 items-stretch sm:min-h-17", row.player === me && "bg-yellow/6", index < order.length - 1 && "border-b-3")}
              style={columns}
            >
              <span role="rowheader" aria-label={name} className="flex items-center justify-center gap-3 sm:justify-start sm:px-5">
                <PlayerBadge name={name} colour={playerColour(name)} size="cell" />
                <span aria-hidden="true" className="hidden truncate font-heading text-[1.625rem] sm:inline">
                  {name}
                </span>
                {row.player === me && <span className="hidden rounded-sm bg-yellow px-1.75 font-heading text-base text-ink sm:inline">{t.you}</span>}
              </span>
              {order.map((other) => {
                if (other === row.player) {
                  return (
                    <span key={other} role="cell" className="flex p-0.75 sm:p-1.5">
                      <span aria-hidden="true" className="flex-1 rounded-[7px] bg-[repeating-linear-gradient(135deg,var(--ink)_0_6px,var(--box)_6px_12px)] sm:rounded-[10px]" />
                    </span>
                  );
                }
                const met = meet(row.player, other);
                if (!met) {
                  return (
                    <span key={other} role="cell" className="grid place-items-center font-heading text-lg text-cell-hi sm:text-[1.375rem]">
                      —
                    </span>
                  );
                }
                const done = played(met.match);
                const won = winnerOf(met.match) === row.player;
                const result = score(met.match, met.side);
                if (!met.match.open)
                  return (
                    <span key={other} role="cell" aria-label={t.roundLabel(name, nameOf(other), met.round, null)} className="grid place-items-center font-heading text-[0.8125rem] text-muted-foreground sm:text-[1.0625rem]">
                      {t.short(met.round)}
                    </span>
                  );
                return (
                  <span key={other} role="cell" className="flex p-0.75 sm:p-1.5">
                    <Link
                      to={MATCH}
                      params={{ number: String(league.number), id: met.match.id }}
                      aria-label={t.roundLabel(name, nameOf(other), met.round, result)}
                      className={cn(
                        "flex flex-1 flex-col items-center justify-center rounded-[7px] border-2 leading-none outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex-row sm:gap-2.5 sm:rounded-[10px] sm:border-3",
                        !done ? "border-dashed border-warning/40" : won ? "border-mult-2 bg-green/10" : "border-coral/35 bg-coral/8",
                      )}
                    >
                      <span className={cn("font-heading text-[1.1875rem] sm:text-[1.75rem]", !done ? "text-warning" : won ? "text-green" : "text-coral")}>{result ?? ""}</span>
                      <span className="font-heading text-[0.8125rem] text-muted-foreground sm:text-[1.0625rem]">{t.short(met.round)}</span>
                    </Link>
                  </span>
                );
              })}
              <span role="cell" className="hidden place-items-center font-heading text-[1.625rem] text-subtle sm:grid">
                {row.wins}–{row.losses}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
