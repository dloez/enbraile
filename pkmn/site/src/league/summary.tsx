import { Link } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";
import { League, LEAGUE_CARD } from "@/components/page-frames";
import { PixelIcon } from "@/components/pixel-icon";
import { PLAYER_FILL, PlayerBadge, playerColour } from "@/components/player-badge";
import { cupNow, seedOf } from "@/league/cup";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import { type LeagueCup, type LeaguePage, type LeagueRound, leaguePage, played, winnerOf } from "../../shared/league";

const t = messages({
  en: {
    standings: "Standings",
    finalStandings: "Final standings",
    roundsOf: (open: number, all: number) => `${open} of ${all} rounds`,
    points: (n: number) => `${n} pts`,
    you: "You",
    podium: (place: number, name: string, points: number, wins: number, losses: number) => `${place}. ${name}, ${points} points, ${wins}–${losses}`,
    round: (n: number) => `Round ${n}`,
    toPlay: (n: number) => `${n} to play`,
    allPlayed: "All played",
    vs: "VS",
    playing: "Playing",
    cup: "Cup",
    done: "Done",
    bracket: "Bracket",
    champion: "Champion",
    lockToSeeAll: "Lock your round team to see the pairs",
    waiting: (milestone: string) => `Reach ${milestone} and upload it`,
    hiddenPairs: (n: number) => (n === 1 ? "Shows once both lock" : `${n} pairs show once both lock`),
    hidden: "Hidden pair",
    matchLabel: (a: string, b: string, score: string | null, live: boolean) => `${a} vs ${b}, ${score ?? "to play"}${live ? ", playing" : ""}`,
  },
  es: {
    standings: "Clasificación",
    finalStandings: "Clasificación final",
    roundsOf: (open: number, all: number) => `${open} de ${all} rondas`,
    points: (n: number) => `${n} pts`,
    you: "Tú",
    podium: (place: number, name: string, points: number, wins: number, losses: number) => `${place}. ${name}, ${points} puntos, ${wins}–${losses}`,
    round: (n: number) => `Ronda ${n}`,
    toPlay: (n: number) => `${n} por jugar`,
    allPlayed: "Todo jugado",
    vs: "VS",
    playing: "En juego",
    cup: "Copa",
    done: "Terminada",
    bracket: "Cuadro",
    champion: "Campeón",
    lockToSeeAll: "Bloquea tu equipo de ronda para ver las parejas",
    waiting: (milestone: string) => `Llega a ${milestone} y súbela`,
    hiddenPairs: (n: number) => (n === 1 ? "Se ve cuando ambos bloqueen" : `${n} parejas se ven cuando bloqueen`),
    hidden: "Pareja oculta",
    matchLabel: (a: string, b: string, score: string | null, live: boolean) => `${a} contra ${b}, ${score ?? "por jugar"}${live ? ", en juego" : ""}`,
  },
});

const card = cn(LEAGUE_CARD, "flex flex-col gap-2.5 overflow-hidden border-3 bg-card px-4 pt-3.5 sm:px-5 sm:pt-4");

type NameOf = (id: string) => string;

export function LeagueSummary({ number, rounds }: { number: number; rounds: boolean }) {
  const { data: session } = authClient.useSession();
  const [league, setLeague] = useState<LeaguePage | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLeague(null);
    setFailed(false);
    if (rounds) api(`/series/${number}/league`, leaguePage).then(setLeague, () => setFailed(true));
  }, [number, rounds]);

  if (!rounds || failed) return null;
  if (!league) return <League number={number} />;
  if (league.roundMilestones.length === 0) return null;
  const names = new Map(league.players.map((p) => [p.id, p.name]));
  const nameOf = (id: string) => names.get(id) ?? "?";
  const me = session?.user.id ?? null;
  const current = league.rounds.at(-1);

  return (
    <League number={number}>
      <Podium league={league} me={me} nameOf={nameOf} />
      {league.cup ? (
        <CupCard number={number} cup={league.cup} me={me} nameOf={nameOf} />
      ) : current ? (
        <RoundCard number={number} round={current} me={me} nameOf={nameOf} />
      ) : (
        <div aria-hidden="true" className={cn(card, "border-dashed")} />
      )}
    </League>
  );
}

const STEP = [
  { order: "order-2", block: "h-24 border-yellow bg-cup-fill text-yellow sm:h-30" },
  { order: "order-1", block: "h-16 border-cell-hi bg-cell text-subtle sm:h-20" },
  { order: "order-3", block: "h-11 border-border bg-box text-muted-foreground sm:h-13" },
] as const;

