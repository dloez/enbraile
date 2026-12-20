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
import { BadgeHead, BadgeRow, placeOf, type Stop, stopOf } from "@/series/badge-case";
import { badgeSet } from "@/series/badge-sets";
import { RouteMap } from "@/series/route-map";
import { PointsTable } from "@/league/points-table";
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
      <WrappedEntry series={series} open={series.state === "finished" || league?.page.tournament?.state === "started"} pending={series.state !== "finished" && !league && !gone} />
      {series.trainers.some((trainer) => trainer.points) && <PointsTable number={series.number} trainers={series.trainers} me={me} linked={series.milestones.some((m) => m.mark === "round")} champion={league?.page.tournament?.champion ?? null} />}
      <Trainers series={series} onChanged={reload} />
      {!gone && <RoundSection number={series.number} league={league} me={me} />}
    </main>
  );
}

function Trainers({ series, onChanged }: { series: Series; onChanged: () => void }) {
  const { data } = authClient.useSession();
  const me = data?.user.id ?? null;
  const [milestone, setMilestone] = useState<string | null>(null);
  const [uploadFor, setUploadFor] = useState<string | null>(null);
  const uploading = series.trainers.find((trainer) => trainer.id === uploadFor);
  const mine = series.trainers.find((trainer) => trainer.id === me);
  const admin = series.trainers.some((trainer) => trainer.sources);
  let round = 0;
  const stops: Stop[] = series.milestones.map((m) => ({ ...m, round: m.mark === "round" ? ++round : 0 }));
  const ordered = [...series.trainers].sort((a, b) => stopOf(b, stops) - stopOf(a, stops) || a.name.localeCompare(b.name));

  const set = badgeSet(series.game);
  const travellers = ordered.map((trainer) => ({ trainer, place: placeOf(trainer, stops, set) }));
  const [following, setFollowing] = useState<string | null>(null);
  const followed = travellers.find(({ trainer }) => trainer.id === following) ?? travellers.find(({ trainer }) => trainer.id === me) ?? travellers[0] ?? null;

  return (
    <section aria-labelledby="trainers-title" className="flex flex-col gap-3 sm:gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 id="trainers-title" className="m-0 font-heading text-[2.125rem] font-normal sm:text-4xl">
            {t.trainers}
          </h2>
          {series.milestones.length > 0 && (
            <SelectField
              label={t.snapshots}
              size="sm"
              value={milestone ?? ""}
              onChange={(next) => setMilestone(next || null)}
              all={t.latest}
              options={series.milestones.map((m) => ({ value: m.name, label: m.name }))}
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
      {stops.length > 0 && <RouteMap stops={stops} set={set} travellers={travellers} followed={followed} me={me} milestone={milestone} onPick={(next) => setMilestone(next === milestone ? null : next)} />}
      <div className="overflow-hidden rounded-2xl border-3 bg-card">
        <div className="sm:overflow-x-auto">
          <div className="sm:min-w-248">
            <BadgeHead admin={admin} />
            {travellers.map(({ trainer, place }, index) => (
              <BadgeRow
                key={trainer.id}
                seriesNumber={series.number}
                admin={admin}
                set={set}
                place={place}
                trainer={trainer}
                stops={stops}
                you={trainer.id === me}
                last={index === ordered.length - 1}
                milestone={milestone}
                onPick={setMilestone}
                onUpload={() => setUploadFor(trainer.id)}
                onChanged={onChanged}
                onFollow={setFollowing}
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
