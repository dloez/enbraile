import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { readPage } from "@/components/page";
import { SCOREBOARD } from "@/components/page-frames";
import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { SCENE_LOOK } from "@/components/scene";
import { cupNow, seedOf } from "@/league/cup";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import { type LeaguePage, leaguePage, played, winnerOf } from "../../shared/league";
import type { Scene } from "../../shared/series";

const t = messages({
  en: {
    standings: (open: number, all: number) => `Standings after ${open} of ${all} rounds`,
    finalStandings: "Final standings",
    points: (n: number) => `${n} pts`,
    you: "You",
    podium: (place: number, name: string, points: number, wins: number, losses: number) => `${place}. ${name}, ${points} points, ${wins}–${losses}`,
    round: (n: number, all: number) => `Round ${n} of ${all}`,
    toPlay: (n: number) => `${n} to play`,
    allPlayed: "All played",
    vs: "VS",
    cup: "Cup",
    done: "Done",
    champion: "Champion",
    fullLeague: "Full league",
    bracket: "Bracket",
    lockToSeeAll: "Lock your round team to see the pairs",
    waiting: (milestone: string) => `Reach ${milestone} and upload it to get your team`,
    hiddenPairs: (n: number) => (n === 1 ? "1 pair shows once both lock" : `${n} pairs show once both lock`),
    hidden: "Hidden pair",
    matchLabel: (a: string, b: string, score: string | null, live: boolean) => `${a} vs ${b}, ${score ?? "to play"}${live ? ", playing" : ""}`,
  },
  es: {
    standings: (open: number, all: number) => `Clasificación tras ${open} de ${all} rondas`,
    finalStandings: "Clasificación final",
    points: (n: number) => `${n} pts`,
    you: "Tú",
    podium: (place: number, name: string, points: number, wins: number, losses: number) => `${place}. ${name}, ${points} puntos, ${wins}–${losses}`,
    round: (n: number, all: number) => `Ronda ${n} de ${all}`,
    toPlay: (n: number) => `${n} por jugar`,
    allPlayed: "Todo jugado",
    vs: "VS",
    cup: "Copa",
    done: "Terminada",
    champion: "Campeón",
    fullLeague: "Liga completa",
    bracket: "Cuadro",
    lockToSeeAll: "Bloquea tu equipo de ronda para ver las parejas",
    waiting: (milestone: string) => `Llega a ${milestone} y súbela para tener tu equipo`,
    hiddenPairs: (n: number) => (n === 1 ? "1 pareja se ve cuando ambos bloqueen" : `${n} parejas se ven cuando bloqueen`),
    hidden: "Pareja oculta",
    matchLabel: (a: string, b: string, score: string | null, live: boolean) => `${a} contra ${b}, ${score ?? "por jugar"}${live ? ", en juego" : ""}`,
  },
});

export type League = { page: LeaguePage; nameOf: (id: string) => string };

export function useLeague(number: number, rounds: boolean): { league: League | null; gone: boolean } {
  const [page, setPage] = useState<LeaguePage | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setPage(null);
    setFailed(false);
    if (rounds) api(`/series/${number}/league`, leaguePage).then(setPage, () => setFailed(true));
  }, [number, rounds]);

  if (!rounds || failed || (page && page.roundMilestones.length === 0)) return { league: null, gone: true };
  if (!page) return { league: null, gone: false };
  const names = new Map(page.players.map((p) => [p.id, p.name]));
  return { league: { page, nameOf: (id) => names.get(id) ?? "?" }, gone: false };
}

function standingsLabel(page: LeaguePage): string {
  return page.cup ? t.finalStandings : t.standings(page.rounds.length, page.roundMilestones.length);
}

const STEP = [
  { order: "order-2", block: "h-20 border-ink bg-yellow text-ink" },
  { order: "order-1", block: "h-14" },
  { order: "order-3", block: "h-10" },
] as const;

