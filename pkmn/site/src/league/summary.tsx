import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { SCENE_LOOK } from "@/components/scene";
import { cupNow } from "@/league/cup";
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
    lock: "Lock to see",
    upload: (milestone: string) => `Upload ${milestone}`,
    bye: "Bye",
    place: (n: number) => `#${n}`,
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
    lock: "Bloquea para ver",
    upload: (milestone: string) => `Sube ${milestone}`,
    bye: "Descansa",
    place: (n: number) => `#${n}`,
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

export type RoundCell =
  | { kind: "match"; opponent: string; score: string | null; won: boolean | null; live: boolean; match: string | null }
  | { kind: "hidden"; note: string | null }
  | { kind: "bye" }
  | { kind: "champion" };

export type LeagueTable = {
  cup: boolean;
  tag: string;
  sub: string;
  left: number;
  cells: Map<string, RoundCell>;
  places: Map<string, { place: number; points: number }>;
};

export function leagueTable(league: League, me: string | null): LeagueTable {
  const { page, nameOf } = league;
  const cells = new Map<string, RoundCell>();
  const places = new Map(page.standings.map((row) => [row.player, { place: row.place, points: row.points }]));
  const side = (self: string, other: string, winner: string | null, live: boolean, match: string | null, score: string | null) =>
    cells.set(self, { kind: "match", opponent: nameOf(other), score, won: winner === null ? null : winner === self, live, match });
  if (page.cup) {
    const cup = page.cup;
    const stage = cupNow(cup);
    for (const slot of stage.slots) {
      if (!slot.a || !slot.b) continue;
      const done = slot.gamesA !== null;
      const winner = winnerOf({ a: slot.a, b: slot.b, gamesA: slot.gamesA, gamesB: slot.gamesB, faintedA: slot.faintedA, faintedB: slot.faintedB });
      side(slot.a, slot.b, winner, !done, slot.match, done ? `${slot.gamesA}–${slot.gamesB}` : `${slot.wonA}–${slot.wonB}`);
      side(slot.b, slot.a, winner, !done, slot.match, done ? `${slot.gamesB}–${slot.gamesA}` : `${slot.wonB}–${slot.wonA}`);
    }
    if (cup.champion) cells.set(cup.champion, { kind: "champion" });
    return { cup: true, tag: t.cup, sub: stage.stage, left: stage.slots.filter((slot) => slot.a && slot.b && slot.gamesA === null).length, cells, places };
  }
  const round = page.rounds.at(-1);
  if (!round) return { cup: false, tag: "", sub: "", left: 0, cells, places };
  for (const match of round.matches) {
    const done = played(match);
    const winner = winnerOf(match);
    side(match.a, match.b, winner, false, match.id, done ? `${match.gamesA}–${match.gamesB}` : null);
    side(match.b, match.a, winner, false, match.id, done ? `${match.gamesB}–${match.gamesA}` : null);
  }
  if (round.bye) cells.set(round.bye, { kind: "bye" });
  if (round.hidden) {
    for (const player of page.players) {
      if (cells.has(player.id)) continue;
      const yours = player.id === me ? round.hidden.yours : null;
      cells.set(player.id, { kind: "hidden", note: yours === "upload" ? t.upload(round.milestone) : yours === "lock" ? t.lock : null });
    }
  }
  return {
    cup: false,
    tag: t.round(round.number, page.roundMilestones.length),
    sub: round.milestone,
    left: round.matches.filter((m) => !played(m)).length + (round.hidden?.toPlay ?? 0),
    cells,
    places,
  };
}

