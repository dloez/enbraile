import { TriangleAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";

export const reviewText = messages({
  en: {
    title: "Review changes",
    lead: "Saving stores every change below.",
    nothingPlayed: "Nothing is played yet: no game is affected.",
    confirm: "Confirm save",
    confirmStart: "Save and start",
    back: "Back",
    notes: {
      live: "Players' games take it at their next quiet moment.",
      newGame: "Only new games use it; games already started keep the old value.",
      site: "Only the site reads it, at once; games ignore it.",
      over: "The series is over: no game takes it.",
      fixed: "Fixed once the series starts.",
      players: "Changes who plays the series.",
      milestones: "Changes the series page's track and where snapshots go.",
      rules: "Shown on the series' rules page.",
    },
  },
  es: {
    title: "Revisa los cambios",
    lead: "Guardar almacena todos los cambios de abajo.",
    nothingPlayed: "Aún no se juega nada: ninguna partida se ve afectada.",
    confirm: "Confirmar",
    confirmStart: "Guardar y empezar",
    back: "Volver",
    notes: {
      live: "Las partidas de los jugadores lo toman en su siguiente momento tranquilo.",
      newGame: "Solo lo usan las partidas nuevas; las ya empezadas mantienen el valor anterior.",
      site: "Solo lo lee la web, al momento; las partidas lo ignoran.",
      over: "La serie ha terminado: ninguna partida lo toma.",
      fixed: "Fijo una vez empieza la serie.",
      players: "Cambia quién juega la serie.",
      milestones: "Cambia el recorrido de la página de la serie y dónde van las capturas.",
      rules: "Se muestran en la página de reglas de la serie.",
    },
  },
});

export type ReviewChange = { label: string; was?: string; now: string };

export type ReviewBlock = { note: string | null; changes: ReviewChange[] };

export type ReviewGroup = { title: string; blocks: ReviewBlock[] };

export function blocksOf(changes: (ReviewChange & { note: string | null })[]): ReviewBlock[] {
  const blocks: ReviewBlock[] = [];
  for (const { note, ...change } of changes) {
    const block = blocks.find((b) => b.note === note);
    if (block) block.changes.push(change);
    else blocks.push({ note, changes: [change] });
  }
  return blocks;
}

export function SaveReview({
  groups,
  open,
  draft,
  starting,
  busy,
  onConfirm,
  onBack,
}: {
  groups: ReviewGroup[];
  open: boolean;
  draft: boolean;
  starting: boolean;
  busy: boolean;
  onConfirm: () => void;
  onBack: () => void;
}) {
  const t = reviewText;
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onBack()}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          "flex max-h-[90svh] flex-col gap-4 border-3 bg-card px-0 pt-5.5 pb-0 text-base ring-0 sm:max-w-150",
          "max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none max-sm:border-b-0",
        )}
      >
        <div className="flex flex-col gap-1.5 px-6">
          <DialogTitle className="m-0 font-heading text-4xl leading-[0.9] font-normal">{t.title}</DialogTitle>
          <DialogDescription className="text-[0.9375rem] text-subtle">{t.lead}</DialogDescription>
          {draft && <p className="m-0 text-[0.9375rem] font-bold text-green">{t.nothingPlayed}</p>}
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6">
          {groups.map((group) => (
            <section key={group.title} aria-label={group.title} className="flex flex-col gap-1.5">
              <h3 className="m-0 font-heading text-2xl leading-none font-normal text-primary">{group.title}</h3>
              <div className="flex flex-col divide-y-2 divide-cell overflow-hidden rounded-xl border-3 bg-box">
                {group.blocks.map((block, index) => (
                  <div key={block.note ?? `plain-${index}`} className="flex flex-col gap-1 px-3.5 py-2.5">
                    {block.note && (
                      <p className="m-0 flex items-start gap-1.5 text-[0.8125rem] font-bold text-warning">
                        <TriangleAlert aria-hidden="true" className="mt-px size-3.5 flex-none" />
                        {block.note}
                      </p>
                    )}
                    <ul className="m-0 flex list-none flex-col gap-1 p-0">
                      {block.changes.map((change, at) => (
                        <li key={`${change.label}-${at}`} className="text-[0.9375rem] leading-snug text-subtle">
                          <span className="font-bold text-white">{change.label}:</span>{" "}
                          {change.was !== undefined && (
                            <>
                              <span className="text-muted-foreground">{change.was || "—"}</span>
                              <span aria-hidden="true" className="px-1 text-faint">
                                →
                              </span>
                            </>
                          )}
                          <span className="font-bold text-primary">{change.now || "—"}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
        <div className="flex gap-2.5 border-t-3 px-6 pt-3.5 pb-5">
          <button type="button" disabled={busy} onClick={onBack} className={buttonVariants({ className: "min-h-12.5 flex-1 text-[1.375rem] sm:text-[1.625rem]" })}>
            {t.back}
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className={buttonVariants({ variant: "go", className: "min-h-12.5 flex-[1.4] text-[1.375rem] sm:text-[1.625rem]" })}>
            {starting ? t.confirmStart : t.confirm}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
