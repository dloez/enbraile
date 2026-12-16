import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { buttonClass } from "@/components/controls";
import { Pencil } from "lucide-react";
import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { TrainerAdmin } from "@/components/trainer-admin";
import { SnapshotDownload } from "./snapshot-download";
import { setAt } from "@/lib/admin-format";
import { playTime, pointsText, syncedAgo } from "@/lib/records";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import type { Trainer } from "../../shared/series";

const t = messages({
  en: {
    you: "You",
    trainer: "Trainer",
    start: "Start",
    round: (n: number) => `Round ${n}`,
    notStarted: "Not started",
    cupPc: "Cup PC submitted",
    cupPcAt: (at: string) => `PC for the cup submitted ${at}`,
    lives: (left: number, start: number | null) => (start === null ? `Lives · ${left}` : `Lives · ${left} of ${start}`),
    race: (name: string, at: string, snapshots: string) => `${name} at ${at}; snapshots: ${snapshots}`,
    none: "none",
    pc: "Pokémon",
    teams: "Teams",
    points: "Points",
    run: (points: string) => `Run ${points}`,
    battles: (points: string) => `Battles ${points}`,
    fainted: "Fainted",
    journey: "Time",
    openPc: (name: string, milestone: string) => `Open ${name}'s PC at ${milestone}`,
    openLivePc: (name: string) => `Open ${name}'s live PC`,
    openTeams: (name: string) => `Open ${name}'s teams`,
    fallenOf: (name: string) => `${name}'s fallen`,
    journeyOf: (name: string) => `${name}'s journey`,
    shownAt: (milestone: string) => `Snapshot: ${milestone}`,
    uploadFor: (name: string) => `Upload a snapshot for ${name}`,
    edit: (name: string) => `Edit ${name}`,
  },
  es: {
    you: "Tú",
    trainer: "Entrenador",
    start: "Salida",
    round: (n: number) => `Ronda ${n}`,
    notStarted: "Sin empezar",
    cupPc: "PC de copa enviado",
    cupPcAt: (at: string) => `PC para la copa enviado el ${at}`,
    lives: (left: number, start: number | null) => (start === null ? `Vidas · ${left}` : `Vidas · ${left} de ${start}`),
    race: (name: string, at: string, snapshots: string) => `${name} en ${at}; capturas: ${snapshots}`,
    none: "ninguna",
    pc: "Pokémon",
    teams: "Equipos",
    points: "Puntos",
    run: (points: string) => `Partida ${points}`,
    battles: (points: string) => `Combates ${points}`,
    fainted: "Debilitados",
    journey: "Tiempo",
    openPc: (name: string, milestone: string) => `Abrir el PC de ${name} en ${milestone}`,
    openLivePc: (name: string) => `Abrir el PC en directo de ${name}`,
    openTeams: (name: string) => `Abrir los equipos de ${name}`,
    fallenOf: (name: string) => `Caídos de ${name}`,
    journeyOf: (name: string) => `Viaje de ${name}`,
    shownAt: (milestone: string) => `Captura: ${milestone}`,
    uploadFor: (name: string) => `Subir una captura de ${name}`,
    edit: (name: string) => `Editar a ${name}`,
  },
});

export type Stop = { name: string; mark: string; round: number; submitted: string | null };

const standsAt = (stop: Stop, milestone: string | null) => milestone !== null && (stop.name === milestone || stop.submitted === milestone);

export function stopOf(trainer: Trainer, stops: Stop[]): number {
  return trainer.progress ? stops.findIndex((s) => standsAt(s, trainer.progress)) : -1;
}

const COLUMNS = "sm:grid-cols-[minmax(11rem,1fr)_minmax(36rem,3fr)_4rem_4.5rem_5rem_4rem]";

const ADMIN_COLUMNS = "sm:grid-cols-[minmax(11rem,1fr)_minmax(36rem,3fr)_4rem_4.5rem_5rem_4rem_2.75rem]";