export function ScenePodium({ league, scene, me }: { league: League; scene: Scene; me: string | null }) {
  const { page, nameOf } = league;
  const look = SCENE_LOOK[scene];
  return (
    <ol
      aria-label={standingsLabel(page)}
      className="absolute right-8 bottom-0 m-0 hidden w-100 list-none animate-in items-end p-0 duration-300 fade-in motion-reduce:animate-none lg:flex"
    >
      {page.standings.slice(0, STEP.length).map((row, index) => {
        const name = nameOf(row.player);
        const step = STEP[index]!;
        const first = index === 0;
        return (
          <li key={row.player} aria-label={t.podium(row.place, name, row.points, row.wins, row.losses)} className={cn("flex min-w-0 flex-1 flex-col items-center", step.order)}>
            <span aria-hidden="true" className="flex w-full min-w-0 flex-col items-center gap-1 pb-1.5">
              {first && <PixelIcon name="cup" className="mb-2 size-7 animate-track-bob text-yellow drop-shadow-[0_3px_0_var(--ink)] motion-reduce:animate-none" />}
              <PlayerBadge name={name} colour={playerColour(name)} size="lg" />
              <span className={cn("max-w-full truncate rounded-sm px-1.5 font-heading text-2xl leading-7", look.chip)}>{name}</span>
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
}

const linkClass =
  "flex min-h-11 flex-none items-center gap-1.5 font-heading text-[1.375rem] whitespace-nowrap text-primary decoration-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50";

const bout = "flex flex-none items-center border-l-3 px-3 first:border-l-0 first:pl-0";

export function Scoreboard({ number, league, me }: { number: number; league: League; me: string | null }) {
  const { page, nameOf } = league;
  const round = page.rounds.at(-1);
  const cup = page.cup;
  const stage = cup ? cupNow(cup) : null;
  const left = stage
    ? stage.slots.filter((slot) => slot.gamesA === null).length
    : round
      ? round.matches.filter((m) => !played(m)).length + (round.hidden?.toPlay ?? 0)
      : 0;
  const full = (
    <Link to="/series/$number/league" params={{ number: String(number) }} search={cup ? { view: "cup" } : {}} className={linkClass}>
      {cup ? t.bracket : t.fullLeague}
      <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  );
  const hiddenNote = round?.hidden
    ? round.hidden.yours === "upload"
      ? t.waiting(round.milestone)
      : round.hidden.yours === "lock"
        ? t.lockToSeeAll
        : t.hiddenPairs(round.hidden.pairs)
    : null;

  return (
    <section aria-labelledby="league-title" className={cn(SCOREBOARD, "border-b-3 bg-ink")}>
      <div className={cn(readPage, "h-full flex-none justify-center gap-0.5 lg:flex-row lg:items-center lg:gap-5")}>
        <div className="flex min-w-0 items-center gap-3 lg:contents">
          <h2 id="league-title" className="m-0 flex flex-none items-center gap-2.5 font-normal">
            {cup ? (
              <span className="flex items-center gap-1.5 rounded-sm bg-yellow px-2.5 font-heading text-2xl leading-9 text-ink">
                <PixelIcon name="cup" className="size-4.5" />
                {t.cup}
              </span>
            ) : (
              round && <span className="rounded-sm bg-round px-2.5 font-heading text-2xl leading-9 text-white">{t.round(round.number, page.roundMilestones.length)}</span>
            )}
            <span className="font-heading text-xl text-muted-foreground">{stage ? stage.stage : round?.milestone}</span>
          </h2>
          {(round || cup) && (
            <span className={cn("flex-none font-heading text-xl", left ? "text-warning" : "text-green")}>{left ? t.toPlay(left) : cup ? t.done : t.allPlayed}</span>
          )}
          <span className="ml-auto lg:hidden">{full}</span>
        </div>
        <ol className="m-0 flex min-h-11 min-w-0 list-none items-center overflow-x-auto p-0 lg:flex-1">
          {cup?.champion && (
            <li className={bout}>
              <span className="flex items-center gap-2 rounded-md border-3 border-cup-rim bg-cup-fill px-2 py-0.5">
                <PlayerBadge name={nameOf(cup.champion)} colour={playerColour(nameOf(cup.champion))} size="cell" />
                <span className="font-heading text-lg text-yellow">{t.champion}</span>
                <span className="font-heading text-xl whitespace-nowrap">{nameOf(cup.champion)}</span>
              </span>
            </li>
          )}
          {stage && cup
            ? stage.slots.map((slot) => {
                if (!slot.a || !slot.b) return null;
                const done = slot.gamesA !== null;
                const result = { a: slot.a, b: slot.b, gamesA: slot.gamesA, gamesB: slot.gamesB, faintedA: slot.faintedA, faintedB: slot.faintedB };
                return (
                  <Bout
                    key={slot.key}
                    number={number}
                    match={slot.match}
                    a={{ id: slot.a, name: nameOf(slot.a), seed: seedOf(cup, slot.a) }}
                    b={{ id: slot.b, name: nameOf(slot.b), seed: seedOf(cup, slot.b) }}
                    winner={winnerOf(result)}
                    score={done ? `${slot.gamesA}–${slot.gamesB}` : `${slot.wonA}–${slot.wonB}`}
                    live={!done}
                    mine={slot.a === me || slot.b === me}
                  />
                );
              })
            : round?.matches.map((match) => (
                <Bout
                  key={match.id}
                  number={number}
                  match={match.id}
                  a={{ id: match.a, name: nameOf(match.a) }}
                  b={{ id: match.b, name: nameOf(match.b) }}
                  winner={winnerOf(match)}
                  score={played(match) ? `${match.gamesA}–${match.gamesB}` : null}
                  live={false}
                  mine={match.a === me || match.b === me}
                />
              ))}
          {!stage && round?.hidden && (
            <li role="group" aria-label={hiddenNote ?? t.hidden} className={cn(bout, "gap-3")}>
              {Array.from({ length: round.hidden.pairs }, (_, index) => (
                <span key={index} aria-hidden="true" className="flex items-center gap-1.5 font-heading text-xl whitespace-nowrap text-faint">
                  ?<span className="rounded-[3px] border-2 border-dashed border-cell-hi px-1 text-sm leading-4">{t.vs}</span>?
                </span>
              ))}
              <span aria-hidden="true" className="font-heading text-lg whitespace-nowrap text-subtle">
                {hiddenNote}
              </span>
            </li>
          )}
        </ol>
        <ol aria-label={standingsLabel(page)} className="m-0 flex min-h-9 list-none items-center gap-5 overflow-hidden p-0 lg:hidden">
          {page.standings.slice(0, STEP.length).map((row, index) => {
            const name = nameOf(row.player);
            return (
              <li key={row.player} aria-label={t.podium(row.place, name, row.points, row.wins, row.losses)} className="flex min-w-0 items-center gap-1.5 whitespace-nowrap">
                <span aria-hidden="true" className={cn("font-heading text-xl", index === 0 ? "text-yellow" : "text-faint")}>
                  {row.place}
                </span>
                <PlayerBadge name={name} colour={playerColour(name)} size="cell" />
                <span aria-hidden="true" className={cn("truncate font-heading text-xl", index === 0 && "text-yellow")}>
                  {name}
                </span>
                <span aria-hidden="true" className="font-heading text-xl text-muted-foreground">
                  {row.points}
                </span>
              </li>
            );
          })}
        </ol>
        <span className="hidden lg:block">{full}</span>
      </div>
    </section>
  );
}

type Side = { id: string; name: string; seed?: number | null };

function Bout({ number, match, a, b, winner, score, live, mine }: { number: number; match: string | null; a: Side; b: Side; winner: string | null; score: string | null; live: boolean; mine: boolean }) {
  const player = (side: Side, end: boolean) => (
    <span aria-hidden="true" className={cn("flex items-center gap-1.5", end && "flex-row-reverse", winner && winner !== side.id && "opacity-50")}>
      <PlayerBadge name={side.name} colour={playerColour(side.name)} size="cell" />
      <span className={cn("font-heading text-xl whitespace-nowrap", winner === side.id && "text-yellow")}>{side.name}</span>
      {side.seed != null && <span className="font-heading text-base text-faint">{side.seed}</span>}
    </span>
  );
  const body = (
    <>
      {player(a, false)}
      {score === null ? (
        <span aria-hidden="true" className="rounded-[3px] bg-round px-1 font-heading text-sm leading-5 text-white">
          {t.vs}
        </span>
      ) : (
        <span aria-hidden="true" className={cn("font-heading text-xl tabular-nums", live && "text-warning")}>
          {score}
        </span>
      )}
      {player(b, true)}
    </>
  );
  const inner = cn("flex min-h-10 items-center gap-2.5 rounded-md px-1.5", mine && "bg-yellow/8");
  const label = t.matchLabel(a.name, b.name, score, live);
  return (
    <li className={bout}>
      {match ? (
        <Link
          to="/series/$number/league/matches/$id"
          params={{ number: String(number), id: match }}
          aria-label={label}
          className={cn(inner, "text-foreground outline-none hover:bg-row-hi focus-visible:ring-3 focus-visible:ring-ring/50")}
        >
          {body}
        </Link>
      ) : (
        <span role="group" aria-label={label} className={inner}>
          {body}
        </span>
      )}
    </li>
  );
}
