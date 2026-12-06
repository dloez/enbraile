import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PixelIcon } from "@/components/pixel-icon";
import { Placeholder } from "@/components/placeholder";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Wrapped } from "@/series/wrapped";
import { messages } from "../../shared/i18n";
import type { SeriesPage } from "../../shared/series";
import { type QuizState, quizState } from "../../shared/wrapped";

const t = messages({
  en: {
    join: "Join the live quiz",
    host: "Host the live quiz",
    champion: (name: string, points: number) => `Quiz champion: ${name} · ${points} pts`,
    called: (who: string) => `Called the final: ${who}`,
    nobody: "Nobody called the final",
  },
  es: {
    join: "Unirme al concurso en directo",
    host: "Presentar el concurso en directo",
    champion: (name: string, points: number) => `Campeón del concurso: ${name} · ${points} pts`,
    called: (who: string) => `Acertaron la final: ${who}`,
    nobody: "Nadie acertó la final",
  },
});

export function WrappedEntry({ series, open, pending}: { series: SeriesPage; open: boolean; pending: boolean }) {
  const [state, setState] = useState<QuizState | null | undefined>(undefined);
  useEffect(() => {
    if (open) api(`/series/${series.number}/quiz`, quizState).then(setState, () => setState(null));
  }, [series.number, open]);
  if (pending || (open && state === undefined)) return <Placeholder className="h-11 w-80 rounded-md" />;
  if (!open || !state) return null;
  const live = state.session && state.session.phase !== "final";
  const champion = state.lastRank?.[0];
  if (!state.unlocked && !live && !state.canHost) return null;
  const bet = state.lastBet?.result ? (state.lastBet.called?.length ? t.called(state.lastBet.called.join(", ")) : t.nobody) : null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      {state.unlocked && <Wrapped number={series.number} name={series.name} />}
      {(live || state.canHost) && (
        <Link to="/series/$number/quiz" params={{ number: String(series.number) }} className={cn(buttonVariants({ variant: live ? "go" : "default" }), "gap-2 text-xl")}>
          {live ? (
            <span className="relative flex size-2.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-white" />
              <span className="relative size-2.5 rounded-full bg-white" />
            </span>
          ) : (
            <PixelIcon name="people" />
          )}
          {live ? t.join : t.host}
        </Link>
      )}
      {champion && (
          <span className="flex items-center gap-2 font-heading text-xl text-subtle">
            <PlayerBadge name={champion.name} colour={playerColour(champion.name)} size="xs" />
            {t.champion(champion.name, champion.points)}
          </span>
      )}
      {bet && <span className="font-heading text-xl text-subtle">{bet}</span>}
    </div>
  );
}
