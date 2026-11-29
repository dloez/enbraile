import { useState } from "react";
import { buttonClass } from "@/components/controls";
import { PixelIcon } from "@/components/pixel-icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { downloadSnapshotZip } from "@/lib/snapshot-zip";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import type { Trainer } from "../../shared/series";

const t = messages({
  en: {
    download: "Download snapshot",
    downloadFor: (name: string) => `Download a snapshot of ${name}`,
    pick: "Which snapshot?",
    zipOf: (milestone: string) => `Download the ${milestone} zip`,
    failed: "Something went wrong",
  },
  es: {
    download: "Descargar captura",
    downloadFor: (name: string) => `Descargar una captura de ${name}`,
    pick: "¿Qué captura?",
    zipOf: (milestone: string) => `Descargar el zip de ${milestone}`,
    failed: "Algo ha fallado",
  },
});

export function SnapshotDownload({ seriesNumber, trainer, other, className }: { seriesNumber: number; trainer: Trainer; other?: boolean; className?: string }) {
  const zips = trainer.snapshots.filter((s) => s.zip);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (zips.length === 0) return null;

  async function fetchZip(milestone: string) {
    setError(null);
    try {
      await downloadSnapshotZip(seriesNumber, trainer.id, milestone);
      setOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t.failed);
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={cn(buttonClass, className)}>
        <PixelIcon name="download" className="size-4 text-primary" />
        {other ? t.downloadFor(trainer.name) : t.download}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-60">
        <span className="px-2 pt-1 font-heading text-lg text-muted-foreground">{t.pick}</span>
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {zips
            .slice()
            .reverse()
            .map((s) => (
              <li key={s.milestone}>
                <button
                  type="button"
                  aria-label={t.zipOf(s.milestone)}
                  onClick={() => void fetchZip(s.milestone)}
                  className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 font-heading text-xl outline-none hover:bg-cell hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {s.milestone}
                  <PixelIcon name="zip" className="size-4" />
                </button>
              </li>
            ))}
        </ul>
        {error && (
          <p role="alert" className="m-0 px-2 pb-1 text-sm text-destructive">
            {error}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
