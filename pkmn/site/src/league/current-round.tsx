import { PlayerBadge, playerColour } from "@/components/player-badge";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import { type LeagueRound, played, winnerOf } from "../../shared/league";

const t = messages({
  en: {
    round: (n: number) => `Round ${n}`,
    toPlay: (n: number) => `${n} to play`,
    allPlayed: "All played",
    vs: "vs",
    lockToSeeAll: "Lock your round team to see this round's pairs",
    waiting: (milestone: string) => `Reach ${milestone} and upload its snapshot to get your team`,
    hiddenPairs: (n: number) => (n === 1 ? "1 pair shows once both its players lock" : `${n} pairs show once both their players lock`),
    matchLabel: (a: string, b: string, score: string | null) => `${a} vs ${b}, ${score ?? "to play"}`,
  },
  es: {
    round: (n: number) => `Ronda ${n}`,
    toPlay: (n: number) => `${n} por jugar`,
    allPlayed: "Todo jugado",
    vs: "vs",
    lockToSeeAll: "Bloquea tu equipo de ronda para ver las parejas de esta ronda",
    waiting: (milestone: string) => `Llega a ${milestone} y sube su captura para tener tu equipo`,
    hiddenPairs: (n: number) => (n === 1 ? "1 pareja se ve cuando sus dos jugadores bloqueen" : `${n} parejas se ven cuando sus dos jugadores bloqueen`),
    matchLabel: (a: string, b: string, score: string | null) => `${a} contra ${b}, ${score ?? "por jugar"}`,
  },
});

export function CurrentRound({ round, me, nameOf }: { round: LeagueRound; me: string | null; nameOf: (id: string) => string }) {
  const left = round.matches.filter((m) => !played(m)).length + (round.hidden?.toPlay ?? 0);
  return (
    <div className="flex flex-col gap-2.5 rounded-[18px] border-3 border-primary bg-card px-4 pt-3.5 pb-4 sm:px-5 sm:pt-4 sm:pb-5">
      <div className="flex flex-wrap items-baseline gap-x-2.5">
        <h3 className="m-0 font-heading text-[1.625rem] font-normal">{t.round(round.number)}</h3>
        <span className="font-heading text-xl text-muted-foreground">{round.milestone}</span>
        <span className={cn("font-heading text-xl", left ? "text-warning" : "text-green")}>{left ? t.toPlay(left) : t.allPlayed}</span>
      </div>
      {round.matches.map((match) => {
        const done = played(match);
        const winner = winnerOf(match);
        const a = nameOf(match.a);
        const b = nameOf(match.b);
        const score = done ? `${match.gamesA}–${match.gamesB}` : null;
        return (
          <div
            key={match.id}
            role="group"
            aria-label={t.matchLabel(a, b, score)}
            className={cn(
              "grid min-h-13 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-xl border-3 bg-box px-3",
              done ? "border-solid" : "border-dashed",
              match.a === me || match.b === me ? "border-trophy-rim" : "border-border",
            )}
          >
            <span aria-hidden="true" className={cn("flex min-w-0 items-center gap-2.5", winner && winner !== match.a && "opacity-55")}>
              <PlayerBadge name={a} colour={playerColour(a)} size="cell" />
              <span className={cn("truncate font-heading text-[1.4375rem]", winner === match.a && "text-yellow")}>{a}</span>
            </span>
            <span aria-hidden="true" className={cn("text-center font-heading", done ? "text-[1.4375rem]" : "text-[1.1875rem] text-faint")}>
              {score ?? t.vs}
            </span>
            <span aria-hidden="true" className={cn("flex min-w-0 items-center justify-end gap-2.5", winner && winner !== match.b && "opacity-55")}>
              <span className={cn("truncate font-heading text-[1.4375rem]", winner === match.b && "text-yellow")}>{b}</span>
              <PlayerBadge name={b} colour={playerColour(b)} size="cell" />
            </span>
          </div>
        );
      })}
      {round.hidden && (
        <p className="m-0 rounded-xl border-3 border-dashed bg-box px-3 py-2.5 font-heading text-lg text-subtle">
          {round.hidden.yours === "upload" ? t.waiting(round.milestone) : round.hidden.yours === "lock" ? t.lockToSeeAll : t.hiddenPairs(round.hidden.pairs)}
        </p>
      )}
    </div>
  );
}
