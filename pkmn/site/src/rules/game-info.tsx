import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { bandInk } from "@/rules/band";
import type { Entry } from "@/rules/sidebar";
import { t } from "@/rules/text";
import { type Stop } from "@/series/badge-case";
import { badgeSet } from "@/series/badge-sets";
import { RouteMap } from "@/series/route-map";
import { zBuild } from "../../shared/games";
import { locale } from "../../shared/i18n";
import type { SeriesRulesPage } from "../../shared/series-rules";
import { gimmickApplies, SHOWDOWN_CLAUSES, SHOWDOWN_TEAM } from "../../shared/showdown";

const g = t.game;

const BUILD = /-(v[0-9.]+)$/;

function size(bytes: number): string {
  return `${Math.round(bytes / 1_000_000).toLocaleString(locale)} MB`;
}

const BOXES = { base: g.base, battles: g.battles, changes: g.changes, milestones: g.milestones } as const;

type BoxId = keyof typeof BOXES;

function gameBoxes({ game, milestones }: SeriesRulesPage): BoxId[] {
  const shown: Record<BoxId, boolean> = { base: game !== null, battles: true, changes: game !== null && zBuild(game.build), milestones: milestones.length > 0 };
  return (Object.keys(BOXES) as BoxId[]).filter((id) => shown[id]);
}

export const gameEntries = (page: SeriesRulesPage): Entry[] => gameBoxes(page).map((id) => ({ id: `game-${id}`, text: BOXES[id], level: 2 }));

function Box({ id, children, className }: { id: BoxId; children: ReactNode; className?: string }) {
  return (
    <section id={`game-${id}`} aria-labelledby={`game-${id}-title`} className={cn("flex min-w-0 scroll-mt-4 flex-col gap-3 rounded-2xl border-3 bg-card px-4.5 py-4.5 sm:px-6 sm:py-5.5", className)}>
      <h3 id={`game-${id}-title`} className={cn("m-0 font-heading text-3xl font-normal", bandInk)}>{BOXES[id]}</h3>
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
  const stops: Stop[] = page.milestones.map((m) => ({ ...m, round: m.mark === "round" ? ++round : 0 }));
  const boxes = gameBoxes(page);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {game && (
        <Box id="base">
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
      <Box id="battles">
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
      {boxes.includes("changes") && (
        <Box id="changes" className="lg:col-span-2">
          <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-base leading-relaxed marker:text-muted-foreground sm:text-lg">
            {g.z.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </Box>
      )}
      {boxes.includes("milestones") && (
        <Box id="milestones" className="lg:col-span-2">
          <div data-copy={stops.map((stop) => (stop.round > 0 ? `${stop.name} (${g.round(stop.round)})` : stop.name)).join(" → ")}>
            <RouteMap stops={stops} set={badgeSet(game?.name ?? null)} travellers={[]} followed={null} me={null} milestone={null} />
          </div>
          {boxes.includes("changes") && <p className="m-0 text-base leading-relaxed sm:text-lg">{g.parallel}</p>}
        </Box>
      )}
    </div>
  );
}
