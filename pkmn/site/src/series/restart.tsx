import { useEffect, useState } from "react";
import { riskClass } from "@/components/controls";
import { buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { setAt } from "@/lib/admin-format";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import { restartDone, type RestartPage, restartPage } from "../../shared/restart";

const t = messages({
  en: {
    failed: "Something went wrong",
    heading: "Start over",
    lead: "To play this series again from a new save, reset your progress here first.",
    last: (at: string) => `You last reset it on ${at}.`,
    open: "Reset my progress",
    tournamentPc: "You have submitted your PC for the tournament, so your run is over and can't be reset.",
    title: "Reset your progress?",
    description: "This can't be undone, not even by an admin.",
    deleted: "Deleted from the site",
    deletedItems: ["Your run's points, with your gyms, deaths and blackouts", "Your posts in the feed", "Your live PC and your milestone snapshots, unless a league match already uses them", "Admin revives or gifts your game has not taken yet"],
    stays: "What stays",
    staysItems: ["Your place in the series and your exam pass", "Your game: you don't need to download it again", "The league results you already have"],
    kept: (names: string) => `Snapshots a league match already uses: ${names}. The new save can't replace them`,
    everyone: "Everyone will see in the feed that you started over.",
    save: "The save on your computer is not touched, but don't play it again: the site can't tell it from the new one.",
    order: "In this order",
    steps: ["Close the game.", "Reset your progress here.", "Open the game and choose “Nuevo juego”."],
    late: "If you have already started the new save, what it has sent so far is deleted too and won't be sent again.",
    tick: "I understand that my progress in this series is deleted for good",
    back: "Back",
    confirm: "Reset",
    doneTitle: "Your progress is reset",
    doneLead: "Now start your new save:",
    doneSteps: ["Open the game and choose “Nuevo juego”, not “Continuar”.", "Play as usual. Your new run reaches the site by itself.", "Don't load the old save again."],
    close: "Done",
  },
  es: {
    failed: "Algo ha fallado",
    heading: "Empezar de cero",
    lead: "Para volver a jugar esta serie con una partida nueva, reinicia antes tu progreso aquí.",
    last: (at: string) => `Lo reiniciaste por última vez el ${at}.`,
    open: "Reiniciar mi progreso",
    tournamentPc: "Ya has enviado tu PC para el torneo: tu partida ha terminado y no se puede reiniciar.",
    title: "¿Reiniciar tu progreso?",
    description: "No se puede deshacer, ni siquiera un admin puede.",
    deleted: "Se borra del sitio",
    deletedItems: ["Los puntos de tu partida, con tus gimnasios, muertes y derrotas", "Tus publicaciones del feed", "Tu PC en directo y tus capturas de cada hito, salvo las que ya use un combate de liga", "Las reanimaciones o regalos de un admin que tu juego aún no haya recibido"],
    stays: "Se queda",
    staysItems: ["Tu plaza en la serie y tu examen aprobado", "Tu juego: no hace falta volver a descargarlo", "Los resultados de liga que ya tienes"],
    kept: (names: string) => `Las capturas que ya usa un combate de liga: ${names}. La partida nueva no puede sustituirlas`,
    everyone: "Todos verán en el feed que has empezado de cero.",
    save: "La partida guardada en tu ordenador no se toca, pero no vuelvas a jugarla: el sitio no la distingue de la nueva.",
    order: "En este orden",
    steps: ["Cierra el juego.", "Reinicia aquí tu progreso.", "Abre el juego y elige «Nuevo juego»."],
    late: "Si ya has empezado la partida nueva, lo que haya enviado hasta ahora también se borra y no se volverá a enviar.",
    tick: "Entiendo que mi progreso en esta serie se borra para siempre",
    back: "Volver",
    confirm: "Reiniciar",
    doneTitle: "Tu progreso está reiniciado",
    doneLead: "Ahora empieza tu partida nueva:",
    doneSteps: ["Abre el juego y elige «Nuevo juego», no «Continuar».", "Juega con normalidad. Tu nueva partida llega sola al sitio.", "No vuelvas a cargar la partida anterior."],
    close: "Hecho",
  },
});

const boxTitle = "m-0 font-heading text-2xl leading-none font-normal";

function Listed({ title, items, className, ordered = false }: { title?: string; items: readonly string[]; className?: string; ordered?: boolean }) {
  const List = ordered ? "ol" : "ul";
  return (
    <div className="flex flex-col gap-1.5">
      {title && <h3 className={cn(boxTitle, className)}>{title}</h3>}
      <List className={cn("m-0 flex flex-col gap-1 rounded-xl border-3 bg-box py-2.5 pr-3.5 pl-8 text-[0.9375rem] leading-snug text-subtle", ordered ? "list-decimal" : "list-disc")}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </List>
    </div>
  );
}

export function Restart({ number, onReset }: { number: number; onReset: () => void }) {
  const path = `/series/${number}/restart`;
  const [page, setPage] = useState<RestartPage | null>(null);
  const [open, setOpen] = useState(false);
  const [ticked, setTicked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    api(path, restartPage).then(
      (next) => live && setPage(next),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [path]);

  function show(next: boolean) {
    if (busy) return;
    if (next) {
      setTicked(false);
      setDone(false);
      setError(null);
    }
    setOpen(next);
  }

  async function reset() {
    setBusy(true);
    setError(null);
    try {
      const { kept, at } = await api(path, restartDone, { method: "POST" });
      setPage((held) => held && { ...held, kept, last: at });
      setDone(true);
      onReset();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t.failed);
    }
    setBusy(false);
  }

  if (!page?.offered) return null;
  const stays = page.kept.length > 0 ? [...t.staysItems, t.kept(page.kept.join(", "))] : t.staysItems;
  return (
    <section aria-labelledby="restart" className="flex flex-col gap-3 border-t-3 pt-6">
      <h2 id="restart" className="m-0 font-heading text-[1.75rem] leading-none font-normal text-muted-foreground">
        {t.heading}
      </h2>
      <p className="m-0 text-[0.9375rem] text-subtle">
        {page.tournamentPc ? t.tournamentPc : t.lead} {page.last && t.last(setAt(page.last))}
      </p>
      {!page.tournamentPc && (
        <button type="button" onClick={() => show(true)} className={cn(riskClass(false), "self-start")}>
          {t.open}
        </button>
      )}
      <Dialog open={open} onOpenChange={show}>
        <DialogContent
          showCloseButton={false}
          className={cn(
            "flex max-h-[90svh] flex-col gap-4 border-3 bg-card px-0 pt-5.5 pb-0 text-base ring-0 sm:max-w-150",
            "max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none max-sm:border-b-0",
          )}
        >
          <div className="flex flex-col gap-1.5 px-6">
            <DialogTitle className="m-0 font-heading text-4xl leading-[0.9] font-normal">{done ? t.doneTitle : t.title}</DialogTitle>
            <DialogDescription className={cn("text-[0.9375rem]", done ? "text-subtle" : "font-bold text-destructive")}>{done ? t.doneLead : t.description}</DialogDescription>
          </div>
          {done ? (
            <div className="min-h-0 flex-1 overflow-y-auto px-6">
              <Listed items={t.doneSteps} ordered />
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6">
              <Listed title={t.deleted} items={t.deletedItems} className="text-destructive" />
              <Listed title={t.stays} items={stays} className="text-green" />
              <Listed title={t.order} items={t.steps} className="text-primary" ordered />
              <p className="m-0 text-[0.9375rem] text-subtle">{t.late}</p>
              <p className="m-0 text-[0.9375rem] text-subtle">{t.save}</p>
              <p className="m-0 text-[0.9375rem] font-bold text-white">{t.everyone}</p>
            </div>
          )}
          <div className="flex flex-col gap-3 border-t-3 px-6 pt-3.5 pb-5">
            {!done && (
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[0.9375rem] font-bold text-white">
                <input type="checkbox" checked={ticked} disabled={busy} onChange={(event) => setTicked(event.target.checked)} className="size-5.5 flex-none cursor-pointer accent-destructive outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
                {t.tick}
              </label>
            )}
            {error && (
              <p role="alert" className="m-0 text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="flex gap-2.5">
              <button type="button" disabled={busy} onClick={() => show(false)} className={buttonVariants({ className: "min-h-12.5 flex-1 text-[1.375rem] sm:text-[1.625rem]" })}>
                {done ? t.close : t.back}
              </button>
              {!done && (
                <button type="button" disabled={busy || !ticked} onClick={() => void reset()} className={buttonVariants({ variant: "go", className: "min-h-12.5 flex-[1.4] text-[1.375rem] sm:text-[1.625rem]" })}>
                  {t.confirm}
                </button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
