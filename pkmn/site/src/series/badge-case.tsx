import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { TrainerAdmin } from "@/components/trainer-admin";
import { playTime } from "@/lib/records";
import { downloadSnapshotZip } from "@/lib/snapshot-zip";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import type { Trainer } from "../../shared/series";

const t = messages({
  en: {
    failed: "Something went wrong",
    you: "You",
    trainer: "Trainer",
    start: "Start",
    round: (n: number) => `Round ${n}`,
    notStarted: "Not started",
    race: (name: string, at: string, snapshots: string) => `${name} at ${at}; snapshots: ${snapshots}`,
    none: "none",
    pc: "Pokémon",
    teams: "Teams",
    fainted: "Fainted",
    journey: "Time",
    openPc: (name: string, milestone: string) => `Open ${name}'s PC at ${milestone}`,
    openTeams: (name: string) => `Open ${name}'s teams`,
    fallenOf: (name: string) => `${name}'s fallen`,
    journeyOf: (name: string) => `${name}'s journey`,
    showAt: (name: string, milestone: string) => `Show ${name}'s snapshot at ${milestone}`,
    shownAt: (milestone: string) => `Snapshot: ${milestone}`,
    downloadZipOf: (milestone: string) => `Download the ${milestone} zip`,
    uploadFor: (name: string) => `Upload a snapshot for ${name}`,
    edit: (name: string) => `Edit ${name}`,
  },
  es: {
    failed: "Algo ha fallado",
    you: "Tú",
    trainer: "Entrenador",
    start: "Salida",
    round: (n: number) => `Ronda ${n}`,
    notStarted: "Sin empezar",
    race: (name: string, at: string, snapshots: string) => `${name} en ${at}; capturas: ${snapshots}`,
    none: "ninguna",
    pc: "Pokémon",
    teams: "Equipos",
    fainted: "Debilitados",
    journey: "Tiempo",
    openPc: (name: string, milestone: string) => `Abrir el PC de ${name} en ${milestone}`,
    openTeams: (name: string) => `Abrir los equipos de ${name}`,
    fallenOf: (name: string) => `Caídos de ${name}`,
    journeyOf: (name: string) => `Viaje de ${name}`,
    showAt: (name: string, milestone: string) => `Ver la captura de ${name} en ${milestone}`,
    shownAt: (milestone: string) => `Captura: ${milestone}`,
    downloadZipOf: (milestone: string) => `Descargar el zip de ${milestone}`,
    uploadFor: (name: string) => `Subir una captura de ${name}`,
    edit: (name: string) => `Editar a ${name}`,
  },
});

export type Stop = { name: string; mark: string; round: number };

export function stopOf(trainer: Trainer, stops: Stop[]): number {
  return trainer.progress ? stops.findIndex((s) => s.name === trainer.progress) : -1;
}

function Trophy({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("fill-yellow", className)}>
      <path d="M7 3h10v5a5 5 0 0 1-10 0z" />
      <path d="M10 13h4v4h3v4H7v-4h3z" />
    </svg>
  );
}

const COLUMNS = "sm:grid-cols-[minmax(12.5rem,1fr)_minmax(30rem,2.6fr)_4.5rem_4.5rem_5.5rem_4rem_8.5rem]";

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
  if (stop.mark === "tournament") return <Trophy className={cn("size-6 drop-shadow-[0_2px_0_var(--ink)] sm:size-8", dim, bob)} />;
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

function BadgeStrip({ trainer, stops, set, shown, onPick }: { trainer: Trainer; stops: Stop[]; set: BadgeSet | null; shown: string | undefined; onPick: (milestone: string) => void }) {
  const at = stopOf(trainer, stops);
  const snaps = new Set(trainer.snapshots.map((s) => s.milestone));
  return (
    <span
      role="group"
      aria-label={t.race(trainer.name, trainer.progress ?? t.notStarted, trainer.snapshots.map((s) => s.milestone).join(", ") || t.none)}
      className="col-span-2 grid items-center pb-5 sm:col-span-1 sm:pb-0"
      style={{ gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }}
    >
      {stops.map((stop, index) => (
        <span key={stop.name} title={stop.name} className="relative grid h-9 place-items-center sm:h-11">
          <Emblem stop={stop} set={set} reached={index <= at} here={index === at} />
          {snaps.has(stop.name) && (
            <button
              type="button"
              aria-pressed={stop.name === shown}
              aria-label={t.showAt(trainer.name, stop.name)}
              onClick={() => onPick(stop.name)}
              className="group absolute top-full left-1/2 grid size-5 -translate-x-1/2 cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className={cn("size-2.5 rounded-full", stop.name === shown ? "bg-primary ring-2 ring-primary/40" : "bg-muted-foreground group-hover:bg-primary")} />
            </button>
          )}
        </span>
      ))}
    </span>
  );
}

export function BadgeHead({ stops }: { stops: Stop[] }) {
  const head = "font-heading text-lg text-muted-foreground";
  return (
    <div aria-hidden="true" className={cn("hidden items-end gap-3 border-b-3 bg-box px-4 py-2.5 sm:grid", COLUMNS)}>
      <span className={head}>{t.trainer}</span>
      <span className="grid items-end" style={{ gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }}>
        {stops.map((stop) => (
          <span key={stop.name} className="flex flex-col items-center gap-0.5">
            <span className={cn("font-heading text-base leading-none whitespace-nowrap", stop.mark === "tournament" ? "text-yellow" : stop.round ? "text-round-ink" : "text-subtle")}>
              {stop.mark === "tournament" ? <Trophy className="size-4" /> : (gymOf(stop) ?? shortOf(stop))}
            </span>
            <span className="h-4.5">{stop.round > 0 && <span className="rounded-sm bg-round px-1 font-heading text-sm leading-4.5 text-white">R{stop.round}</span>}</span>
          </span>
        ))}
      </span>
      {[t.pc, t.fainted, t.journey, t.teams].map((label) => (
        <span key={label} className={cn(head, "text-right")}>
          {label}
        </span>
      ))}
      <span />
    </div>
  );
}

