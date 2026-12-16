import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/controls";
import { readPage } from "@/components/page";
import { PixelIcon } from "@/components/pixel-icon";
import { SeriesFrame } from "@/components/page-frames";
import { UploadDialog } from "@/components/upload-dialog";
import { SnapshotDownload } from "@/series/snapshot-download";
import { useSeries } from "@/series/series-context";
import { WrappedEntry } from "@/series/wrapped-entry";
import { SelectField } from "@/components/select-field";
import { BadgeHead, BadgeRow, badgeSet, type Stop, stopOf } from "@/series/badge-case";
import { RoundSection } from "@/league/summary";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import type { SeriesPage as Series } from "../../shared/series";

const t = messages({
  en: {
    trainers: "Trainers",
    upload: "Upload snapshot",
    snapshots: "Snapshots",
    latest: "Latest",
  },
  es: {
    trainers: "Entrenadores",
    upload: "Subir captura",
    snapshots: "Capturas",
    latest: "Últimas",
  },
});

export function SeriesPage() {
  const { series, error, league, gone, reload } = useSeries();
  const { data: session } = authClient.useSession();
  const me = session?.user.id ?? null;
  const returning = useRef(series !== null);

  useEffect(() => {
    if (returning.current) reload();
    returning.current = false;
  }, [reload]);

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
  return (
    <main className={cn(readPage, "flex-none gap-3 pt-5 pb-6 sm:gap-3.5 sm:pt-6 sm:pb-8")}>
      <WrappedEntry series={series} open={series.state === "finished" || league?.page.cup?.state === "started"} pending={series.state !== "finished" && !league && !gone} />
      {!gone && <RoundSection number={series.number} league={league} me={me} />}
      <Trainers series={series} onChanged={reload} />
    </main>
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
  const scored = series.settings !== null;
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
