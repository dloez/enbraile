import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { Check, finaleName, Pips } from "@/league/tries";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import type { FinaleRun, LeaguePage, Standing } from "../../shared/league";
import { FIRST_BLOCK_FIGHTS, LEAGUE_FIGHTS, settingText } from "../../shared/series-settings";

const t = messages({
  en: {
    you: "You",
    best: "Best try",
    of: (won: number) => `${won} of ${LEAGUE_FIGHTS}`,
    won: (won: number) => `${won} of ${LEAGUE_FIGHTS} fights won`,
    fell: (won: number, fight: string) => `${won} of ${LEAGUE_FIGHTS} fights won, lost fight ${won + 1} (${fight})`,
    none: "Not entered",
    unknown: "—",
  },
  es: {
    you: "Tú",
    best: "Mejor intento",
    of: (won: number) => `${won} de ${LEAGUE_FIGHTS}`,
    won: (won: number) => `${won} de ${LEAGUE_FIGHTS} combates ganados`,
    fell: (won: number, fight: string) => `${won} de ${LEAGUE_FIGHTS} combates ganados, perdió el combate ${won + 1} (${fight})`,
    none: "Sin entrar",
    unknown: "—",
  },
});

function missing({ parts }: Pick<Standing, "parts">): string {
  return parts?.run === null ? t.unknown : t.none;
}

export function runLabel({ won, fell }: FinaleRun): string {
  return fell ? t.fell(won, settingText.fights[won] ?? "") : t.won(won);
}

export function finaleLabel(row: Pick<Standing, "finale" | "parts">): string {
  return row.finale ? runLabel(row.finale) : missing(row);
}

export function FinaleBest({ run, size }: { run: FinaleRun | null; size: "sm" | "md" }) {
  return <Pips won={run?.won ?? 0} fights={LEAGUE_FIGHTS} checkpoint={FIRST_BLOCK_FIGHTS} size={size} />;
}

const ROW = "sm:grid-cols-[minmax(8rem,12rem)_minmax(0,1fr)_6rem]";

const TRACK = "grid grid-cols-[repeat(5,minmax(0,1fr))_0.25rem_repeat(3,minmax(0,1fr))] gap-1 sm:gap-1.5 [&>:nth-child(6)]:col-start-7";

export function FinaleView({ league, me, nameOf }: { league: LeaguePage; me: string | null; nameOf: (id: string) => string }) {
  const rows = [...league.standings].sort((x, y) => (y.finale?.won ?? -1) - (x.finale?.won ?? -1));
  return (
    <section aria-labelledby="finale-title" className="flex flex-col gap-3">
      <h2 id="finale-title" className="m-0 font-heading text-[2.5rem] leading-none font-normal sm:text-5xl">
        {finaleName(league.scored)}
      </h2>
      <div className="flex flex-col">
        <div aria-hidden="true" className={cn("hidden items-end gap-4 px-1 pb-2 font-heading text-lg leading-none text-subtle lg:grid", ROW)}>
          <span />
          <span className={TRACK}>
            {settingText.fights.map((fight, at) => (
              <span key={fight} className="self-end text-center">
                {at + 1}. {fight}
              </span>
            ))}
          </span>
          <span className="text-right">{t.best}</span>
        </div>
        {rows.map((row) => {
          const { player, finale } = row;
          const name = nameOf(player);
          return (
            <div key={player} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-t-2 border-border/60 px-1 py-3 sm:gap-4 sm:py-3.5", ROW, player === me && "bg-yellow/6")}>
              <span className="flex min-w-0 items-center gap-2.5">
                <PlayerBadge name={name} colour={playerColour(name)} size="sm" />
                <span className="truncate font-heading text-[1.625rem] leading-none sm:text-[1.75rem]">{name}</span>
                {player === me && <span className="rounded-sm bg-yellow px-1.5 font-heading text-sm text-ink sm:text-base">{t.you}</span>}
              </span>
              <span aria-hidden="true" className={cn(TRACK, "col-span-2 row-start-2 sm:col-span-1 sm:col-start-2 sm:row-start-1")}>
                {settingText.fights.map((fight, at) => {
                  const cleared = finale !== null && at < finale.won;
                  const fell = finale !== null && finale.fell && at === finale.won;
                  const last = at === LEAGUE_FIGHTS - 1;
                  return (
                    <span
                      key={fight}
                      title={`${at + 1}. ${fight}`}
                      className={cn(
                        "grid h-9 place-items-center rounded-md border-3 font-heading text-lg leading-none sm:h-11 sm:text-xl",
                        cleared
                          ? cn("border-ink shadow-[inset_0_-5px_0_var(--edge)]", last ? "bg-yellow text-ink" : "bg-cyan text-white")
                          : fell
                            ? "border-dashed border-destructive text-destructive"
                            : "border-cell bg-ink/30 text-faint",
                      )}
                    >
                      {cleared ? last ? <PixelIcon name="trophy" className="size-5 sm:size-6" /> : <Check /> : fell ? "✕" : at + 1}
                    </span>
                  );
                })}
              </span>
              <span className="text-right font-heading text-lg whitespace-nowrap text-muted-foreground sm:text-xl">
                <span aria-hidden="true">{finale ? t.of(finale.won) : missing(row)}</span>
                <span className="sr-only">{finaleLabel(row)}</span>
              </span>
            </div>
          );
        })}
      </div>
      <ol aria-hidden="true" className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 font-heading text-lg leading-none text-subtle lg:hidden">
        {settingText.fights.map((fight, at) => (
          <li key={fight}>
            {at + 1}. {fight}
          </li>
        ))}
      </ol>
    </section>
  );
}
