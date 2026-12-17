import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { PixelIcon } from "@/components/pixel-icon";
import { ROUND_ROW } from "@/components/page-frames";
import { Placeholder } from "@/components/placeholder";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { SCENE_LOOK } from "@/components/scene";
import { Champion } from "@/league/champion";
import { tournamentNow } from "@/league/tournament";
import { api } from "@/lib/api";
import { pointsText } from "@/lib/records";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import { type LeaguePage, leaguePage, played, winnerOf } from "../../shared/league";
import type { Scene } from "../../shared/series";

const t = messages({
  en: {
    standings: (open: number, all: number) => `Standings after ${open} of ${all} league rounds`,
    finalStandings: "Final standings",
    tournamentStandings: "Standings with the tournament under way",
    seriesWinner: "Winner of the series",
    points: (n: number) => `${pointsText(n)} pts`,
    you: "You",
    podium: (place: number, name: string, points: number, wins: number, losses: number) => `${place}. ${name}, ${pointsText(points)} points, ${wins}–${losses}`,
    round: (n: number, all: number) => `League round ${n} of ${all}`,
    toPlay: (n: number) => `${n} to play`,
    allPlayed: "All played",
    vs: "VS",
    tournament: "Tournament",
    done: "Done",
    champion: "Champion",
    allRounds: "See the league",
    bracket: "Bracket",
    noRounds: "No league round has been opened yet",
    first: (n: number, milestone: string) => `League round ${n} at ${milestone}`,
    league: "League",
    playing: "Playing",
    finalScore: "Final",
    lock: "Lock to see",
    upload: (milestone: string) => `Upload ${milestone}`,
    bye: "Bye",
    place: (n: number) => `#${n}`,
    hidden: "Hidden pair",
    matchLabel: (a: string, b: string, score: string | null, live: boolean) => `${a} vs ${b}, ${score ?? "to play"}${live ? ", playing" : ""}`,
  },
  es: {
    standings: (open: number, all: number) => `Clasificación tras ${open} de ${all} rondas de liga`,
    finalStandings: "Clasificación final",
    tournamentStandings: "Clasificación con el torneo en juego",
    seriesWinner: "Ganador de la serie",
    points: (n: number) => `${pointsText(n)} pts`,
    you: "Tú",
    podium: (place: number, name: string, points: number, wins: number, losses: number) => `${place}. ${name}, ${pointsText(points)} puntos, ${wins}–${losses}`,
    round: (n: number, all: number) => `Ronda de liga ${n} de ${all}`,
    toPlay: (n: number) => `${n} por jugar`,
    allPlayed: "Todo jugado",
    vs: "VS",
    tournament: "Torneo",
    done: "Terminado",
    champion: "Campeón",
    allRounds: "Ver la liga",
    bracket: "Cuadro",
    noRounds: "Aún no se ha abierto ninguna ronda de liga",
    first: (n: number, milestone: string) => `Ronda de liga ${n} en ${milestone}`,
    league: "Liga",
    playing: "En juego",
    finalScore: "Jugado",
    lock: "Bloquea para ver",
    upload: (milestone: string) => `Sube ${milestone}`,
    bye: "Descansa",
    place: (n: number) => `#${n}`,
    hidden: "Pareja oculta",
    matchLabel: (a: string, b: string, score: string | null, live: boolean) => `${a} contra ${b}, ${score ?? "por jugar"}${live ? ", en juego" : ""}`,
  },
});

export type League = { page: LeaguePage; nameOf: (id: string) => string };

export function useLeague(number: number, rounds: boolean): { league: League | null; gone: boolean; setPage: (page: LeaguePage) => void } {
  const [page, setPage] = useState<LeaguePage | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setPage(null);
    setFailed(false);
    if (rounds) api(`/series/${number}/league`, leaguePage).then(setPage, () => setFailed(true));
  }, [number, rounds]);

  if (!rounds || failed || (page && page.roundMilestones.length === 0)) return { league: null, gone: true, setPage };
  if (!page) return { league: null, gone: false, setPage };
  const names = new Map(page.players.map((p) => [p.id, p.name]));
  return { league: { page, nameOf: (id) => names.get(id) ?? "?" }, gone: false, setPage };
}