export function RoundHead({ table }: { table: LeagueTable | null }) {
  return (
    <div className="flex flex-col items-center justify-end gap-1 bg-round/10 px-2 pt-3.5 pb-3">
      {table && (
        <>
          <span className="flex items-baseline gap-2 font-heading text-xl leading-[0.9] whitespace-nowrap">
            <span className="text-round-ink">{table.sub}</span>
            <span className={table.left ? "text-warning" : "text-green"}>{table.left ? t.toPlay(table.left) : table.cup ? t.done : t.allPlayed}</span>
          </span>
          <span className={cn("flex h-5.5 items-center gap-1 rounded-sm px-2 font-heading text-lg leading-5.5 whitespace-nowrap", table.cup ? "bg-yellow text-ink" : "bg-round text-white")}>
            {table.cup && <PixelIcon name="cup" className="size-3.5" />}
            {table.tag}
          </span>
        </>
      )}
    </div>
  );
}

export function RoundChip({ number, cell, name, compact }: { number: number; cell: RoundCell | undefined; name: string; compact?: boolean }) {
  if (!cell) return null;
  if (cell.kind === "bye") return <span className="font-heading text-xl text-muted-foreground">{t.bye}</span>;
  if (cell.kind === "champion")
    return (
      <span className="flex items-center gap-1.5 rounded-md border-3 border-cup-rim bg-cup-fill px-2 font-heading text-xl whitespace-nowrap text-yellow">
        <PixelIcon name="cup" className="size-4" />
        {!compact && t.champion}
      </span>
    );
  if (cell.kind === "hidden")
    return (
      <span title={cell.note ?? t.hidden} className="flex min-w-0 items-center gap-1.5 font-heading text-xl whitespace-nowrap text-faint">
        <span className="text-base">{t.vs}</span>
        <span className="grid size-5.5 flex-none place-items-center rounded-[5px] border-2 border-dashed border-cell-hi text-base">?</span>
        {cell.note && !compact && <span className="truncate text-lg text-subtle">{cell.note}</span>}
      </span>
    );
  const body = (
    <>
      <span aria-hidden="true" className="text-base text-faint">
        {t.vs}
      </span>
      <PlayerBadge name={cell.opponent} colour={playerColour(cell.opponent)} size="cell" />
      {!compact && (
        <span aria-hidden="true" className="min-w-0 truncate text-foreground">
          {cell.opponent}
        </span>
      )}
      <span
        aria-hidden="true"
        className={cn(
          "ml-auto flex-none pl-1 tabular-nums",
          cell.score === null ? "rounded-[3px] bg-round px-1 text-sm leading-5 text-white" : cell.live ? "text-warning" : cell.won ? "text-green" : cell.won === false ? "text-destructive" : "text-foreground",
        )}
      >
        {cell.score ?? t.vs}
      </span>
    </>
  );
  const label = t.matchLabel(name, cell.opponent, cell.score, cell.live);
  const frame = cn("flex min-h-10 min-w-0 items-center gap-1.5 rounded-md px-1.5 font-heading text-xl", !compact && "w-full");
  if (!cell.match)
    return (
      <span role="group" aria-label={label} className={frame}>
        {body}
      </span>
    );
  return (
    <Link
      to="/series/$number/league/matches/$id"
      params={{ number: String(number), id: cell.match }}
      aria-label={label}
      className={cn(frame, "outline-none hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50")}
    >
      {body}
    </Link>
  );
}

export function PlaceLine({ place }: { place: { place: number; points: number } | undefined }) {
  const line = "h-4.5 font-heading text-lg leading-none whitespace-nowrap text-muted-foreground sm:h-5 sm:text-xl";
  if (!place) return <span aria-hidden="true" className={line} />;
  return (
    <span className={line}>
      <span className={place.place === 1 ? "text-yellow" : "text-subtle"}>{t.place(place.place)}</span> · {t.points(place.points)}
    </span>
  );
}

export function FullLeague({ number, cup }: { number: number; cup: boolean }) {
  return (
    <Link
      to="/series/$number/league"
      params={{ number: String(number) }}
      search={cup ? { view: "cup" } : {}}
      className="-my-2.5 flex min-h-11 items-center gap-1.5 font-heading text-[1.375rem] text-primary decoration-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {t.fullLeague}
      <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  );
}
