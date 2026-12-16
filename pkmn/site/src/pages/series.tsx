import { Link, useParams } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";
import { buttonClass } from "@/components/controls";
import { readPage } from "@/components/page";
import { Rules } from "@/components/rules";
import { Cartridge } from "@/components/cartridge";
import { PixelIcon } from "@/components/pixel-icon";
import { SeriesFrame } from "@/components/page-frames";
import { SCENE_LOOK, SceneArt } from "@/components/scene";
import { UploadDialog } from "@/components/upload-dialog";
import { SnapshotDownload } from "@/series/snapshot-download";
import { WrappedEntry } from "@/series/wrapped-entry";
import { SelectField } from "@/components/select-field";
import { BadgeHead, BadgeRow, badgeSet, type Stop, stopOf } from "@/series/badge-case";
import { useMediaQuery } from "@/hooks/use-media-query";
import { RoundSection, ScenePodium, useLeague } from "@/league/summary";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { downloadLink } from "../../shared/games";
import { lang, messages } from "../../shared/i18n";
import { type SeriesPage as Series, seriesPage } from "../../shared/series";

const t = messages({
  en: {
    failed: "Something went wrong",
    download: "Download",
    items: "Items",
    rules: "Rules",
    trainers: "Trainers",
    upload: "Upload snapshot",
    snapshots: "Snapshots",
    latest: "Latest",
  },
  es: {
    failed: "Algo ha fallado",
    download: "Descargar",
    items: "Objetos",
    rules: "Reglas",
    trainers: "Entrenadores",
    upload: "Subir captura",
    snapshots: "Capturas",
    latest: "Últimas",
  },
});

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

export function SeriesPage() {
  const { number } = useParams({ from: "/series/$number" });
  const [series, setSeries] = useState<Series | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSeries(null);
    setError(null);
    api(`/series/${encodeURIComponent(number)}`, seriesPage).then(setSeries, (caught: unknown) => setError(message(caught)));
  }, [number]);

  function reload() {
    api(`/series/${encodeURIComponent(number)}`, seriesPage).then(setSeries, () => undefined);
  }

  const { data: session } = authClient.useSession();
  const me = session?.user.id ?? null;
  const { league, gone } = useLeague(Number(number), series ? series.milestones.some((m) => m.mark === "round") : true);

  if (error) {
    return (
      <main className={cn(readPage, "py-7 sm:py-9")}>
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      </main>
    );
  }
  if (!series) return <SeriesFrame />;
  const entry = <WrappedEntry series={series} open={series.state === "finished" || league?.page.cup?.state === "started"} pending={series.state !== "finished" && !league && !gone} />;

  return (
    <>
      <SeriesHeader series={series} podium={
          league && <ScenePodium number={series.number} league={league} scene={series.scene} me={me} />
        } />
      <main className={cn(readPage, "flex-none gap-3 pt-5 pb-6 sm:gap-3.5 sm:pt-6 sm:pb-8")}>
        {entry}
        {!gone && <RoundSection number={series.number} league={league} me={me} />}
        <Trainers series={series} onChanged={reload} />
      </main>
      {!series.settings && <Rules rules={lang === "es" ? series.rulesEs || series.rules : series.rules || series.rulesEs} />}
    </>
  );
}

function SeriesHeader({ series, podium }: { series: Series; podium: ReactNode }) {
  const look = SCENE_LOOK[series.scene];
  const desktop = useMediaQuery("(min-width: 40rem)");
  const [download, setDownload] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [first, ...rest] = (series.game ?? "").split(" + ");

  async function fetchGame() {
    setBusy(true);
    setDownload(null);
    try {
      const { url } = await api(`/series/${series.number}/download`, downloadLink);
      window.location.assign(url);
    } catch (caught) {
      setDownload(message(caught));
    }
    setBusy(false);
  }

  return (
    <section aria-labelledby="series-title" className={cn("relative h-55 overflow-hidden sm:h-65", look.ground)}>
      <SceneArt scene={series.scene} width={desktop ? 360 : 98} height={desktop ? 65 : 55} />
      <div className={cn(readPage, "relative h-full items-start gap-4.5 pt-7 sm:gap-5.5 sm:pt-10")}>
        <h1
          id="series-title"
          className={cn("m-0 font-heading text-[4.75rem] leading-[0.8] font-normal text-white sm:text-8xl", look.title)}
        >
          {series.name}
        </h1>
        {series.game && (
          <div
            className={cn(
              "flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border-3 p-2 pl-3 sm:gap-5.5 sm:p-2.5 sm:pl-3.5",
              look.panel,
            )}
          >
            <span className="flex items-center gap-2.5 sm:gap-3">
              <Cartridge name={series.game} className="size-8.5 sm:size-10" />
              <span className="flex flex-col leading-tight">
                <span className="text-[1.0625rem] font-extrabold sm:text-xl">{first}</span>
                {rest.length > 0 && <span className={cn("text-sm font-bold", look.panelSub)}>{rest.join(" + ")}</span>}
              </span>
            </span>
            {series.canDownload && (
              <button type="button" disabled={busy} onClick={() => void fetchGame()} className={cn(buttonClass, look.button)}>
                <PixelIcon name="download" className="size-4" />
                {t.download}
              </button>
            )}
            {series.settings && (
              <Link to="/series/$number/rules" params={{ number: String(series.number) }} className={cn(buttonClass, look.button)}>
                <PixelIcon name="menu" className="size-4" />
                {t.rules}
              </Link>
            )}
            {series.itemMaps && (
              <Link to="/series/$number/items" params={{ number: String(series.number) }} className={cn(buttonClass, look.button)}>
                <PixelIcon name="ball" className="size-4" />
                {t.items}
              </Link>
            )}
          </div>
        )}
        {download && (
          <p role="alert" className="m-0 rounded-md bg-ink px-2 text-sm text-destructive">
            {download}
          </p>
        )}
        {podium}
      </div>
    </section>
  );
}