function standingsLabel(page: LeaguePage): string {
  if (page.scored && page.tournament && !page.tournament.champion) return t.tournamentStandings;
  return page.scored && page.tournament ? t.finalStandings : t.standings(page.current ?? 0, page.roundMilestones.length);
}

const STEP = [
  { order: "order-2", block: "h-20 border-ink bg-yellow text-ink" },
  { order: "order-1", block: "h-14" },
  { order: "order-3", block: "h-10" },
] as const;

export function ScenePodium({ number, league, scene, me }: { number: number; league: League; scene: Scene; me: string | null }) {
  const { page, nameOf } = league;
  const look = SCENE_LOOK[scene];
  const link = "group absolute right-8 bottom-0 hidden w-100 rounded-t-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
  if (!page.scored && page.tournament?.champion) {
    const name = nameOf(page.tournament.champion);
    return (
      <Link to="/series/$number/league" params={{ number: String(number) }} search={{ view: "tournament" }} aria-label={`${t.seriesWinner}: ${name}`} className={cn(link, "top-0 lg:block")}>
        <Champion name={name} />
      </Link>
    );
  }
  const top = page.standings.slice(0, STEP.length);
  const label = `${standingsLabel(page)}: ${top.map((row) => t.podium(row.place, nameOf(row.player), row.points, row.wins, row.losses)).join("; ")}`;
  const steps = (
    <ol aria-hidden="true" className="m-0 flex list-none items-end p-0">
      {top.map((row, index) => {
        const name = nameOf(row.player);
        const step = STEP[index]!;
        const first = row.place === 1;
        return (
          <li key={row.player} className={cn("flex min-w-0 flex-1 flex-col items-center", step.order)}>
            <span aria-hidden="true" className="flex w-full min-w-0 flex-col items-center gap-1 pb-1.5">
              {row.won && <PixelIcon name="trophy" className="mb-2 size-7 animate-track-bob text-yellow drop-shadow-[0_3px_0_var(--ink)] motion-reduce:animate-none" />}
              <PlayerBadge name={name} colour={playerColour(name)} size="lg" />
              <span className={cn("max-w-full truncate rounded-sm px-1.5 font-heading text-2xl leading-7", "decoration-2 underline-offset-4 group-hover:underline", look.chip)}>{name}</span>
              <span className={cn("flex items-center gap-1.5 rounded-sm px-1.5 font-heading text-lg leading-6 whitespace-nowrap", look.chip)}>
                {row.player === me && <span className="rounded-[3px] bg-yellow px-1 text-base leading-5 text-ink">{t.you}</span>}
                {t.points(row.points)} · {row.wins}–{row.losses}
              </span>
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "grid w-full place-items-start justify-center rounded-t-md border-3 border-b-0 pt-0.5 font-heading text-4xl shadow-[inset_0_5px_0_var(--face-hi)]",
                !first && look.panel,
                step.block,
              )}
            >
              {row.place}
            </span>
          </li>
        );
      })}
    </ol>
  );
  return (
    <Link to="/series/$number/league" params={{ number: String(number) }} aria-label={label} className={cn(link, "lg:block")}>
      {steps}
    </Link>
  );
}

type Fighter = { name: string | null; won: boolean | null };

export type Battle = { key: string; a: Fighter; b: Fighter; score: string | null; live: boolean; match: string | null; mine: boolean };

export type Round = { tournament: boolean; number: number; total: number; tag: string; sub: string; left: number; champion: string | null; note: string | null; battles: Battle[] };

