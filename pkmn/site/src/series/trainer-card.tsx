import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { buttonClass } from "@/components/controls";
import { PixelIcon } from "@/components/pixel-icon";
import { PLAYER_FILL, PlayerBadge, playerColour } from "@/components/player-badge";
import { TrainerAdmin } from "@/components/trainer-admin";
import { playTime } from "@/lib/records";
import { downloadSnapshotZip } from "@/lib/snapshot-zip";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import type { Trainer } from "../../shared/series";
import { type Stop, stopOf } from "./route-map";

const t = messages({
  en: {
    failed: "Something went wrong",
    you: "You",
    trainer: "Trainer",
    at: "At",
    notStarted: "Not started",
    badges: (got: number, all: number) => `${got} of ${all} milestones`,
    pc: "Pokémon",
    teams: "Teams",
    fainted: "Fainted",
    journey: "Time",
    openPc: (name: string, milestone: string) => `Open ${name}'s PC at ${milestone}`,
    openTeams: (name: string) => `Open ${name}'s teams`,
    fallenOf: (name: string) => `${name}'s fallen`,
    journeyOf: (name: string) => `${name}'s journey`,
    snapshots: "Snapshots",
    noSnapshots: "No snapshots yet",
    showAt: (name: string, milestone: string) => `Show ${name} at ${milestone}`,
    downloadZipOf: (milestone: string) => `Download the ${milestone} zip`,
    upload: "Upload",
    edit: "Edit",
    closeEdit: "Close edit",
  },
  es: {
    failed: "Algo ha fallado",
    you: "Tú",
    trainer: "Entrenador",
    at: "En",
    notStarted: "Sin empezar",
    badges: (got: number, all: number) => `${got} de ${all} hitos`,
    pc: "Pokémon",
    teams: "Equipos",
    fainted: "Debilitados",
    journey: "Tiempo",
    openPc: (name: string, milestone: string) => `Abrir el PC de ${name} en ${milestone}`,
    openTeams: (name: string) => `Abrir los equipos de ${name}`,
    fallenOf: (name: string) => `Caídos de ${name}`,
    journeyOf: (name: string) => `Viaje de ${name}`,
    snapshots: "Capturas",
    noSnapshots: "Aún sin capturas",
    showAt: (name: string, milestone: string) => `Ver a ${name} en ${milestone}`,
    downloadZipOf: (milestone: string) => `Descargar el zip de ${milestone}`,
    upload: "Subir",
    edit: "Editar",
    closeEdit: "Cerrar edición",
  },
});

export const ROSTER_COLUMNS = "sm:grid-cols-[minmax(12rem,1.3fr)_minmax(9rem,1fr)_5.5rem_5.5rem_6.5rem_4.5rem_minmax(14rem,1.8fr)]";

export function RosterHead() {
  const head = "font-heading text-lg text-muted-foreground";
  return (
    <div aria-hidden="true" className={cn("hidden items-end gap-3 border-b-3 bg-box px-4 py-2.5 sm:grid", ROSTER_COLUMNS)}>
      <span className={head}>{t.trainer}</span>
      <span className={head}>{t.at}</span>
      <span className={cn(head, "text-right")}>{t.pc}</span>
      <span className={cn(head, "text-right")}>{t.fainted}</span>
      <span className={cn(head, "text-right")}>{t.journey}</span>
      <span className={cn(head, "text-right")}>{t.teams}</span>
      <span className={head}>{t.snapshots}</span>
    </div>
  );
}

type Props = {
  seriesNumber: number;
  trainer: Trainer;
  stops: Stop[];
  you: boolean;
  selected: boolean;
  last: boolean;
  shown: string | undefined;
  onSelect: () => void;
  onPick: (milestone: string) => void;
  onUpload: () => void;
  onChanged: () => void;
};

