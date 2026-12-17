import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { buttonClass } from "@/components/controls";
import { Pencil } from "lucide-react";
import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { TrainerAdmin } from "@/components/trainer-admin";
import { SnapshotDownload } from "./snapshot-download";
import { setAt } from "@/lib/admin-format";
import { playTime, syncedAgo } from "@/lib/records";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import { LATE_GYMS } from "../../shared/late-gyms";
import { isGym, type Trainer } from "../../shared/series";

const t = messages({
  en: {
    you: "You",
    trainer: "Trainer",
    badges: "Badges",
    next: "Next",
    or: "or",
    finished: "Finished",
    bothLate: "Gyms 11 and 12",
    notStarted: "Not started",
    tournamentPc: "Tournament PC submitted",
    tournamentPcAt: (at: string) => `PC for the tournament submitted ${at}`,
    lives: (left: number, start: number | null) => (start === null ? `Lives · ${left}` : `Lives · ${left} of ${start}`),
    race: (name: string, at: string, snapshots: string) => `${name} at ${at}; snapshots: ${snapshots}`,
    none: "none",
    pc: "Pokémon",
    teams: "Teams",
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
    badges: "Medallas",
    next: "Siguiente",
    or: "o",
    finished: "Terminado",
    bothLate: "Gimnasios 11 y 12",
    notStarted: "Sin empezar",
    tournamentPc: "PC de torneo enviado",
    tournamentPcAt: (at: string) => `PC para el torneo enviado el ${at}`,
    lives: (left: number, start: number | null) => (start === null ? `Vidas · ${left}` : `Vidas · ${left} de ${start}`),
    race: (name: string, at: string, snapshots: string) => `${name} en ${at}; capturas: ${snapshots}`,
    none: "ninguna",
    pc: "Pokémon",
    teams: "Equipos",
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

export type Stop = { name: string; mark: string; round: number };

export function stopOf(trainer: Trainer, stops: Stop[]): number {
  return trainer.progress ? stops.findIndex((s) => s.name === trainer.progress) : -1;
}

export function lateStop(set: BadgeSet | null, stops: Stop[]): number {
  if (!set?.lateGyms) return -1;
  return stops.findIndex((stop, index) => isGym(stop.name, LATE_GYMS[0]) && isGym(stops[index + 1]?.name ?? "", LATE_GYMS[1]));
}

export function snapshotAt(trainer: Trainer, milestone: string): Trainer["snapshots"][number] | undefined {
  const [eleven, twelve] = LATE_GYMS;
  const swapped = trainer.live?.lateGym === twelve;
  const badge = swapped && isGym(milestone, eleven) ? twelve : swapped && isGym(milestone, twelve) ? eleven : null;
  return trainer.snapshots.find((s) => (badge === null ? s.milestone === milestone : isGym(s.milestone, badge)));
}

export type Place = { here: number; reached: Set<number>; next: number[]; label: string | null };

export function placeOf(trainer: Trainer, stops: Stop[], set: BadgeSet | null): Place {
  const at = stopOf(trainer, stops);
  const late = lateStop(set, stops);
  const reached = new Set([...stops.keys()].filter((index) => index <= at));
  if (late !== -1 && at === late && trainer.live?.lateGym === LATE_GYMS[1]) {
    reached.delete(late);
    reached.add(late + 1);
    return { here: late + 1, reached, next: [late], label: stops[late + 1]!.name };
  }
  const next = at === stops.length - 1 ? [] : late !== -1 && at === late - 1 ? [late, late + 1] : [at + 1];
  return { here: at, reached, next, label: late !== -1 && at === late + 1 ? t.bothLate : trainer.progress };
}

const COLUMNS = "sm:grid-cols-[minmax(12rem,1.4fr)_minmax(11rem,1fr)_minmax(11.5rem,1.3fr)_4rem_4.5rem_5rem_4rem]";

const ADMIN_COLUMNS = "sm:grid-cols-[minmax(12rem,1.4fr)_minmax(11rem,1fr)_minmax(11.5rem,1.3fr)_4rem_4.5rem_5rem_4rem_2.75rem]";

const columnsOf = (admin: boolean) => (admin ? ADMIN_COLUMNS : COLUMNS);

export type BadgeSet = { dir: string; gyms: number; lateGyms: boolean; tournament: string | null; icons: Record<string, string> };

const BADGE_SETS: Record<string, BadgeSet> = {
  "Pokémon Añil": { dir: "/badges/anil", gyms: 8, lateGyms: false, tournament: null, icons: { "Victory Road": "victory-road.png", "Hall of Fame": "hall-of-fame.png" } },
  "Pokémon Z": { dir: "/badges/z", gyms: 12, lateGyms: true, tournament: "Epílogo", icons: { "Cámaras de Reflexión": "camaras-de-reflexion.png", "El Arma Definitiva": "arma-definitiva.png" } },
};

export function badgeSet(game: string | null): BadgeSet | null {
  return BADGE_SETS[(game ?? "").split(" + ")[0]!.trim()] ?? null;
}

function gymOf(stop: Stop, gyms: number): number | null {
  const match = /(\d+)$/.exec(stop.name);
  const n = match ? Number(match[1]) : NaN;
  return stop.mark !== "tournament" && n >= 1 && n <= gyms ? n : null;
}

function shortOf(stop: Stop): string {
  return stop.name
    .split(/[\s-]+/)
    .filter((word) => word.length > 2 || /^\d+$/.test(word))
    .map((word) => (/^\d+$/.test(word) ? word : word.charAt(0).toUpperCase()))
    .join("");
}

export function Emblem({ stop, set, reached }: { stop: Stop; set: BadgeSet | null; reached: boolean }) {
  const gym = gymOf(stop, set?.gyms ?? 8);
  const dim = !reached && "opacity-25 grayscale";
  if (stop.mark === "tournament" || stop.name === set?.tournament) return <PixelIcon name="trophy" className={cn("size-6 text-yellow drop-shadow-[0_2px_0_var(--ink)] sm:size-8", dim)} />;
  const icon = set?.icons[stop.name];
  if (icon)
    return <img src={`${set.dir}/${icon}`} alt="" draggable={false} className={cn("size-7 object-contain [image-rendering:pixelated] sm:size-10", dim)} />;
  if (gym !== null && set)
    return (
      <img
        src={`${set.dir}/${gym}.png`}
        alt=""
        draggable={false}
        className={cn("size-6 object-contain drop-shadow-[0_2px_0_var(--ink)] sm:size-9", dim)}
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

function Badges({ stops, set, place, label }: { stops: Stop[]; set: BadgeSet | null; place: Place; label: string }) {
  const gyms = [...stops.keys()].filter((index) => gymOf(stops[index]!, set?.gyms ?? 8) !== null);
  const won = gyms.filter((index) => place.reached.has(index)).length;
  return (
    <span role="group" aria-label={label} className="flex items-center gap-2.5">
      <span aria-hidden="true" className="flex gap-0.5 sm:gap-0.75">
        {gyms.map((index, order) => (
          <span key={index} className={cn("h-4 w-1.5 rounded-xs sm:w-2", order < won ? "bg-yellow" : "bg-cell-hi")} />
        ))}
      </span>
      <span className="font-heading text-2xl leading-none tabular-nums">{won}</span>
    </span>
  );
}

function Next({ stops, set, place }: { stops: Stop[]; set: BadgeSet | null; place: Place }) {
  if (place.next.length === 0) return <span className="font-heading text-[1.375rem] leading-none text-yellow">{t.finished}</span>;
  return (
    <span className="flex items-center gap-2 font-heading text-[1.375rem] leading-none">
      {place.next.map((index, order) => (
        <span key={index} className="flex items-center gap-2">
          {order > 0 && <span className="text-xl text-muted-foreground">{t.or}</span>}
          <Emblem stop={stops[index]!} set={set} reached />
          {place.next.length === 1 && <span>{stops[index]!.name}</span>}
        </span>
      ))}
      {place.next.length > 1 && <span className="sr-only">{place.next.map((index) => stops[index]!.name).join(` ${t.or} `)}</span>}
    </span>
  );
}

export function BadgeHead({ admin }: { admin: boolean }) {
  const head = "font-heading text-xl leading-none text-subtle";
  return (
    <div aria-hidden="true" className={cn("hidden items-center gap-3 border-b-3 bg-box px-4 py-2.5 sm:grid", columnsOf(admin))}>
      {[t.trainer, t.badges, t.next].map((label) => (
        <span key={label} className={head}>
          {label}
        </span>
      ))}
      {[t.pc, t.fainted, t.journey, t.teams].map((label) => (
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
  set: BadgeSet | null;
  trainer: Trainer;
  place: Place;
  stops: Stop[];
  you: boolean;
  last: boolean;
  milestone: string | null;
  onPick: (milestone: string) => void;
  onUpload: () => void;
  onChanged: () => void;
  onFollow: (trainer: string | null) => void;
};

export function BadgeRow({ seriesNumber, admin, set, trainer, place, stops, you, last, milestone, onPick, onUpload, onChanged, onFollow }: Props) {
  const colour = playerColour(trainer.name);
  const shown = milestone ? snapshotAt(trainer, milestone) : trainer.snapshots.at(-1);
  const live = milestone ? null : trainer.live;
  const [editing, setEditing] = useState(false);
  const number = String(seriesNumber);

  return (
    <div onPointerEnter={() => onFollow(trainer.id)} onPointerLeave={() => onFollow(null)} onFocus={() => onFollow(trainer.id)} onBlur={() => onFollow(null)} className={cn("hover:bg-cell/50", !last && "border-b-3", you && "bg-yellow/6 hover:bg-yellow/12")}>
      <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-3 pt-2.5 pb-3 sm:min-h-21 sm:py-0 sm:pr-4 sm:pl-4", columnsOf(admin))}>
        <span className="flex min-w-0 items-center gap-2.5 sm:py-1.5">
          <Link
            to="/players/$player"
            params={{ player: trainer.id }}
            className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg decoration-3 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <PlayerBadge name={trainer.name} colour={colour} size="row" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate font-heading text-[1.625rem] leading-none sm:text-[1.75rem]">{trainer.name}</span>
              {shown?.lives && <Lives lives={shown.lives} className="hidden truncate text-lg leading-none sm:block" />}
              {trainer.live && <Synced at={trainer.live.syncedAt} className="hidden truncate text-lg leading-none sm:block" />}
              {trainer.tournamentPc && <TournamentPc at={trainer.tournamentPc} className="hidden truncate text-lg leading-none sm:block" />}
            </span>
          </Link>
          {you && <span className="flex-none rounded-sm bg-yellow px-1.5 font-heading text-base leading-5.5 text-ink">{t.you}</span>}
        </span>
        <span className="flex flex-col items-end gap-0.5 sm:hidden">
          {shown?.lives && <Lives lives={shown.lives} className="text-lg leading-none" />}
          {trainer.live && <Synced at={trainer.live.syncedAt} className="text-lg leading-none" />}
          {trainer.tournamentPc && <TournamentPc at={trainer.tournamentPc} className="text-lg leading-none" />}
        </span>

        <Badges stops={stops} set={set} place={place} label={t.race(trainer.name, place.label ?? t.notStarted, trainer.snapshots.map((s) => s.milestone).join(", ") || t.none)} />
        <span className="flex justify-end sm:justify-start">
          <Next stops={stops} set={set} place={place} />
        </span>

        <span className={"col-span-2 grid grid-cols-4 gap-2 sm:contents"}>
          {live ? (
            <>
              <Stat label={t.pc} value={live.pokemon ?? undefined} to={{ player: trainer.id, number, label: t.openLivePc(trainer.name) }} />
              <Stat label={t.fainted} value={live.deaths} alarm to={live.syncedAt === null ? undefined : { player: trainer.id, number, fainted: true, label: t.fallenOf(trainer.name) }} />
              <Stat label={t.journey} value={live.syncedAt === null ? undefined : playTime(live.playTime)} />
            </>
          ) : (
            <>
              <Stat label={t.pc} value={shown?.pokemon} to={shown && { player: trainer.id, number, snapshot: shown.milestone, label: t.openPc(trainer.name, shown.milestone) }} />
              <Stat label={t.fainted} value={shown?.fainted} alarm to={shown && { player: trainer.id, number, snapshot: shown.milestone, fainted: true, label: t.fallenOf(trainer.name) }} />
              <Stat label={t.journey} value={shown ? playTime(shown.playTime) : undefined} to={{ player: trainer.id, number, hash: "journey", label: t.journeyOf(trainer.name) }} />
            </>
          )}
          <Stat label={t.teams} value={milestone && !shown ? undefined : trainer.teams} to={{ teams: trainer.id, label: t.openTeams(trainer.name) }} />
        </span>

        <span className={cn("col-span-2 flex items-center justify-end gap-0.5 sm:col-span-1", !admin && "sm:hidden")}>
          {shown && <span className="mr-auto font-heading text-base text-muted-foreground sm:hidden">{t.shownAt(milestone ?? shown.milestone)}</span>}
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

type StatLink = { label: string } & ({ teams: string } | { player: string; number: string; hash: "journey" } | { player: string; number: string; snapshot?: string; fainted?: true });

function Lives({ lives, className }: { lives: { left: number; start: number | null }; className?: string }) {
  return <span className={cn("font-heading", lives.left === 0 ? "text-destructive" : "text-muted-foreground", className)}>{t.lives(lives.left, lives.start)}</span>;
}

function Synced({ at, className }: { at: string | null; className?: string }) {
  return <span className={cn("font-heading", at === null ? "text-faint" : "text-muted-foreground", className)}>{syncedAgo(at)}</span>;
}

function TournamentPc({ at, className }: { at: string; className?: string }) {
  return (
    <time dateTime={at} title={t.tournamentPcAt(setAt(at))} className={cn("font-heading text-yellow", className)}>
      {t.tournamentPc}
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
    <Link to="/players/$player/series/$number/pc" params={{ player: to.player, number: to.number }} search={{ ...(to.snapshot === undefined ? {} : { snapshot: to.snapshot }), ...(to.fainted ? { show: "fainted" } : {}) }} aria-label={to.label} className={link}>
      {body}
    </Link>
  );
}