const SCORED_COLUMNS = "sm:grid-cols-[minmax(11rem,1fr)_minmax(36rem,3fr)_4rem_4.5rem_5rem_4rem_6.5rem]";

const SCORED_ADMIN_COLUMNS = "sm:grid-cols-[minmax(11rem,1fr)_minmax(36rem,3fr)_4rem_4.5rem_5rem_4rem_6.5rem_2.75rem]";

function columnsOf(admin: boolean, scored: boolean): string {
  return scored ? (admin ? SCORED_ADMIN_COLUMNS : SCORED_COLUMNS) : admin ? ADMIN_COLUMNS : COLUMNS;
}

export type BadgeSet = { dir: string; icons: Record<string, string> };

const BADGE_SETS: Record<string, BadgeSet> = {
  "Pokémon Añil": { dir: "/badges/anil", icons: { "Victory Road": "victory-road.png", "Hall of Fame": "hall-of-fame.png" } },
};

export function badgeSet(game: string | null): BadgeSet | null {
  return BADGE_SETS[(game ?? "").split(" + ")[0]!.trim()] ?? null;
}

function gymOf(stop: Stop): number | null {
  const match = /(\d+)$/.exec(stop.name);
  const n = match ? Number(match[1]) : NaN;
  return stop.mark !== "tournament" && n >= 1 && n <= 8 ? n : null;
}

function shortOf(stop: Stop): string {
  return stop.name
    .split(/[\s-]+/)
    .filter((word) => word.length > 2 || /^\d+$/.test(word))
    .map((word) => (/^\d+$/.test(word) ? word : word.charAt(0).toUpperCase()))
    .join("");
}

function Emblem({ stop, set, reached, here }: { stop: Stop; set: BadgeSet | null; reached: boolean; here: boolean }) {
  const gym = gymOf(stop);
  const dim = !reached && "opacity-25 grayscale";
  const bob = here && "animate-track-bob motion-reduce:animate-none";
  if (stop.mark === "tournament") return <PixelIcon name="cup" className={cn("size-6 text-yellow drop-shadow-[0_2px_0_var(--ink)] sm:size-8", dim, bob)} />;
  const icon = set?.icons[stop.name];
  if (icon)
    return <img src={`${set.dir}/${icon}`} alt="" draggable={false} className={cn("size-7 object-contain [image-rendering:pixelated] sm:size-10", dim, bob)} />;
  if (gym !== null && set)
    return (
      <img
        src={`${set.dir}/${gym}.png`}
        alt=""
        draggable={false}
        className={cn("size-6 object-contain drop-shadow-[0_2px_0_var(--ink)] sm:size-9", dim, bob)}
      />
    );
  return (
    <span
      className={cn(
        "grid h-6 min-w-7 place-items-center rounded-md border-2 px-1 font-heading text-sm leading-none sm:h-7 sm:text-base",
        reached ? "border-ink bg-subtle text-ink" : "border-cell-hi bg-cell text-faint",
      )}
    >
      {gym ?? shortOf(stop)}
    </span>
  );
}

function BadgeStrip({ trainer, stops, set, milestone }: { trainer: Trainer; stops: Stop[]; set: BadgeSet | null; milestone: string | null }) {
  const at = stopOf(trainer, stops);
  return (
    <span
      role="group"
      aria-label={t.race(trainer.name, trainer.progress ?? t.notStarted, trainer.snapshots.map((s) => s.milestone).join(", ") || t.none)}
      className="col-span-2 grid items-stretch sm:col-span-1 sm:self-stretch"
      style={{ gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }}
    >
      {stops.map((stop, index) => (
        <span
          key={stop.name}
          title={stop.name}
          className={cn("grid h-10 place-items-center rounded-md sm:h-auto sm:min-h-13 sm:rounded-none", standsAt(stop, milestone) && "bg-primary/10")}
        >
          <Emblem stop={stop} set={set} reached={index <= at} here={index === at} />
        </span>
      ))}
    </span>
  );
}