type Props = {
  seriesNumber: number;
  set: BadgeSet | null;
  trainer: Trainer;
  stops: Stop[];
  you: boolean;
  last: boolean;
  shown: string | undefined;
  onPick: (milestone: string) => void;
  onUpload: () => void;
  onChanged: () => void;
};

export function BadgeRow({ seriesNumber, set, trainer, stops, you, last, shown: picked, onPick, onUpload, onChanged }: Props) {
  const colour = playerColour(trainer.name);
  const shown = trainer.snapshots.find((s) => s.milestone === picked) ?? trainer.snapshots.at(-1);
  const [editing, setEditing] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);
  const number = String(seriesNumber);

  async function fetchZip(milestone: string) {
    setZipError(null);
    try {
      await downloadSnapshotZip(seriesNumber, trainer.id, milestone);
    } catch (caught) {
      setZipError(caught instanceof Error ? caught.message : t.failed);
    }
  }

  return (
    <div className={cn("group/row", !last && "border-b-3", you && "bg-yellow/6")}>
      <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-3 pt-2.5 pb-3 sm:min-h-21 sm:py-0 sm:pr-3 sm:pl-4", COLUMNS)}>
        <span className="flex min-w-0 items-center gap-2.5">
          <Link
            to="/players/$player"
            params={{ player: trainer.id }}
            className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg decoration-3 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <PlayerBadge name={trainer.name} colour={colour} size="row" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate font-heading text-[1.625rem] leading-none sm:text-[1.75rem]">{trainer.name}</span>
              <span className={cn("hidden truncate font-heading text-lg leading-none sm:block", trainer.progress ? "text-muted-foreground" : "text-faint")}>{trainer.progress ?? t.notStarted}</span>
            </span>
          </Link>
          {you && <span className="flex-none rounded-sm bg-yellow px-1.5 font-heading text-base leading-5.5 text-ink">{t.you}</span>}
        </span>
        <span className={cn("font-heading text-xl sm:hidden", trainer.progress ? "text-muted-foreground" : "text-faint")}>{trainer.progress ?? t.notStarted}</span>

        <BadgeStrip trainer={trainer} stops={stops} set={set} shown={shown?.milestone} onPick={onPick} />

        <span className="col-span-2 grid grid-cols-4 gap-2 sm:contents">
          <Stat label={t.pc} value={shown?.pokemon} to={shown && { player: trainer.id, number, snapshot: shown.milestone, label: t.openPc(trainer.name, shown.milestone) }} />
          <Stat label={t.fainted} value={shown?.fainted} alarm to={{ player: trainer.id, number, hash: "fallen", label: t.fallenOf(trainer.name) }} />
          <Stat label={t.journey} value={shown ? playTime(shown.playTime) : undefined} to={{ player: trainer.id, number, hash: "journey", label: t.journeyOf(trainer.name) }} />
          <Stat label={t.teams} value={trainer.teams} to={{ teams: trainer.id, label: t.openTeams(trainer.name) }} />
        </span>

        <span className="col-span-2 flex items-center justify-end gap-0.5 sm:col-span-1">
          {shown && <span className="mr-auto font-heading text-base text-muted-foreground sm:hidden">{t.shownAt(shown.milestone)}</span>}
          {shown?.zip && (
            <button
              type="button"
              aria-label={t.downloadZipOf(shown.milestone)}
              title={t.downloadZipOf(shown.milestone)}
              onClick={() => void fetchZip(shown.milestone)}
              className={cn(quiet, reveal)}
            >
              <PixelIcon name="zip" className="size-4" />
            </button>
          )}
          {trainer.canUpload && (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={t.uploadFor(trainer.name)}
              title={t.uploadFor(trainer.name)}
              onClick={onUpload}
              className={cn(quiet, !you && reveal)}
            >
              <PixelIcon name="upload" className="size-4" />
            </button>
          )}
          {trainer.sources && (
            <button
              type="button"
              aria-expanded={editing}
              aria-label={t.edit(trainer.name)}
              title={t.edit(trainer.name)}
              onClick={() => setEditing(!editing)}
              className={cn(quiet, !editing && reveal, editing && "bg-cell text-warning")}
            >
              <PixelIcon name="pencil" className="size-4" />
            </button>
          )}
        </span>
      </div>
      {zipError && (
        <p role="alert" className="m-0 px-4 pb-2 text-sm text-destructive">
          {zipError}
        </p>
      )}
      {editing && trainer.sources && (
        <div className="px-3 pb-3 sm:px-4">
          <TrainerAdmin seriesNumber={seriesNumber} trainer={trainer} shown={shown} milestones={stops.map((m) => m.name)} onChanged={onChanged} onMoved={onPick} />
        </div>
      )}
    </div>
  );
}

const quiet =
  "grid size-9 flex-none cursor-pointer place-items-center rounded-lg text-muted-foreground outline-none hover:bg-cell hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50";

const reveal = "sm:[@media(hover:hover)]:opacity-0 sm:group-hover/row:opacity-100 sm:group-focus-within/row:opacity-100";

type StatLink = { label: string } & ({ teams: string } | { player: string; number: string; hash: "fallen" | "journey" } | { player: string; number: string; snapshot: string });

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
  if (!to) return <div className={tile}>{body}</div>;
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
    <Link to="/players/$player/series/$number/pc" params={{ player: to.player, number: to.number }} search={{ snapshot: to.snapshot }} aria-label={to.label} className={link}>
      {body}
    </Link>
  );
}
