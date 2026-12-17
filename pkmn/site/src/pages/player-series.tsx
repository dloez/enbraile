import { Link, useLocation, useParams, useSearch } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";
import { buttonClass } from "@/components/controls";
import { toolPage } from "@/components/page";
import { MonSprite } from "@/components/pc/mon-sprite";
import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { useMediaQuery } from "@/hooks/use-media-query";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { money, playTime } from "@/lib/records";
import { cn } from "@/lib/utils";
import { PlayerSeriesFrame } from "@/components/page-frames";
import { Restart } from "@/series/restart";
import { messages } from "../../shared/i18n";
import { type FallenMon, type JourneyPage, type JourneyRecord, journeyPage } from "../../shared/journey";

const t = messages({
  en: {
    failed: "Something went wrong",
    breadcrumb: "Breadcrumb",
    series: (n: number) => `Series ${n}`,
    profileOf: (name: string) => `${name}'s profile`,
    title: (name: string, n: number) => `${name} in Series ${n}`,
    you: "You",
    pcOf: (name: string) => `${name}'s PC`,
    latest: (milestone: string) => `${milestone} · latest`,
    playTime: "Play time",
    badges: "Badges",
    money: "Money",
    pokedex: "Pokédex",
    owned: (n: number) => `${n} owned`,
    seen: (n: string) => `${n} seen`,
    battles: "Trainer battles",
    wonLost: "won – lost",
    blackouts: "Blackouts",
    journey: "Journey",
    records: "Records at each milestone",
    pcAt: (name: string, milestone: string) => `${name}'s PC at ${milestone}`,
    fainted: "Fainted",
    fallen: "Fallen",
    until: (milestone: string) => `Up to ${milestone}`,
    all: "See all",
    level: (level: number | null) => `Lv. ${level ?? "?"}`,
    by: (milestone: string) => `by ${milestone}`,
  },
  es: {
    failed: "Algo ha fallado",
    breadcrumb: "Ruta de navegación",
    series: (n: number) => `Serie ${n}`,
    profileOf: (name: string) => `Perfil de ${name}`,
    title: (name: string, n: number) => `${name} en la Serie ${n}`,
    you: "Tú",
    pcOf: (name: string) => `PC de ${name}`,
    latest: (milestone: string) => `${milestone} · última`,
    playTime: "Tiempo de juego",
    badges: "Medallas",
    money: "Dinero",
    pokedex: "Pokédex",
    owned: (n: number) => `${n} capturados`,
    seen: (n: string) => `${n} vistos`,
    battles: "Combates de entrenador",
    wonLost: "ganados – perdidos",
    blackouts: "Desmayos",
    journey: "Viaje",
    records: "Registros en cada hito",
    pcAt: (name: string, milestone: string) => `PC de ${name} en ${milestone}`,
    fainted: "Debilitados",
    fallen: "Caídos",
    until: (milestone: string) => `Hasta ${milestone}`,
    all: "Ver todos",
    level: (level: number | null) => `Nv. ${level ?? "?"}`,
    by: (milestone: string) => `hasta ${milestone}`,
  },
});

const FROM = "/players/$player/series/$number";

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

export function PlayerSeriesPage() {
  const { player, number } = useParams({ from: FROM });
  const { until } = useSearch({ from: FROM });
  const hash = useLocation({ select: (location) => location.hash });
  const [page, setPage] = useState<JourneyPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { data } = authClient.useSession();
  const you = data?.user.id === player;
  const path = `/series/${encodeURIComponent(number)}/trainers/${encodeURIComponent(player)}/journey${until === undefined ? "" : `?until=${encodeURIComponent(until)}`}`;
  const reload = () => void api(path, journeyPage).then(setPage, (caught: unknown) => setError(message(caught)));

  useEffect(() => {
    let live = true;
    setPage(null);
    setError(null);
    api(path, journeyPage).then(
      (next) => live && setPage(next),
      (caught: unknown) => live && setError(message(caught)),
    );
    return () => {
      live = false;
    };
  }, [path]);

  useEffect(() => {
    if (page && hash) document.getElementById(hash)?.scrollIntoView();
  }, [page, hash]);

  if (error) {
    return (
      <main className={cn(toolPage, "py-7 sm:py-9")}>
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      </main>
    );
  }
  if (!page) return <PlayerSeriesFrame />;

  return (
    <main className={cn(toolPage, "gap-6 pt-3 pb-9 sm:gap-7 sm:pt-5 sm:pb-10")}>
      <Head page={page} />
      <Journey page={page} />
      <Fallen page={page} />
      {you && <Restart key={page.series.number} number={page.series.number} onReset={reload} />}
    </main>
  );
}