export function BadgeHead({ stops, admin, scored, milestone, saved, onPick }: { stops: Stop[]; admin: boolean; scored: boolean; milestone: string | null; saved: Set<string>; onPick: (milestone: string) => void }) {
  const head = "font-heading text-xl leading-none text-subtle";
  return (
    <div aria-hidden="true" className={cn("hidden items-end gap-3 border-b-3 bg-box px-4 pt-3.5 pb-3 sm:grid", columnsOf(admin, scored))}>
      <span className={head}>{t.trainer}</span>
      <span className="grid items-end self-stretch" style={{ gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }}>
        {stops.map((stop) => {
          const picked = standsAt(stop, milestone);
          const pickable = saved.has(stop.name);
          const body = (
            <>
              <span
                className={cn(
                  "text-center font-heading text-lg leading-[0.85] text-balance decoration-2 underline-offset-4",
                  picked ? "text-primary underline" : stop.mark === "tournament" ? "text-yellow" : stop.round ? "text-round-ink" : "text-foreground",
                  pickable && !picked && "underline decoration-faint decoration-dotted group-hover:text-primary group-hover:decoration-primary group-hover:decoration-solid",
                )}
              >
                {stop.mark === "tournament" ? <PixelIcon name="cup" className="mx-auto size-6 text-yellow" /> : stop.name}
              </span>
              <span className="flex h-5 items-center">
                {stop.round > 0 && <span className="rounded-sm bg-round px-1 font-heading text-sm leading-5 whitespace-nowrap text-white">{t.round(stop.round)}</span>}
              </span>
            </>
          );
          const cell = cn("-mt-3.5 -mb-3 flex flex-col items-center justify-end gap-1.5 self-stretch px-0.5 pt-3.5 pb-3", picked && "bg-primary/10");
          return pickable ? (
            <button key={stop.name} type="button" tabIndex={-1} onClick={() => onPick(stop.name)} className={cn(cell, "group cursor-pointer")}>
              {body}
            </button>
          ) : (
            <span key={stop.name} className={cell}>
              {body}
            </span>
          );
        })}
      </span>
      {[t.pc, t.fainted, t.journey, t.teams, ...(scored ? [t.points] : [])].map((label) => (
        <span key={label} className={cn(head, "text-right")}>
          {label}
        </span>
      ))}
      {admin && <span />}
    </div>
  );
}

type Props = {
  seriesNumber: number;
  admin: boolean;
  scored: boolean;
  set: BadgeSet | null;
  trainer: Trainer;
  stops: Stop[];
  you: boolean;
  last: boolean;
  milestone: string | null;
  onPick: (milestone: string) => void;
  onUpload: () => void;
  onChanged: () => void;
};

