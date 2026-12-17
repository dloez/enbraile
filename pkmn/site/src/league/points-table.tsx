import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { pointsText } from "@/lib/records";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import type { Trainer } from "../../shared/series";

const t = messages({
  en: { title: "Points", trainer: "Trainer", place: "Place", game: "Game", league: "League", tournament: "Tournament", total: "Total", you: "You", champion: "Tournament champion" },
  es: { title: "Puntos", trainer: "Entrenador", place: "Puesto", game: "Juego", league: "Liga", tournament: "Torneo", total: "Total", you: "Tú", champion: "Campeón del torneo" },
});

const cell = "px-1.5 py-2 text-right whitespace-nowrap tabular-nums sm:px-4";

const link = "decoration-2 underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50";

type Props = { number: number; trainers: Trainer[]; me: string | null; linked: boolean; champion: string | null };

export function PointsTable({ number, trainers, me, linked, champion }: Props) {
  const to = (view: "league" | "tournament", children: ReactNode, head = false) =>
    linked ? (
      <Link
        to="/series/$number/league"
        params={{ number: String(number) }}
        search={view === "tournament" ? { view } : {}}
        tabIndex={head ? undefined : -1}
        className={cn(link, "-my-2 inline-flex min-h-11 min-w-8 items-center justify-end rounded-md", head && "text-primary")}
      >
        {children}
      </Link>
    ) : (
      children
    );
  const rows = trainers
    .flatMap(({ id, name, points }) => (points ? [{ id, name, points }] : []))
    .toSorted((a, b) => a.points.place - b.points.place || a.name.localeCompare(b.name));
  return (
    <section aria-labelledby="points-title" className="mb-4 flex flex-col gap-3 sm:mb-5.5 sm:gap-3.5">
      <h2 id="points-title" className="m-0 font-heading text-[2.125rem] font-normal sm:text-4xl">
        {t.title}
      </h2>
      <div className="overflow-hidden rounded-2xl border-3 bg-card">
        <table className="w-full border-collapse font-heading text-xl leading-none sm:text-2xl">
          <thead className="bg-box text-base text-subtle sm:text-xl">
            <tr className="border-b-3">
              <th scope="col">
                <span className="block w-10 sm:w-22">
                  <span className="sr-only">{t.place}</span>
                </span>
              </th>
              <th scope="col" className="py-2.5 text-left font-normal">
                {t.trainer}
              </th>
              {[
                { label: t.game, content: t.game },
                { label: t.league, content: to("league", t.league, true) },
                { label: t.tournament, content: to(
                    "tournament",
                    <>
                      <PixelIcon name="trophy" className="size-5 sm:hidden" />
                      <span className="max-sm:sr-only">{t.tournament}</span>
                    </>,
                    true,
                  ) },
                { label: t.total, content: t.total },
              ].map(({ label, content }) => (
                <th key={label} scope="col" className={cn(cell, "font-normal", label === t.total && "text-yellow")}>
                  <span className="inline-block sm:w-22">{content}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id, name, points }) => {
              const first = points.place === 1;
              return (
                <tr key={id} className={cn("border-b-3 last:border-b-0", id === me && "bg-yellow/6")}>
                  <td className={cn("text-center text-2xl sm:text-4xl", first ? "text-yellow" : "text-faint")}>{points.place}</td>
                  <th scope="row" className="w-full max-w-0 py-1 text-left font-normal">
                    <span className="flex items-center gap-2 sm:gap-3">
                      <Link
                        to="/players/$player"
                        params={{ player: id }}
                        className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg pl-1 decoration-3 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 sm:gap-3"
                      >
                        <PlayerBadge name={name} colour={playerColour(name)} size="xs" />
                        <span className="truncate pb-0.5 text-[1.375rem] sm:text-[1.75rem]">{name}</span>
                      </Link>
                      {id === me && <span className="flex-none rounded-sm bg-yellow px-1.5 text-base leading-5.5 text-ink max-sm:sr-only">{t.you}</span>}
                    </span>
                  </th>
                  <td className={cn(cell, "text-muted-foreground")}>{points.run === null ? "—" : pointsText(points.run)}</td>
                  <td className={cn(cell, "text-muted-foreground")}>{to("league", pointsText(points.league))}</td>
                  <td className={cn(cell, "text-muted-foreground")}>{to(
                      "tournament",
                      points.tournament !== null ? (
                        pointsText(points.tournament)
                      ) : id === champion ? (
                        <span title={t.champion} className="flex text-yellow">
                          <PixelIcon name="trophy" className="size-6 sm:size-7" />
                          <span className="sr-only">{t.champion}</span>
                        </span>
                      ) : (
                        "—"
                      ),
                    )}
                  </td>
                  <td className={cn(cell, "text-[1.375rem] sm:text-[2rem]", first ? "text-yellow" : "text-foreground")}>{pointsText(points.total)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
