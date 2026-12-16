import { useParams } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/controls";
import { GateHeader } from "@/components/gate-header";
import { SeriesRulesFrame } from "@/components/page-frames";
import { readPage } from "@/components/page";
import { PixelIcon } from "@/components/pixel-icon";
import { buttonVariants } from "@/components/ui/button";
import { UploadDialog } from "@/components/upload-dialog";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import * as z from "zod";
import { messages } from "../../shared/i18n";
import { type SaveGatePage as Gate, saveGatePage } from "../../shared/save-gate";

const t = messages({
  en: {
    failed: "Something went wrong",
    title: "Where do you start from?",
    lead: "This series was already running when you were added. Before you enter, upload your save or say you start from the beginning.",
    uploadTitle: "I have a save",
    uploadText: "Your save goes in at the milestone you have reached.",
    upload: "Upload a save",
    freshTitle: "I start from scratch",
    freshText: "You enter with no snapshot. Your choice is kept with its date, and only an admin can undo it.",
    fresh: "Start from the beginning",
    confirm: "Confirm: from the beginning",
  },
  es: {
    failed: "Algo ha fallado",
    title: "¿Desde dónde empiezas?",
    lead: "Esta serie ya estaba en curso cuando te añadieron. Antes de entrar, sube tu partida o di que empiezas desde el principio.",
    uploadTitle: "Tengo una partida",
    uploadText: "Tu partida se guarda en el hito al que has llegado.",
    upload: "Subir una partida",
    freshTitle: "Empiezo de cero",
    freshText: "Entras sin ninguna captura. Tu elección queda guardada con su fecha y solo un admin puede deshacerla.",
    fresh: "Empezar desde el principio",
    confirm: "Confirmar: desde el principio",
  },
});

const message = (caught: unknown) => (caught instanceof Error ? caught.message : t.failed);

export function SaveGatePage() {
  const { number } = useParams({ strict: false });
  const path = `/series/${encodeURIComponent(number ?? "")}/save-gate`;
  const [gate, setGate] = useState<Gate | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saved = useRef(false);

  useEffect(() => {
    api(path, saveGatePage).then(
      (page) => {
        setGate(page);
        if (!page.owed) void authClient.refresh();
      },
      (caught: unknown) => setError(message(caught)),
    );
  }, [path]);

  async function startFresh() {
    if (!confirming) return setConfirming(true);
    setBusy(true);
    setError(null);
    try {
      await api(path, z.object({}), { method: "POST" });
    } catch (caught) {
      setError(message(caught));
    }
    await authClient.refresh();
    setConfirming(false);
    setBusy(false);
  }

  const alert = error && (
    <p role="alert" className="m-0 text-destructive">
      {error}
    </p>
  );
  if (!gate) return error ? <main className={cn(readPage, "py-7 sm:py-9")}>{alert}</main> : <SeriesRulesFrame />;

  return (
    <>
      <GateHeader series={gate} />
      <main className={cn(readPage, "flex-none gap-5 pt-5 pb-10 sm:gap-6 sm:pt-6 sm:pb-14")}>
        <div className="flex flex-col gap-1.5">
          <h2 className="m-0 font-heading text-[2.125rem] font-normal sm:text-4xl">{t.title}</h2>
          <p className="m-0 max-w-[75ch] text-subtle">{t.lead}</p>
        </div>
        {alert}
        <div className="grid gap-4 sm:grid-cols-2">
          <Choice title={t.uploadTitle} text={t.uploadText}>
            <button type="button" aria-haspopup="dialog" disabled={busy} onClick={() => setUploading(true)} className={cn(buttonVariants({ variant: "go" }), "min-h-13 w-full px-5 text-2xl")}>
              <PixelIcon name="upload" className="size-4" />
              {t.upload}
            </button>
          </Choice>
          <Choice title={t.freshTitle} text={t.freshText}>
            <button type="button" disabled={busy} onClick={() => void startFresh()} className={cn(buttonClass, "min-h-13 w-full justify-center px-5 text-2xl", confirming && "ring-3 ring-primary")}>
              {confirming ? t.confirm : t.fresh}
            </button>
          </Choice>
        </div>
      </main>
      {uploading && (
        <UploadDialog
          open
          onOpenChange={(next) => {
            if (next) return;
            setUploading(false);
            if (saved.current) void authClient.refresh();
          }}
          seriesNumber={gate.number}
          trainer={gate.trainer}
          forOther={false}
          milestones={gate.milestones}
          onSaved={() => {
            saved.current = true;
          }}
        />
      )}
    </>
  );
}

function Choice({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-2xl border-3 bg-card px-4.5 py-4.5 sm:px-6 sm:py-5.5">
      <h3 className="m-0 font-heading text-3xl leading-none font-normal text-white">{title}</h3>
      <p className="m-0 flex-1 text-subtle">{text}</p>
      {children}
    </section>
  );
}
