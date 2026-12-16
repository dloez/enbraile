import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { t } from "@/rules/text";
import { zBuild } from "../../shared/games";
import { locale } from "../../shared/i18n";
import type { SeriesRulesPage } from "../../shared/series-rules";
import { gimmickApplies, SHOWDOWN_CLAUSES, SHOWDOWN_TEAM } from "../../shared/showdown";

const g = t.game;

const BUILD = /-(v[0-9.]+)$/;

function size(bytes: number): string {
  return `${Math.round(bytes / 1_000_000).toLocaleString(locale)} MB`;
}

function Box({ id, title, children, className }: { id: string; title: string; children: ReactNode; className?: string }) {
  return (
    <section id={`game-${id}`} aria-labelledby={`game-${id}-title`} className={cn("flex min-w-0 scroll-mt-4 flex-col gap-3 rounded-2xl border-3 bg-card px-4.5 py-4.5 sm:px-6 sm:py-5.5", className)}>
      <h3 id={`game-${id}-title`} className="m-0 font-heading text-3xl font-normal text-primary">{title}</h3>
      {children}
    </section>
  );
}

function Facts({ rows }: { rows: ([string, string] | null)[] }) {
  return (
    <dl className="m-0">
      {rows.flatMap((row) => (row ? [row] : [])).map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-4 border-t-2 border-cell py-1.5 first:border-t-0">
          <dt className="flex-none text-muted-foreground">{label}</dt>
          <dd className="m-0 text-right font-bold text-white">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function GameInfo({ page }: { page: SeriesRulesPage }) {
  const { game, showdown } = page;
  const version = game?.build ? BUILD.exec(game.build)?.[1] : undefined;
  const yes = (on: boolean) => (on ? g.yes : g.no);
  let round = 0;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {game && (
        <Box id="base" title={g.base}>
          <Facts
            rows={[
              [g.base, version && !game.name.includes(version) ? `${game.name} ${version}` : game.name],
              game.packageVersion === null ? null : [g.package, g.packageValue(game.packageVersion)],
              game.gen === null ? null : [g.gen, g.genValue(game.gen)],
              zBuild(game.build) ? [g.difficulty, "Normal"] : null,
              game.fileSize === null ? null : [g.download, size(game.fileSize)],
            ]}
          />
        </Box>
      )}
      <Box id="battles" title={g.battles}>
        <Facts
          rows={[
            [g.where, g.whereValue],
            [g.format, g.formatValue(showdown.gen, showdown.gameType === "doubles")],
            [g.level, String(page.battleLevel)],
            [g.brought, g.broughtValue(showdown.brought ?? SHOWDOWN_TEAM)],
            [g.clauses, SHOWDOWN_CLAUSES.filter((clause) => showdown.clauses[clause]).map((clause) => g.clause[clause]).join(", ") || g.no],
            gimmickApplies("mega", showdown.gen) ? [g.mega, yes(showdown.gimmicks.mega)] : null,
            gimmickApplies("zMove", showdown.gen) ? [g.zMove, yes(showdown.gimmicks.zMove)] : null,
          ]}
        />
      </Box>
      {game && zBuild(game.build) && (
        <Box id="changes" title={g.changes} className="lg:col-span-2">
          <ul className="m-0 flex max-w-[75ch] list-disc flex-col gap-1.5 pl-5 text-base leading-relaxed marker:text-muted-foreground sm:text-lg">
            {g.z.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </Box>
      )}
      {page.milestones.length > 0 && (
        <Box id="milestones" title={g.milestones} className="lg:col-span-2">
          {page.milestones.some((m) => m.mark === "round") && <p className="m-0 text-muted-foreground">{g.milestonesNote}</p>}
          <ol className="m-0 flex list-none flex-wrap gap-2 p-0">
            {page.milestones.filter((m) => m.roundGymId === null).map((m) => {
              const tag = m.mark === "round" ? g.round(++round) : m.mark === "league" && !(game && zBuild(game.build)) ? g.league : m.mark === "tournament" ? g.cup : null;
              return (
                <li key={m.id} className="flex min-h-14 flex-col justify-center rounded-lg bg-cell px-3 py-1.5">
                  <span className="font-bold text-white">{m.name}</span>
                  {tag && <span className={cn("font-heading text-lg leading-tight", m.mark === "round" ? "text-round-ink" : "text-yellow")}>{tag}</span>}
                </li>
              );
            })}
          </ol>
        </Box>
      )}
    </div>
  );
}
