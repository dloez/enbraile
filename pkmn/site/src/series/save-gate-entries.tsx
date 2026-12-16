import { useEffect, useState } from "react";
import { riskClass } from "@/components/controls";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { setAt } from "@/lib/admin-format";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import { type AdminSaveGate, adminSaveGate } from "../../shared/save-gate";
import type { AdminSeries, MidSeriesEntry } from "../../shared/series";

const t = messages({
  en: {
    failed: "Something went wrong",
    title: "Mid-series save",
    note: "Players added since the series started, and how each one entered. Reset asks them again and deletes no snapshot.",
    nobody: "Nobody has been added since it started.",
    entered: { save: (date: string) => `Uploaded a save on ${date}`, fresh: (date: string) => `Starts from the beginning, said on ${date}` } satisfies Record<MidSeriesEntry, (date: string) => string>,
    waiting: (date: string) => `Added on ${date}, has not entered yet`,
    reset: "Reset",
    confirmReset: "Confirm reset",
  },
  es: {
    failed: "Algo ha fallado",
    title: "Partida a mitad de serie",
    note: "Los jugadores añadidos desde que empezó la serie y cómo entró cada uno. Reiniciar se lo vuelve a preguntar y no borra ninguna captura.",
    nobody: "No se ha añadido a nadie desde que empezó.",
    entered: { save: (date: string) => `Subió una partida el ${date}`, fresh: (date: string) => `Empieza desde el principio, lo dijo el ${date}` } satisfies Record<MidSeriesEntry, (date: string) => string>,
    waiting: (date: string) => `Añadido el ${date}, aún no ha entrado`,
    reset: "Reiniciar",
    confirmReset: "Confirmar reinicio",
  },
});

export function SaveGateEntries({ series, sectionClass, headingClass }: { series: AdminSeries; sectionClass: string; headingClass: string }) {
  const [entries, setEntries] = useState<AdminSaveGate | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const path = `/admin/series/${series.id}/save-gate`;

  useEffect(() => {
    api(path, adminSaveGate).then(setEntries, (caught: unknown) => setError(caught instanceof Error ? caught.message : t.failed));
  }, [path, series.playerIds.join()]);

  async function reset(player: string) {
    if (asking !== player) return setAsking(player);
    setBusy(true);
    setError(null);
    setAsking(null);
    try {
      setEntries(await api(`${path}/reset`, adminSaveGate, { body: { player } }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t.failed);
    }
    setBusy(false);
  }

  return (
    <section aria-labelledby="series-save-gate" className={sectionClass}>
      <h2 id="series-save-gate" className={headingClass}>
        {t.title}
      </h2>
      <span className="text-[0.8125rem] text-muted-foreground">{t.note}</span>
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
      {entries?.players.length === 0 && <p className="m-0 text-sm text-muted-foreground">{t.nobody}</p>}
      {entries && entries.players.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {entries.players.map(({ id, name, addedAt, entered }) => (
            <li key={id} className="flex min-h-15 flex-wrap items-center gap-3 rounded-xl border-3 border-cell bg-box px-3 py-2">
              <PlayerBadge name={name} colour={playerColour(name)} size="xs" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-heading text-[1.375rem] leading-none sm:text-[1.625rem]">{name}</span>
                <span className={cn("text-xs font-bold sm:text-[0.8125rem]", entered ? "text-green" : "text-muted-foreground")}>
                  {entered ? t.entered[entered.with](setAt(entered.at)) : t.waiting(setAt(addedAt))}
                </span>
              </span>
              {entered && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void reset(id)}
                  className={riskClass(asking === id)}
                >
                  {asking === id ? t.confirmReset : t.reset}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