export function roundOf(league: League, me: string | null): Round | null {
  const { page, nameOf } = league;
  const fighters = (a: string, b: string, winner: string | null): [Fighter, Fighter] => [
    { name: nameOf(a), won: winner === null ? null : winner === a },
    { name: nameOf(b), won: winner === null ? null : winner === b },
  ];
  if (page.tournament) {
    const tournament = page.tournament;
    const stage = tournamentNow(tournament);
    const battles = stage.slots.flatMap((slot): Battle[] => {
      if (!slot.a || !slot.b) return [];
      const done = slot.gamesA !== null;
      const winner = winnerOf({ a: slot.a, b: slot.b, gamesA: slot.gamesA, gamesB: slot.gamesB, faintedA: slot.faintedA, faintedB: slot.faintedB });
      const [a, b] = fighters(slot.a, slot.b, winner);
      return [{ key: slot.key, a, b, score: done ? `${slot.gamesA}–${slot.gamesB}` : `${slot.wonA}–${slot.wonB}`, live: !done, match: slot.match, mine: slot.a === me || slot.b === me }];
    });
    return {
      tournament: true,
      number: 0,
      total: page.roundMilestones.length,
      tag: t.tournament,
      sub: stage.stage,
      left: stage.slots.filter((slot) => slot.a && slot.b && slot.gamesA === null).length,
      champion: tournament.champion ? nameOf(tournament.champion) : null,
      note: null,
      battles,
    };
  }
  const round = page.rounds.find((one) => one.number === page.current);
  if (!round) return null;
  const battles: Battle[] = round.matches.map((match) => {
    const [a, b] = fighters(match.a, match.b, winnerOf(match));
    return { key: match.id, a, b, score: played(match) ? `${match.gamesA}–${match.gamesB}` : null, live: false, match: match.open ? match.id : null, mine: match.a === me || match.b === me };
  });
  for (let index = 0; index < (round.hidden?.pairs ?? 0); index++) {
    battles.push({ key: `hidden-${index}`, a: { name: null, won: null }, b: { name: null, won: null }, score: null, live: false, match: null, mine: false });
  }
  const yours = round.hidden?.yours;
  return {
    tournament: false,
    number: round.number,
    total: page.roundMilestones.length,
    tag: t.round(round.number, page.roundMilestones.length),
    sub: round.milestone,
    left: round.matches.filter((m) => !played(m)).length + (round.hidden?.toPlay ?? 0),
    champion: null,
    note: yours === "upload" ? t.upload(round.milestone) : yours === "lock" ? t.lock : null,
    battles,
  };
}

export function status(round: Round): string {
  return round.left ? t.toPlay(round.left) : round.tournament ? t.done : t.allPlayed;
}

export function RoundSection({ number, league, me }: { number: number; league: League | null; me: string | null }) {
  const round = league && roundOf(league, me);
  return (
    <section aria-labelledby="round-title" className="mt-4 flex flex-col gap-3 sm:mt-5.5 sm:gap-3.5">
      <div className="flex items-center gap-x-4">
        <h2 id="round-title" className="m-0 flex min-h-11 min-w-0 items-center gap-x-3 font-heading text-[2.125rem] font-normal whitespace-nowrap sm:text-4xl">
          {round ? (round.tournament ? `${t.tournament} · ${round.sub}` : t.round(round.number, round.total)) : t.league}
          {round && (
            <span className="flex items-baseline gap-2.5 self-center pt-1 text-xl max-sm:text-lg">
              {!round.tournament && <span className="text-muted-foreground">{round.sub}</span>}
              <span className={round.left ? "text-warning" : "text-green"}>{status(round)}</span>
            </span>
          )}
        </h2>
        <Link
          to="/series/$number/league"
          params={{ number: String(number) }}
          search={round?.tournament ? { view: "tournament" } : {}}
          className="-my-2.5 ml-auto flex min-h-11 min-w-11 items-center justify-end gap-1.5 font-heading text-[1.375rem] text-primary decoration-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="max-sm:sr-only">{round?.tournament ? t.bracket : t.allRounds}</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      {round ? (
        <ol className={cn(ROUND_ROW, "m-0 grid list-none auto-cols-[16.5rem] grid-flow-col gap-3 overflow-x-auto p-0 sm:auto-cols-[minmax(17rem,1fr)] sm:gap-3.5")}>
          {round.champion && (
            <li className="flex flex-col items-center justify-center gap-1.5 rounded-[18px] border-3 border-tournament-rim bg-tournament-fill">
              <PixelIcon name="trophy" className="size-6 animate-track-bob text-yellow motion-reduce:animate-none" />
              <PlayerBadge name={round.champion} colour={playerColour(round.champion)} size="lg" />
              <span className="font-heading text-lg leading-none text-yellow">{t.champion}</span>
              <span className="font-heading text-2xl leading-none">{round.champion}</span>
            </li>
          )}
          {round.battles.map((battle) => (
            <li key={battle.key} className="min-w-0">
              <BattleCard number={number} battle={battle} note={battle.match === null && !round.tournament ? round.note : null} />
            </li>
          ))}
        </ol>
      ) : league ? (
        <div className={cn(ROUND_ROW, "flex flex-col items-center justify-center gap-2 rounded-[18px] border-3 border-dashed px-4 text-center font-heading")}>
          <p className="m-0 text-2xl leading-none text-muted-foreground sm:text-3xl">{t.noRounds}</p>
          {league.page.next && <p className="m-0 text-xl leading-none text-subtle">{t.first(league.page.next.number, league.page.next.milestone)}</p>}
        </div>
      ) : (
        <Placeholder className={cn(ROUND_ROW, "rounded-[18px]")} />
      )}
    </section>
  );
}