function Head({ page }: { page: JourneyPage }) {
  const { data } = authClient.useSession();
  const you = data?.user.id === page.player.id;
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-6">
      <div className="flex min-w-0 flex-col gap-2">
        <nav aria-label={t.breadcrumb} className="-my-2.5 flex items-center gap-2.5 font-heading text-[1.375rem] sm:my-0">
          <Link
            to="/players/$player"
            params={{ player: page.player.id }}
            className="flex min-h-11 items-center gap-2 text-primary decoration-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-0"
          >
            <svg viewBox="0 0 14 18" aria-hidden="true" className="h-3 w-2 fill-current">
              <path d="M12 2L2 9l10 7z" />
            </svg>
            {page.player.name}
          </Link>
          <span aria-hidden="true" className="text-faint">
            ·
          </span>
          <Link
            to="/series/$number"
            params={{ number: String(page.series.number) }}
            className="flex min-h-11 items-center text-primary decoration-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-0"
          >
            {t.series(page.series.number)}
          </Link>
        </nav>
        <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
          <Link to="/players/$player" params={{ player: page.player.id }} aria-label={t.profileOf(page.player.name)} className="flex-none rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <PlayerBadge name={page.player.name} colour={playerColour(page.player.name)} size="lg" />
          </Link>
          <h1 className="m-0 min-w-0 font-heading text-[2.75rem] leading-[0.85] font-normal sm:text-6xl">
            {t.title(page.player.name, page.series.number)}
          </h1>
          {you && <span className="flex-none rounded-sm bg-yellow px-2 font-heading text-lg text-ink">{t.you}</span>}
        </div>
      </div>
      <div className="hidden flex-1 sm:block" />
      <Link
        to="/players/$player/series/$number/pc"
        params={{ player: page.player.id, number: String(page.series.number) }}
        search={{}}
        className={cn(buttonClass, "min-h-13 justify-start px-4 sm:px-4.5")}
      >
        <PixelIcon name="monitor" className="size-4.5 text-primary" />
        {t.pcOf(page.player.name)}
        {page.latest && (
          <span className="ml-auto rounded-[5px] bg-ink px-2 text-xl leading-6.5 text-subtle sm:ml-1">{t.latest(page.latest)}</span>
        )}
      </Link>
    </div>
  );
}

type Row = { label: string; cell: (r: JourneyRecord) => { main: string; sub?: string; alarm?: boolean; subAlarm?: boolean } };

function count(n: number | null): string {
  return n === null ? "—" : String(n);
}

function Journey({ page }: { page: JourneyPage }) {
  const desktop = useMediaQuery("(min-width: 40rem)");
  const n = page.columns.length;
  const template = desktop ? `200px repeat(${n}, minmax(96px, 1fr))` : `120px repeat(${n}, 92px)`;
  const previous = (index: number) => page.columns.slice(0, index).findLast((c) => c.record !== null)?.record ?? null;
  const rows: Row[] = [
    { label: t.playTime, cell: (r) => ({ main: playTime(r.playTime) }) },
    { label: t.badges, cell: (r) => ({ main: r.badgeSlots === 0 ? "—" : `${r.badges} / ${r.badgeSlots}` }) },
    { label: t.money, cell: (r) => ({ main: money(r.money) }) },
    { label: t.pokedex, cell: (r) => (r.owned === null ? { main: "—" } : { main: t.owned(r.owned), sub: t.seen(count(r.seen)) }) },
    { label: t.battles, cell: (r) => ({ main: `${count(r.trainerBattlesWon)} – ${count(r.trainerBattlesLost)}`, sub: t.wonLost }) },
    { label: t.blackouts, cell: (r) => ({ main: count(r.blackouts) }) },
  ];
  const sticky = "sticky left-0 z-1 border-r-3 sm:static sm:border-r-0";

  return (
    <>
      <h2 id="journey" className="-mb-3 scroll-mt-4 font-heading text-[2.125rem] font-normal sm:-mb-3.5 sm:text-[2.375rem]">
        {t.journey}
      </h2>
      <section aria-labelledby="journey" className="overflow-hidden rounded-[18px] border-3 bg-card">
        <div
          role="table"
          aria-label={t.records}
          tabIndex={desktop ? undefined : 0}
          className="overflow-x-auto tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <div role="row" className="grid w-max border-b-3 bg-box sm:w-auto" style={{ gridTemplateColumns: template }}>
            <span role="columnheader" className={cn(sticky, "bg-box")} />
            {page.columns.map((column) => (
              <span key={column.milestone} role="columnheader" className="flex">
                {column.record ? (
                  <Link
                    to="/players/$player/series/$number/pc"
                    params={{ player: page.player.id, number: String(page.series.number) }}
                    search={{ snapshot: column.milestone }}
                    aria-label={t.pcAt(page.player.name, column.milestone)}
                    title={t.pcAt(page.player.name, column.milestone)}
                    className="flex min-h-13 flex-1 items-center justify-center gap-1.5 font-heading text-xl whitespace-nowrap text-foreground outline-none hover:bg-row-hi focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset sm:min-h-13.5 sm:gap-2 sm:text-[1.375rem]"
                  >
                    {column.milestone}
                    <svg viewBox="0 0 14 18" aria-hidden="true" className="h-2.5 w-1.75 fill-primary">
                      <path d="M2 2l10 7-10 7z" />
                    </svg>
                  </Link>
                ) : (
                  <span className="flex min-h-13 flex-1 items-center justify-center font-heading text-xl whitespace-nowrap text-faint sm:min-h-13.5 sm:text-[1.375rem]">
                    {column.milestone}
                  </span>
                )}
              </span>
            ))}
          </div>
          {rows.map((row) => (
            <JourneyRow key={row.label} label={row.label} template={template} sticky={sticky}>
              {page.columns.map((column) => (
                <Cell key={column.milestone} value={column.record && row.cell(column.record)} />
              ))}
            </JourneyRow>
          ))}
          <JourneyRow label={t.fainted} template={template} sticky={sticky}>
            {page.columns.map((column, index) => {
              const r = column.record;
              const before = previous(index);
              const added = r && before ? r.fainted - before.fainted : 0;
              return (
                <Cell
                  key={column.milestone}
                  value={r && { main: String(r.fainted), alarm: r.fainted > 0, sub: added > 0 ? `+${added}` : undefined, subAlarm: true }}
                />
              );
            })}
          </JourneyRow>
        </div>
      </section>
    </>
  );
}