function Trainers({ series, onChanged }: { series: Series; onChanged: () => void }) {
  const { data } = authClient.useSession();
  const me = data?.user.id ?? null;
  const [choice, setMilestone] = useState<string | null | undefined>(undefined);
  const saved = new Set(series.trainers.flatMap((trainer) => trainer.snapshots.map((s) => s.milestone)));
  const milestone = choice === undefined ? (series.milestones.findLast((m) => saved.has(m.name))?.name ?? null) : choice;
  const [uploadFor, setUploadFor] = useState<string | null>(null);
  const uploading = series.trainers.find((trainer) => trainer.id === uploadFor);
  const mine = series.trainers.find((trainer) => trainer.id === me);
  const admin = series.trainers.some((trainer) => trainer.sources);
  const scored = series.ingestion === "automatic" && series.settings !== null;
  let round = 0;
  const stops: Stop[] = series.milestones
    .filter((m) => m.roundGymId === null)
    .map((m) => ({ ...m, round: m.mark === "round" ? ++round : 0, submitted: series.milestones.find((one) => one.roundGymId === m.id)?.name ?? null }));
  const ordered = [...series.trainers].sort((a, b) => stopOf(b, stops) - stopOf(a, stops) || a.name.localeCompare(b.name));

  return (
    <section aria-labelledby="trainers-title" className="flex flex-col gap-3 sm:gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 id="trainers-title" className="m-0 font-heading text-[2.125rem] font-normal sm:text-4xl">
            {t.trainers}
          </h2>
          {saved.size > 0 && (
            <SelectField
              label={t.snapshots}
              size="sm"
              value={milestone ?? ""}
              onChange={(next) => setMilestone(next || null)}
              all={t.latest}
              options={series.milestones.filter((m) => saved.has(m.name)).map((m) => ({ value: m.name, label: m.name }))}
            />
          )}
        </span>
        {mine && (
          <span className="flex flex-wrap gap-2">
            {mine.canUpload && (
              <button type="button" aria-haspopup="dialog" onClick={() => setUploadFor(mine.id)} className={cn(buttonClass, "min-h-11 px-3.5 text-xl")}>
                <PixelIcon name="upload" className="size-4 text-primary" />
                {t.upload}
              </button>
            )}
            <SnapshotDownload seriesNumber={series.number} trainer={mine} className="min-h-11 px-3.5 text-xl" />
          </span>
        )}
      </div>
      <div className="overflow-hidden rounded-2xl border-3 bg-card">
        <div className="sm:overflow-x-auto">
          <div className="sm:min-w-288">
            <BadgeHead stops={stops} admin={admin} scored={scored} milestone={milestone} saved={saved} onPick={(next) => setMilestone(next === milestone ? null : next)} />
            {ordered.map((trainer, index) => (
              <BadgeRow
                key={trainer.id}
                seriesNumber={series.number}
                admin={admin}
                scored={scored}
                set={badgeSet(series.game)}
                trainer={trainer}
                stops={stops}
                you={trainer.id === me}
                last={index === ordered.length - 1}
                milestone={milestone}
                onPick={setMilestone}
                onUpload={() => setUploadFor(trainer.id)}
                onChanged={onChanged}
              />
            ))}
          </div>
        </div>
      </div>
      {uploading && (
        <UploadDialog
          open
          onOpenChange={(next) => !next && setUploadFor(null)}
          seriesNumber={series.number}
          trainer={uploading}
          forOther={uploading.id !== me}
          milestones={stops.map((stop) => stop.name)}
          onSaved={onChanged}
        />
      )}
    </section>
  );
}