export function BadgeRow({ seriesNumber, admin, scored, set, trainer, stops, you, last, milestone, onPick, onUpload, onChanged }: Props) {
  const colour = playerColour(trainer.name);
  const shown = milestone ? trainer.snapshots.find((s) => s.milestone === milestone) : trainer.snapshots.at(-1);
  const live = milestone ? null : trainer.live;
  const [editing, setEditing] = useState(false);
  const number = String(seriesNumber);


  return (
    <div className={cn(!last && "border-b-3", you && "bg-yellow/6")}>
      <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-3 pt-2.5 pb-3 sm:min-h-21 sm:py-0 sm:pr-4 sm:pl-4", columnsOf(admin, scored))}>
        <span className="flex min-w-0 items-center gap-2.5 sm:py-1.5">
          <Link
            to="/players/$player"
            params={{ player: trainer.id }}
            className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg decoration-3 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <PlayerBadge name={trainer.name} colour={colour} size="row" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate font-heading text-[1.625rem] leading-none sm:text-[1.75rem]">{trainer.name}</span>
              <span className={cn("hidden truncate font-heading text-lg leading-none sm:block", trainer.progress ? "text-muted-foreground" : "text-faint")}>{trainer.progress ?? t.notStarted}</span>
              {shown?.lives && <Lives lives={shown.lives} className="hidden truncate text-lg leading-none sm:block" />}
              {trainer.live && <Synced at={trainer.live.syncedAt} className="hidden truncate text-lg leading-none sm:block" />}
              {trainer.cupPc && <CupPc at={trainer.cupPc} className="hidden truncate text-lg leading-none sm:block" />}
            </span>
          </Link>
          {you && <span className="flex-none rounded-sm bg-yellow px-1.5 font-heading text-base leading-5.5 text-ink">{t.you}</span>}
        </span>
        <span className="flex flex-col items-end gap-0.5 sm:hidden">
          <span className={cn("font-heading text-xl", trainer.progress ? "text-muted-foreground" : "text-faint")}>{trainer.progress ?? t.notStarted}</span>
          {shown?.lives && <Lives lives={shown.lives} className="text-lg leading-none" />}
          {trainer.live && <Synced at={trainer.live.syncedAt} className="text-lg leading-none" />}
          {trainer.cupPc && <CupPc at={trainer.cupPc} className="text-lg leading-none" />}
        </span>

        <BadgeStrip trainer={trainer} stops={stops} set={set} milestone={milestone ?? shown?.milestone ?? null} />

        <span className={cn("col-span-2 grid gap-2 sm:contents", scored ? "grid-cols-[repeat(4,minmax(0,1fr))_auto]" : "grid-cols-4")}>
          {live ? (
            <>
              <Stat label={t.pc} value={live.pokemon ?? undefined} to={{ player: trainer.id, number, label: t.openLivePc(trainer.name) }} />
              <Stat label={t.fainted} value={live.deaths} alarm />
              <Stat label={t.journey} value={live.syncedAt === null ? undefined : playTime(live.playTime)} />
            </>
          ) : (
            <>
              <Stat label={t.pc} value={shown?.pokemon} to={shown && { player: trainer.id, number, snapshot: shown.milestone, label: t.openPc(trainer.name, shown.milestone) }} />
              <Stat label={t.fainted} value={shown?.fainted} alarm to={{ player: trainer.id, number, hash: "fallen", label: t.fallenOf(trainer.name) }} />
              <Stat label={t.journey} value={shown ? playTime(shown.playTime) : undefined} to={{ player: trainer.id, number, hash: "journey", label: t.journeyOf(trainer.name) }} />
            </>
          )}
          <Stat label={t.teams} value={milestone && !shown ? undefined : trainer.teams} to={{ teams: trainer.id, label: t.openTeams(trainer.name) }} />
          {scored && <PointsStat points={trainer.points} />}
        </span>

        <span className={cn("col-span-2 flex items-center justify-end gap-0.5 sm:col-span-1", !admin && "sm:hidden")}>
          {shown && <span className="mr-auto font-heading text-base text-muted-foreground sm:hidden">{t.shownAt(shown.milestone)}</span>}
          {trainer.sources && (
            <button
              type="button"
              aria-expanded={editing}
              aria-label={t.edit(trainer.name)}
              title={t.edit(trainer.name)}
              onClick={() => setEditing(!editing)}
              className={cn(quiet, editing && "bg-cell text-warning")}
            >
              <Pencil aria-hidden="true" strokeWidth={2.5} className="size-4" />
            </button>
          )}
        </span>
      </div>
      {editing && trainer.sources && (
        <div className="px-3 pb-3 sm:px-4">
          <div className="flex flex-col items-start gap-2">
            <span className="flex flex-wrap gap-2">
              {trainer.canUpload && (
                <button type="button" aria-haspopup="dialog" onClick={onUpload} className={cn(buttonClass, "min-h-10 px-3 text-xl")}>
                  <PixelIcon name="upload" className="size-4 text-primary" />
                  {t.uploadFor(trainer.name)}
                </button>
              )}
              <SnapshotDownload seriesNumber={seriesNumber} trainer={trainer} other className="min-h-10 px-3 text-xl" />
            </span>
            <TrainerAdmin seriesNumber={seriesNumber} trainer={trainer} shown={shown} milestones={stops.map((m) => m.name)} onChanged={onChanged} onMoved={(target) => target !== milestone && onPick(target)} />
          </div>
        </div>
      )}
    </div>
  );
}

