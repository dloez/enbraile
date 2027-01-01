import { Link, Outlet, useParams } from "@tanstack/react-router";
import { lazy, type ReactNode, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Cartridge } from "@/components/cartridge";
import { buttonClass } from "@/components/controls";
import { readPage } from "@/components/page";
import { SeriesHeaderFrame } from "@/components/page-frames";
import { PixelIcon } from "@/components/pixel-icon";
import { SCENE_LOOK, SceneArt } from "@/components/scene";
import { useMediaQuery } from "@/hooks/use-media-query";
import { ScenePodium, useLeague } from "@/league/summary";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { seriesRulesPage as rulesPage } from "@/lib/lazy-pages";
import { cn } from "@/lib/utils";
import { SeriesContext } from "@/series/series-context";
import { downloadLink } from "../../shared/games";
import { lang, messages } from "../../shared/i18n";
import { type SeriesBanner, type SeriesPage as Series, seriesPage } from "../../shared/series";
import { rulesIn, type SeriesRulesPage, seriesRulesPage } from "../../shared/series-rules";

const t = messages({
  en: {
    failed: "Something went wrong",
    download: "Download",
    items: "Items",
    changelog: "What's new",
    overview: "Overview",
    rules: "Rules",
    league: "League",
    pages: "Pages of the series",
    draft: "Draft",
  },
  es: {
    failed: "Algo ha fallado",
    download: "Descargar",
    items: "Objetos",
    changelog: "Novedades",
    overview: "Resumen",
    rules: "Reglas",
    league: "Liga",
    pages: "Páginas de la serie",
    draft: "Borrador",
  },
});

const Changelog = lazy(() => import("@/series/changelog").then((m) => ({ default: m.Changelog })));

type HeaderSeries = SeriesBanner & Pick<Series, "hasRules" | "canDownload" | "changelog" | "itemMaps">;

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

export function SeriesLayout() {
  const { number } = useParams({ from: "/series/$number" });
  return <SeriesPages key={number} number={number} />;
}

function SeriesPages({ number }: { number: string }) {
  const [series, setSeries] = useState<Series | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rules, setRules] = useState<SeriesRulesPage | null>(null);
  const [rulesError, setRulesError] = useState<string | null>(null);
  const reading = useRef<Promise<void> | null>(null);
  const path = `/series/${encodeURIComponent(number)}`;

  useEffect(() => {
    api(path, seriesPage).then(setSeries, (caught: unknown) => setError(message(caught)));
  }, [path]);

  const readRules = useCallback(() => {
    reading.current ??= api(`${path}/rules`, seriesRulesPage)
      .then(
        (read) => {
          setRules((held) => (held && JSON.stringify(held) === JSON.stringify(read) ? held : read));
          setRulesError(null);
        },
        (caught: unknown) => setRulesError(message(caught)),
      )
      .finally(() => (reading.current = null));
  }, [path]);

  const ahead = series?.hasRules === true && !rules && !rulesError;
  useEffect(() => {
    if (!ahead) return;
    rulesPage.load();
    readRules();
  }, [ahead, readRules]);

  useEffect(() => {
    if (!rules) return;
    const timer = setTimeout(() => void import("@/components/rules").then((m) => m.rulesBody(rulesIn(lang, rules))), 0);
    return () => clearTimeout(timer);
  }, [rules]);

  const { data: session } = authClient.useSession();
  const rounds = series?.milestones.some((m) => m.mark === "round") ?? false;
  const { league, gone, setPage } = useLeague(Number(number), series ? rounds : !error);
  const shown: HeaderSeries | null = series ?? (error && rules ? { ...rules, game: rules.game?.name ?? null, hasRules: true, canDownload: false, changelog: null, itemMaps: false } : null);

  return (
    <SeriesContext
      value={{
        series,
        error,
        league,
        gone,
        setLeague: setPage,
        reload: () => void api(path, seriesPage).then(setSeries, () => undefined),
        rules,
        rulesError,
        readRules,
      }}
    >
      {shown ? (
        <SeriesHeader
          series={shown}
          overview={series !== null}
          rounds={rounds}
          podium={league && <ScenePodium number={shown.number} league={league} scene={shown.scene} me={session?.user.id ?? null} />}
        />
      ) : (
        !error && <SeriesHeaderFrame />
      )}
      <Outlet />
    </SeriesContext>
  );
}

function SeriesHeader({ series, overview, rounds, podium }: { series: HeaderSeries; overview: boolean; rounds: boolean; podium: ReactNode }) {
  const look = SCENE_LOOK[series.scene];
  const desktop = useMediaQuery("(min-width: 40rem)");
  const [download, setDownload] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [news, setNews] = useState(false);
  const [first, ...rest] = (series.game ?? "").split(" + ");
  const params = { number: String(series.number) };
  const tabs = series.hasRules || rounds;
  const tab = {
    className: "inline-flex items-center rounded-t-lg border-3 border-b-0 px-4.5 font-heading text-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
    activeProps: { className: "min-h-11.75 border-red bg-background pb-0.75 text-white" },
    inactiveProps: { className: cn("mb-0.75 min-h-11", look.panel, look.tab) },
  };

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
    <section aria-labelledby="series-title" className={cn("relative flex-none overflow-hidden", look.ground)}>
      <SceneArt scene={series.scene} width={desktop ? 360 : 98} height={desktop ? 65 : 55} />
      <div className={cn(readPage, "relative min-h-55 items-start gap-4.5 pt-7 sm:min-h-72 sm:gap-5.5 sm:pt-10")}>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <h1 id="series-title" className={cn("m-0 font-heading text-[4.75rem] leading-[0.8] font-normal text-white sm:text-8xl", look.title)}>
            {series.name}
          </h1>
          {series.state === "draft" && <span className="rounded-md border-3 border-ink bg-yellow px-2.5 font-heading text-xl text-ink sm:text-2xl">{t.draft}</span>}
        </div>
        {series.game && (
          <div
            className={cn(
              "relative z-10 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border-3 p-2 pl-3 sm:gap-5.5 sm:p-2.5 sm:pl-3.5",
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
            {series.itemMaps && (
              <Link to="/series/$number/items" params={params} className={cn(buttonClass, look.button)}>
                <PixelIcon name="ball" className="size-4" />
                {t.items}
              </Link>
            )}
            {series.changelog !== null && (
              <button type="button" aria-haspopup="dialog" onClick={() => setNews(true)} className={cn(buttonClass, look.button)}>
                <PixelIcon name="menu" className="size-4" />
                {t.changelog}
              </button>
            )}
            {news && series.changelog !== null && (
              <Suspense>
                <Changelog version={series.changelog} open onOpenChange={setNews} />
              </Suspense>
            )}
          </div>
        )}
        {download && (
          <p role="alert" className="m-0 rounded-md bg-ink px-2 text-sm text-destructive">
            {download}
          </p>
        )}
        {tabs && (
          <nav aria-label={t.pages} className="relative z-10 mt-auto flex items-end gap-1.5">
            {overview && (
              <Link to="/series/$number" params={params} activeOptions={{ exact: true }} {...tab}>
                {t.overview}
              </Link>
            )}
            {series.hasRules && (
              <Link to="/series/$number/rules" params={params} {...tab}>
                {t.rules}
              </Link>
            )}
            {rounds && (
              <Link to="/series/$number/league" params={params} activeOptions={{ includeSearch: false }} {...tab}>
                {t.league}
              </Link>
            )}
          </nav>
        )}
        {podium}
      </div>
      {tabs && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 z-5 h-0.75 bg-red" />}
    </section>
  );
}