export function TrainerCard({ seriesNumber, trainer, stops, you, selected, last, shown: picked, onSelect, onPick, onUpload, onChanged }: Props) {
  const colour = playerColour(trainer.name);
  const shown = trainer.snapshots.find((s) => s.milestone === picked) ?? trainer.snapshots.at(-1);
  const at = stopOf(trainer, stops);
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

  const stat = (label: string, value: number | string | undefined, to: StatLink | undefined, alarm?: boolean) => (
    <Stat label={label} value={value} to={to} alarm={alarm} />
  );

  return (
    <div
      id={`trainer-${trainer.id}`}
      onClick={onSelect}
      className={cn("scroll-mt-24", !last && "border-b-3", selected ? "bg-row-hi" : you && "bg-yellow/6")}
    >
      <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:min-h-18 sm:px-4 sm:py-2", ROSTER_COLUMNS)}>
        <span className="flex min-w-0 items-center gap-2.5">
          <Link
            to="/players/$player"
            params={{ player: trainer.id }}
            className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg decoration-3 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <PlayerBadge name={trainer.name} colour={colour} size="row" />
            <span className="truncate font-heading text-[1.625rem] leading-none sm:text-[1.75rem]">{trainer.name}</span>
          </Link>
          {you && <span className="flex-none rounded-sm bg-yellow px-1.5 font-heading text-base leading-5.5 text-ink">{t.you}</span>}
        </span>
        <span className="flex min-w-0 flex-col items-end gap-1.5 sm:items-stretch">
          <span className={cn("truncate font-heading text-xl leading-none sm:text-[1.375rem]", trainer.progress ? "text-foreground" : "text-faint")}>{trainer.progress ?? t.notStarted}</span>
          <span role="img" aria-label={t.badges(at + 1, stops.length)} className="flex h-2 w-24 overflow-hidden rounded-full bg-ink sm:w-full">
            <span className={cn("h-full rounded-full", PLAYER_FILL[colour])} style={{ width: `${((at + 1) * 100) / Math.max(stops.length, 1)}%` }} />
          </span>
        </span>
        <span className="col-span-2 grid grid-cols-4 gap-2 sm:contents">
          {stat(t.pc, shown?.pokemon, shown && { player: trainer.id, number, snapshot: shown.milestone, label: t.openPc(trainer.name, shown.milestone) })}
          {stat(t.fainted, shown?.fainted, { player: trainer.id, number, hash: "fallen", label: t.fallenOf(trainer.name) }, true)}
          {stat(t.journey, shown ? playTime(shown.playTime) : undefined, { player: trainer.id, number, hash: "journey", label: t.journeyOf(trainer.name) })}
          {stat(t.teams, trainer.teams, { teams: trainer.id, label: t.openTeams(trainer.name) })}
        </span>
        <span className="col-span-2 flex min-w-0 flex-wrap items-center gap-1.5 sm:col-span-1">
          {trainer.snapshots.map((s) => (
            <span key={s.milestone} className={cn("flex min-h-9 items-center overflow-hidden rounded-md border-3 bg-cell font-heading text-lg", s === shown ? "border-primary" : "border-transparent")}>
              <button
                type="button"
                aria-pressed={s === shown}
                aria-label={t.showAt(trainer.name, s.milestone)}
                onClick={() => onPick(s.milestone)}
                className={cn("flex cursor-pointer items-center self-stretch pl-2 whitespace-nowrap outline-none hover:bg-primary hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset", s.zip ? "pr-1" : "pr-2")}
              >
                {s.milestone}
              </button>
              {s.zip && (
                <button
                  type="button"
                  aria-label={t.downloadZipOf(s.milestone)}
                  title={t.downloadZipOf(s.milestone)}
                  onClick={() => void fetchZip(s.milestone)}
                  className="grid size-7.5 cursor-pointer place-items-center outline-none hover:bg-border focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <PixelIcon name="download" className="size-3 text-primary" />
                </button>
              )}
            </span>
          ))}
          {trainer.snapshots.length === 0 && <span className="font-heading text-lg text-faint">{t.noSnapshots}</span>}
          <span className="ml-auto flex gap-1.5">
            {trainer.canUpload && (
              <button type="button" aria-haspopup="dialog" onClick={onUpload} className={cn(buttonClass, "min-h-9 px-3 text-lg")}>
                <PixelIcon name="upload" className="size-3.5 text-primary" />
                {t.upload}
              </button>
            )}
            {trainer.sources && (
              <button
                type="button"
                aria-expanded={editing}
                aria-label={editing ? t.closeEdit : t.edit}
                onClick={() => setEditing(!editing)}
                className={cn(buttonClass, "min-h-9 px-3 text-lg", editing && "border-warning")}
              >
                <PixelIcon name="pencil" className="size-3.5 text-warning" />
                {t.edit}
              </button>
            )}
          </span>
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