const quiet =
  "grid size-9 flex-none cursor-pointer place-items-center rounded-lg text-faint outline-none hover:bg-cell hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50";

type StatLink = { label: string } & ({ teams: string } | { player: string; number: string; hash: "fallen" | "journey" } | { player: string; number: string; snapshot?: string });

function PointsStat({ points }: { points: Trainer["points"] }) {
  return (
    <div className="flex min-w-0 flex-col sm:items-end">
      <Stat label={t.points} value={points ? pointsText(points.total) : undefined} />
      {points && (
        <span className="flex flex-col px-1 font-heading text-sm leading-none whitespace-nowrap text-muted-foreground tabular-nums sm:items-end sm:text-base sm:leading-none">
          <span>{t.run(points.run === null ? "—" : pointsText(points.run))}</span>
          <span>{t.battles(pointsText(points.battles))}</span>
        </span>
      )}
    </div>
  );
}

function Lives({ lives, className }: { lives: { left: number; start: number | null }; className?: string }) {
  return <span className={cn("font-heading", lives.left === 0 ? "text-destructive" : "text-muted-foreground", className)}>{t.lives(lives.left, lives.start)}</span>;
}

function Synced({ at, className }: { at: string | null; className?: string }) {
  return <span className={cn("font-heading", at === null ? "text-faint" : "text-muted-foreground", className)}>{syncedAgo(at)}</span>;
}

function CupPc({ at, className }: { at: string; className?: string }) {
  return (
    <time dateTime={at} title={t.cupPcAt(setAt(at))} className={cn("font-heading text-yellow", className)}>
      {t.cupPc}
    </time>
  );
}

function Stat({ label, value, alarm, to }: { label: string; value?: number | string; alarm?: boolean; to?: StatLink }) {
  const body = (
    <>
      <span className="font-heading text-sm leading-none text-muted-foreground sm:hidden">{label}</span>
      <span
        className={cn(
          "font-heading text-[1.375rem] leading-none whitespace-nowrap tabular-nums decoration-2 underline-offset-4 group-hover:text-primary group-hover:underline sm:text-2xl",
          value === undefined ? "text-faint" : alarm && typeof value === "number" && value > 0 ? "text-destructive" : "text-foreground",
        )}
      >
        {value ?? "—"}
      </span>
    </>
  );
  const tile = "flex min-w-0 flex-col gap-1 rounded-md px-1 py-1 sm:items-end";
  if (!to || value === undefined) return <div className={tile}>{body}</div>;
  const link = cn(tile, "group outline-none focus-visible:ring-3 focus-visible:ring-ring/50");
  if ("teams" in to)
    return (
      <Link to="/teams" search={{ player: to.teams }} aria-label={to.label} className={link}>
        {body}
      </Link>
    );
  if ("hash" in to)
    return (
      <Link to="/players/$player/series/$number" params={{ player: to.player, number: to.number }} hash={to.hash} aria-label={to.label} className={link}>
        {body}
      </Link>
    );
  return (
    <Link to="/players/$player/series/$number/pc" params={{ player: to.player, number: to.number }} search={to.snapshot === undefined ? {} : { snapshot: to.snapshot }} aria-label={to.label} className={link}>
      {body}
    </Link>
  );
}