function JourneyRow({ label, template, sticky, children }: { label: string; template: string; sticky: string; children: ReactNode }) {
  return (
    <div role="row" className="grid w-max border-b sm:w-auto" style={{ gridTemplateColumns: template }}>
      <span
        role="rowheader"
        className={cn(
          sticky,
          "flex min-h-13 items-center bg-card px-3 font-heading text-xl leading-none text-muted-foreground sm:min-h-13.5 sm:px-5 sm:text-[1.375rem] sm:whitespace-nowrap",
        )}
      >
        {label}
      </span>
      {children}
    </div>
  );
}

function Cell({ value }: { value: { main: string; sub?: string; alarm?: boolean; subAlarm?: boolean } | null }) {
  if (!value) {
    return (
      <span role="cell" className="flex items-center justify-center px-1.5 py-1.5 text-[0.9375rem] font-bold text-faint sm:px-2 sm:text-base">
        —
      </span>
    );
  }
  return (
    <span role="cell" className="flex flex-col items-center justify-center px-1.5 py-1.5 leading-[1.15] whitespace-nowrap sm:px-2">
      <span className={cn("text-[0.9375rem] font-bold sm:text-base", value.alarm ? "text-destructive" : "text-foreground")}>{value.main}</span>
      {value.sub && (
        <span className={cn("text-xs font-bold sm:text-[0.8125rem]", value.subAlarm ? "text-destructive" : "text-muted-foreground")}>
          {value.sub}
        </span>
      )}
    </span>
  );
}

function Fallen({ page }: { page: JourneyPage }) {
  const { fallen, until } = page;
  return (
    <section aria-labelledby="fallen" className="flex flex-col gap-3 sm:gap-3.5">
      <div className="flex items-baseline gap-3 sm:gap-3.5">
        <h2 id="fallen" className="m-0 scroll-mt-4 font-heading text-[2.125rem] font-normal sm:text-[2.375rem]">
          {t.fallen}
        </h2>
        <span className="font-heading text-[1.75rem] text-muted-foreground sm:text-3xl">{fallen.length}</span>
        {until && (
          <>
            <span className="rounded-sm bg-cell px-2 font-heading text-xl text-subtle">{t.until(until)}</span>
            <Link
              to="/players/$player/series/$number"
              params={{ player: page.player.id, number: String(page.series.number) }}
              search={{}}
              hash="fallen"
              className="font-heading text-xl text-primary decoration-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {t.all}
            </Link>
          </>
        )}
      </div>
      {fallen.length > 0 && (
        <div className="flex flex-col gap-2.5 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] sm:gap-3.5">
          {fallen.map((mon, index) => (
            <FallenCard key={index} mon={mon} />
          ))}
        </div>
      )}
    </section>
  );
}

function FallenCard({ mon }: { mon: FallenMon }) {
  return (
    <div className="flex items-center gap-3.5 rounded-[18px] border-3 bg-card py-2.5 pr-3.5 pl-2.5 sm:gap-4 sm:py-3 sm:pr-4.5 sm:pl-3">
      <span className="grid size-16 flex-none place-items-center overflow-hidden rounded-xl bg-box sm:size-18">
        <MonSprite mon={mon} className="size-full object-contain opacity-60 grayscale" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate font-heading text-[1.75rem] leading-[0.9] sm:text-3xl">{mon.nickname ?? mon.name}</span>
        <span className="text-sm font-bold text-muted-foreground">
          {mon.name} · {t.level(mon.level)}
        </span>
        <span className="flex items-center self-start rounded-full bg-destructive-soft px-2.5 py-0.5 font-heading text-xl leading-none text-destructive">
          {mon.from ? `${mon.from} → ${mon.to}` : t.by(mon.to)}
        </span>
      </span>
    </div>
  );
}
