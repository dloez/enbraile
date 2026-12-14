import { useEffect, useState } from "react";
import { formFieldClass } from "@/components/controls";
import { PixelIcon } from "@/components/pixel-icon";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import { type PackageMinimum, packageMinimum } from "../../shared/player-keys";

const t = messages({
  en: {
    heading: "Package",
    release: (n: number) => `Release v${n}`,
    note: "Uploads from a game below the minimum are refused: the game keeps its events and tells the player to restart it, which installs the release. Empty, every version is taken.",
    minimum: "Minimum package version",
    none: "None",
    save: "Save",
    saved: "Saved",
    invalid: (release: number) => `A whole number from 1 to v${release}, or empty`,
    failed: "Something went wrong",
  },
  es: {
    heading: "Paquete",
    release: (n: number) => `Release v${n}`,
    note: "Se rechazan las subidas de una partida por debajo del mínimo: el juego guarda sus eventos y pide al jugador que lo reinicie, lo que instala la release. Vacío, se acepta cualquier versión.",
    minimum: "Versión mínima del paquete",
    none: "Ninguna",
    save: "Guardar",
    saved: "Guardado",
    invalid: (release: number) => `Un número entero del 1 a la v${release}, o vacío`,
    failed: "Algo ha fallado",
  },
});

export function PackageMinimumEditor({ seriesId, sectionClass, headingClass }: { seriesId: string; sectionClass: string; headingClass: string }) {
  const [held, setHeld] = useState<PackageMinimum | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api(`/admin/series/${seriesId}/package`, packageMinimum).then(
      (loaded) => {
        setHeld(loaded);
        setText(loaded.minimum === null ? "" : String(loaded.minimum));
      },
      () => setError(t.failed),
    );
  }, [seriesId]);

  if (held?.release == null) return null;
  const release = held.release;
  const parsed = text.trim() === "" ? null : Number(text);
  const valid = parsed === null || (Number.isInteger(parsed) && parsed >= 1 && parsed <= release);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const next = await api(`/admin/series/${seriesId}/package`, packageMinimum, { method: "PUT", body: { minimum: parsed } });
      setHeld(next);
      setText(next.minimum === null ? "" : String(next.minimum));
      setSaved(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t.failed);
    }
    setBusy(false);
  }

  return (
    <section aria-labelledby="series-package" className={sectionClass}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="series-package" className={headingClass}>
          {t.heading}
        </h2>
        <span className="font-heading text-xl text-muted-foreground sm:text-[1.375rem]">{t.release(release)}</span>
      </div>
      <span className="text-[0.8125rem] text-muted-foreground">{t.note}</span>
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="series-package-minimum" className="text-[0.9375rem] font-bold text-subtle">
          {t.minimum}
        </label>
        <input
          id="series-package-minimum"
          inputMode="numeric"
          value={text}
          placeholder={t.none}
          aria-invalid={!valid}
          aria-describedby={valid ? undefined : "series-package-invalid"}
          onChange={(event) => {
            setSaved(false);
            setText(event.target.value);
          }}
          className={cn(formFieldClass, "w-28 text-right")}
        />
        <button type="button" disabled={busy || !valid} onClick={() => void save()} className={buttonVariants({ className: "min-h-12 text-[1.5rem]" })}>
          {saved && !busy ? (
            <span role="status" className="flex items-center gap-2 text-green">
              <PixelIcon name="check" className="size-3.5" />
              {t.saved}
            </span>
          ) : (
            t.save
          )}
        </button>
      </div>
      {!valid && (
        <p id="series-package-invalid" className="m-0 text-sm text-destructive">
          {t.invalid(release)}
        </p>
      )}
    </section>
  );
}