export function BattleCard({ number, battle, note }: { number: number; battle: Battle; note: string | null }) {
  const fighter = (side: Fighter) => (
    <span aria-hidden="true" className="flex min-w-0 flex-col items-center gap-1.5">
      {side.name ? (
        <PlayerBadge name={side.name} colour={playerColour(side.name)} size="lg" />
      ) : (
        <span className="grid size-12.5 place-items-center rounded-lg border-3 border-dashed border-cell-hi font-heading text-3xl text-faint">?</span>
      )}
      <span className={cn("max-w-full truncate font-heading text-[1.375rem] leading-none sm:text-2xl", side.won ? "text-yellow" : side.won === false ? "text-muted-foreground" : side.name ? "text-foreground" : "text-faint")}>{side.name ?? "???"}</span>
    </span>
  );
  const middle =
    battle.score === null ? (
      <span
        aria-hidden="true"
        className={cn(
          "-skew-x-12 rounded-[4px] border-3 border-ink px-2 font-heading text-2xl leading-8",
          battle.a.name ? "bg-round text-white" : "bg-cell text-faint",
          battle.mine && "animate-track-bob motion-reduce:animate-none",
        )}
      >
        {t.vs}
      </span>
    ) : (
      <span aria-hidden="true" className="flex flex-col items-center gap-1 leading-none">
        <span className={cn("font-heading text-4xl whitespace-nowrap tabular-nums sm:text-[2.75rem]", battle.live && "text-warning")}>{battle.score}</span>
        <span className={cn("font-heading text-base", battle.live ? "text-warning" : "text-faint")}>{battle.live ? t.playing : t.finalScore}</span>
      </span>
    );
  const label = battle.a.name && battle.b.name ? t.matchLabel(battle.a.name, battle.b.name, battle.score, battle.live) : (note ?? t.hidden);
  const frame = cn(
    "relative grid h-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 overflow-hidden rounded-[18px] border-3 bg-card px-3 text-foreground",
    battle.score === null || battle.live ? "border-dashed" : "border-solid",
    battle.mine ? "border-trophy-rim bg-yellow/6" : "border-border",
  );
  const body = (
    <>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-10 -translate-x-1/2 -skew-x-12 bg-box" />
      <span className="relative min-w-0">{fighter(battle.a)}</span>
      <span className="relative">{middle}</span>
      <span className="relative min-w-0">{fighter(battle.b)}</span>
      {note && <span className="absolute inset-x-0 bottom-1.5 truncate px-3 text-center font-heading text-base text-subtle">{note}</span>}
    </>
  );
  if (!battle.match)
    return (
      <div role="group" aria-label={label} className={frame}>
        {body}
      </div>
    );
  return (
    <Link
      to="/series/$number/league/matches/$id"
      params={{ number: String(number), id: battle.match }}
      aria-label={label}
      className={cn(
        frame,
        "outline-none hover:border-primary hover:bg-row-hi focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
      )}
    >
      {body}
    </Link>
  );
}