function Podium({ league, me, nameOf }: { league: LeaguePage; me: string | null; nameOf: NameOf }) {
  const total = league.roundMilestones.length;
  const open = league.rounds.length;
  return (
    <div className={cn(card, "gap-0 pb-0")}>
      <div className="flex flex-wrap items-baseline gap-x-2.5">
        <h3 className="m-0 font-heading text-[1.625rem] font-normal">{league.cup ? t.finalStandings : t.standings}</h3>
        {!league.cup && <span className="font-heading text-xl text-muted-foreground">{t.roundsOf(open, total)}</span>}
      </div>
      <ol className="m-0 flex min-h-0 flex-1 list-none items-end gap-2 p-0 sm:gap-3">
        {league.standings.slice(0, STEP.length).map((row, index) => {
          const name = nameOf(row.player);
          const step = STEP[index]!;
          const first = index === 0;
          return (
            <li key={row.player} aria-label={t.podium(row.place, name, row.points, row.wins, row.losses)} className={cn("flex min-w-0 flex-1 flex-col items-center", step.order)}>
              <span aria-hidden="true" className="flex w-full min-w-0 flex-col items-center gap-1 pb-2">
                {first && <PixelIcon name="cup" className="mb-2 size-6 animate-track-bob text-yellow motion-reduce:animate-none" />}
                <PlayerBadge name={name} colour={playerColour(name)} size="lg" />
                <span className={cn("max-w-full truncate font-heading text-2xl leading-none sm:text-[1.75rem]", first && "text-yellow")}>{name}</span>
                <span className="flex items-center gap-1.5 font-heading text-lg leading-none whitespace-nowrap text-muted-foreground sm:text-xl">
                  {row.player === me && <span className="rounded-sm bg-yellow px-1 text-base text-ink">{t.you}</span>}
                  {t.points(row.points)}
                  <span className="text-faint">
                    {row.wins}–{row.losses}
                  </span>
                </span>
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "grid w-full place-items-start justify-center rounded-t-lg border-3 border-b-0 pt-1 font-heading text-4xl shadow-[inset_0_5px_0_var(--face)] sm:text-5xl",
                  step.block,
                )}
              >
                {row.place}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function RoundCard({ number, round, me, nameOf }: { number: number; round: LeagueRound; me: string | null; nameOf: NameOf }) {
  const left = round.matches.filter((m) => !played(m)).length + (round.hidden?.toPlay ?? 0);
  const hiddenNote = round.hidden
    ? round.hidden.yours === "upload"
      ? t.waiting(round.milestone)
      : round.hidden.yours === "lock"
        ? t.lockToSeeAll
        : t.hiddenPairs(round.hidden.pairs)
    : null;
  return (
    <div className={cn(card, "border-primary pb-4 sm:pb-5")}>
      <div className="flex flex-wrap items-baseline gap-x-2.5">
        <h3 className="m-0 font-heading text-[1.625rem] font-normal">{t.round(round.number)}</h3>
        <span className="font-heading text-xl text-muted-foreground">{round.milestone}</span>
        <span className={cn("font-heading text-xl", left ? "text-warning" : "text-green")}>{left ? t.toPlay(left) : t.allPlayed}</span>
      </div>
      <Duels>
        {round.matches.map((match) => {
          const done = played(match);
          return (
            <Duel
              key={match.id}
              number={number}
              match={match.id}
              a={{ id: match.a, name: nameOf(match.a) }}
              b={{ id: match.b, name: nameOf(match.b) }}
              winner={winnerOf(match)}
              score={done ? `${match.gamesA}–${match.gamesB}` : null}
              live={false}
              mine={match.a === me || match.b === me}
            />
          );
        })}
        {Array.from({ length: round.hidden?.pairs ?? 0 }, (_, index) => (
          <Mystery key={index} note={index === 0 ? hiddenNote : null} />
        ))}
      </Duels>
    </div>
  );
}

function CupCard({ number, cup, me, nameOf }: { number: number; cup: LeagueCup; me: string | null; nameOf: NameOf }) {
  const { stage, slots } = cupNow(cup);
  const left = slots.filter((slot) => slot.gamesA === null).length;
  const champion = cup.champion ? nameOf(cup.champion) : null;
  return (
    <div className={cn(card, "border-yellow pb-4 sm:pb-5")}>
      <div className="flex flex-wrap items-baseline gap-x-2 sm:gap-x-2.5">
        <PixelIcon name="cup" className="size-4.5 self-center text-yellow sm:size-5" />
        <h3 className="m-0 font-heading text-2xl font-normal sm:text-[1.625rem]">{t.cup}</h3>
        <span className="font-heading text-xl text-muted-foreground">{stage}</span>
        <span className={cn("font-heading text-xl", left ? "text-warning" : "text-green")}>{left ? t.toPlay(left) : t.done}</span>
        <Link
          to="/series/$number/league"
          params={{ number: String(number) }}
          search={{ view: "cup" }}
          className="-my-2.5 ml-auto flex min-h-11 items-center font-heading text-xl text-primary decoration-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {t.bracket}
        </Link>
      </div>
      {champion && (
        <div className="flex min-h-15 flex-none items-center gap-3 rounded-xl border-3 border-cup-rim bg-cup-fill px-3 py-2 sm:min-h-16 sm:gap-3.5 sm:px-4">
          <PlayerBadge name={champion} colour={playerColour(champion)} size="sm" />
          <span className="flex flex-col leading-none">
            <span className="font-heading text-[1.0625rem] text-yellow sm:text-lg">{t.champion}</span>
            <span className="font-heading text-[1.75rem] sm:text-[1.875rem]">{champion}</span>
          </span>
        </div>
      )}
      <Duels>
        {slots.map((slot) => {
          if (!slot.a || !slot.b) return null;
          const done = slot.gamesA !== null;
          const result = { a: slot.a, b: slot.b, gamesA: slot.gamesA, gamesB: slot.gamesB, faintedA: slot.faintedA, faintedB: slot.faintedB };
          return (
            <Duel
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
        })}
      </Duels>
    </div>
  );
}

function Duels({ children }: { children: ReactNode }) {
  return <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">{children}</div>;
}

const duelFrame = "grid max-h-18 min-h-11 flex-1 grid-cols-[6px_minmax(0,1fr)_60px_minmax(0,1fr)_6px] items-center gap-2 overflow-hidden rounded-xl border-3 bg-box sm:grid-cols-[7px_minmax(0,1fr)_68px_minmax(0,1fr)_7px]";

type Side = { id: string; name: string; seed?: number | null };

function Duel({
  number,
  match,
  a,
  b,
  winner,
  score,
  live,
  mine,
}: {
  number: number;
  match: string | null;
  a: Side;
  b: Side;
  winner: string | null;
  score: string | null;
  live: boolean;
  mine: boolean;
}) {
  const lost = (side: Side) => winner !== null && winner !== side.id;
  const bar = (side: Side) => <span aria-hidden="true" className={cn("self-stretch", PLAYER_FILL[playerColour(side.name)], lost(side) && "opacity-30")} />;
  const player = (side: Side, end: boolean) => (
    <span aria-hidden="true" className={cn("flex min-w-0 items-center gap-2", end && "flex-row-reverse", lost(side) && "opacity-55")}>
      <PlayerBadge name={side.name} colour={playerColour(side.name)} size="cell" />
      <span className={cn("truncate font-heading text-[1.375rem] sm:text-[1.4375rem]", winner === side.id && "text-yellow")}>{side.name}</span>
      {side.seed != null && <span className="font-heading text-base text-faint">{side.seed}</span>}
    </span>
  );
  const body = (
    <>
      {bar(a)}
      {player(a, false)}
      <span aria-hidden="true" className="flex flex-col items-center leading-none">
        {score === null ? (
          <span className="-skew-x-12 rounded-sm bg-round px-1.5 py-0.5 font-heading text-lg text-white">{t.vs}</span>
        ) : (
          <span className="font-heading text-2xl">{score}</span>
        )}
        {live && <span className="font-heading text-[0.8125rem] whitespace-nowrap text-warning sm:text-sm">{t.playing}</span>}
      </span>
      {player(b, true)}
      {bar(b)}
    </>
  );
  const label = t.matchLabel(a.name, b.name, score, live);
  const frame = cn(duelFrame, score !== null && !live ? "border-solid" : "border-dashed", mine ? "border-trophy-rim" : "border-border");
  if (!match)
    return (
      <div role="group" aria-label={label} className={frame}>
        {body}
      </div>
    );
  return (
    <Link
      to="/series/$number/league/matches/$id"
      params={{ number: String(number), id: match }}
      aria-label={label}
      className={cn(frame, "text-foreground outline-none hover:border-primary hover:bg-row-hi focus-visible:ring-3 focus-visible:ring-ring/50")}
    >
      {body}
    </Link>
  );
}

function Mystery({ note }: { note: string | null }) {
  const unknown = <span className="grid size-5.5 flex-none place-items-center rounded-[5px] border-2 border-dashed border-cell-hi font-heading text-base text-faint">?</span>;
  return (
    <div role="group" aria-label={note ?? t.hidden} className={cn(duelFrame, "border-dashed border-border")}>
      <span />
      <span aria-hidden="true" className="flex min-w-0 items-center gap-2">
        {unknown}
        <span className="truncate font-heading text-[1.375rem] text-faint">???</span>
      </span>
      <span aria-hidden="true" className="text-center font-heading text-lg text-faint">
        {t.vs}
      </span>
      <span aria-hidden="true" className="flex min-w-0 flex-row-reverse items-center gap-2">
        {unknown}
        <span className="truncate font-heading text-[1.375rem] text-faint">???</span>
      </span>
      <span />
      {note && <span className="col-span-5 -mt-1.5 truncate px-3 pb-1 text-center font-heading text-base text-subtle">{note}</span>}
    </div>
  );
}
