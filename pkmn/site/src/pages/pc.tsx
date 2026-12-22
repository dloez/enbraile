import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Segmented } from "@/components/controls";
import { toolPage } from "@/components/page";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { GameIconsProvider } from "@/lib/item-icons";
import { cn } from "@/lib/utils";
import { syncedAgo } from "@/lib/records";
import { PcFrame } from "@/components/page-frames";
import { type BoxShow, SnapshotPc } from "@/components/pc/pc-box";
import { AddToTeam, useOwnTeams } from "@/teams/components/add-to-team";
import { boxKey, CompareStatsButton } from "@/teams/components/stats-compare-button";
import { SetMark, SetPicker, useSetChoice } from "@/teams/components/set-picker";
import { previewSet, useSavedSets } from "@/teams/sets";
import { MonTagBar, TagFilter } from "@/teams/components/tags";
import { tagMatch, useTags } from "@/teams/tags";
import { pokemonKey } from "../../shared/tags";
import { unpackPc, upToCap, type Mon } from "../../shared/mon";
import { localizePc } from "../../shared/describe";
import { messages } from "../../shared/i18n";
import { type PcPage as Pc, pcPage } from "../../shared/pc";

const t = messages({
  en: {
    failed: "Something went wrong",
    noSnapshot: "No snapshot yet",
    breadcrumb: "Breadcrumb",
    inSeries: (name: string, n: number) => `${name} in Series ${n}`,
    series: (n: number) => `Series ${n}`,
    profile: (name: string) => `${name}'s profile`,
    pc: (name: string) => `${name}'s PC`,
    you: "You",
    snapshot: "Snapshot",
    live: "Live",
  },
  es: {
    failed: "Algo ha salido mal",
    noSnapshot: "Aún no hay capturas",
    breadcrumb: "Ruta de navegación",
    inSeries: (name: string, n: number) => `${name} en la serie ${n}`,
    series: (n: number) => `Serie ${n}`,
    profile: (name: string) => `Perfil de ${name}`,
    pc: (name: string) => `PC de ${name}`,
    you: "Tú",
    snapshot: "Captura",
    live: "En directo",
  },
});

const FROM = "/players/$player/series/$number/pc";

const SHOWDOWN_GEN = 9;

const LIVE = "\u0000live";

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

export function PcPage() {
  const { player, number } = useParams({ from: FROM });
  const { snapshot, mon, pid, show: asked } = useSearch({ from: FROM });
  const navigate = useNavigate();
  const { data } = authClient.useSession();
  const [page, setPage] = useState<Pc | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mine = data?.user && !data.user.admin && data.user.id === player ? player : null;
  const teams = useOwnTeams(mine, page?.snapshotId ?? null);
  const saved = useSavedSets(data?.user !== undefined);
  const seriesSets = saved.sets.filter((set) => set.series === page?.series.number);
  const choice = useSetChoice(seriesSets);
  const tags = useTags(data?.user !== undefined);
  const [tagFilter, setTagFilter] = useState<string[]>([]);
  const mons = useMemo(() => (page?.pc ? unpackPc(page.pc).map((mon) => upToCap(mon, page.levelCap)) : null), [page]);

  useEffect(() => {
    let live = true;
    setError(null);
    const query = snapshot === undefined ? "" : `?snapshot=${encodeURIComponent(snapshot)}`;
    api(`/series/${encodeURIComponent(number)}/trainers/${encodeURIComponent(player)}/pc${query}`, pcPage).then(
      (next) => live && setPage({ ...next, pc: next.pc && localizePc(next.pc) }),
      (caught: unknown) => {
        if (!live) return;
        setPage(null);
        setError(message(caught));
      },
    );
    return () => {
      live = false;
    };
  }, [player, number, snapshot]);

  if (error) {
    return (
      <main className={cn(toolPage, "py-7 sm:py-9")}>
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      </main>
    );
  }
  if (!page) return <PcFrame />;
  const target = pid === undefined ? undefined : mons?.find((one) => one.personalId === pid);
  const show: BoxShow = asked ?? (target?.fainted ? "fainted" : "alive");
  const builds = mine ? page.snapshotId : null;
  const shownAt = page.milestone ?? (page.live?.shown ? LIVE : "");
  const box = page.snapshotId ?? page.milestone ?? (page.live?.shown ? `live:${page.player.id}` : "pc");
  const keyOf = (target: Mon) => pokemonKey(page.player.id, page.snapshotId ?? box, target);
  const choiceKey = (target: Mon) => `${shownAt}:${target.index}`;
  const matchOf = (target: Mon) => tagMatch(tagFilter, target.species.id, tags.stored(keyOf(target)), target.forbidden, seriesSets);
  const setOf = (target: Mon) => choice.of(choiceKey(target), target.species.id, matchOf(target)?.set ?? null);

  function pick(milestone: string) {
    void navigate({ to: FROM, params: { player, number }, search: { ...(milestone === LIVE ? {} : { snapshot: milestone }), ...(show === "alive" ? {} : { show }) } });
  }

  function choose(next: BoxShow) {
    void navigate({ to: FROM, params: { player, number }, search: { ...(snapshot === undefined ? {} : { snapshot }), ...(next === "alive" ? {} : { show: next }) }, replace: true });
  }

  return (
    <main className={cn(toolPage, "pt-5 lg:max-h-[calc(100svh-var(--nav))] lg:min-h-144 short:pt-3")}>
      <PcHead page={page} shown={shownAt} onPick={pick} />
      {page.pc && mons ? (
        <GameIconsProvider game={page.series.gameId}>
          <SnapshotPc
            key={shownAt}
            mons={mons}
            series={page.series.number}
            initial={target?.index ?? mon}
            show={show}
            onShow={choose}
            items={page.pc.items}
            setas={page.pc.setas}
            money={page.pc.money}
            tms={page.pc.tms}
            gaps={page.missing?.missing ?? []}
            filters={<TagFilter value={tagFilter} onChange={setTagFilter} />}
            filter={(mon) => matchOf(mon) !== null}
            mark={(mon) => {
              const set = matchOf(mon)?.set;
              return set ? <SetMark set={set} /> : null;
            }}
            top={(mon) => (
              <>
                <SetPicker
                  sets={choice.sets}
                  species={mon.species.id}
                  value={setOf(mon)}
                  onChange={(id) => choice.choose(choiceKey(mon), id)}
                  pokemonTags={tags.stored(keyOf(mon))}
                  forbidden={mon.forbidden}
                  onTags={saved.tag}
                />
                <MonTagBar tagKey={keyOf(mon)} forbidden={mon.forbidden} />
              </>
            )}
            view={(mon) => previewSet(mon, setOf(mon))}
            footer={(target) =>
              target.fainted ? null : (
                <div className="flex flex-none gap-2 border-t-3 px-4.5 py-3.5 short:py-2">
                  <CompareStatsButton
                    gen={SHOWDOWN_GEN}
                    sources={[{ kind: "box", id: box, name: t.pc(page.player.name), mons: mons.map((m) => (m.index === target.index ? previewSet(m, setOf(m)) : m)) }]}
                    start={[boxKey(box, target.index)]}
                    className="min-h-13 rounded-[10px] short:min-h-11"
                  />
                  {builds && <AddToTeam mon={target} snapshot={builds} teams={teams} set={setOf(target)} className="min-w-0 flex-1 border-t-0" />}
                </div>
              )
            }
          />
        </GameIconsProvider>
      ) : (
        <p className="my-6 rounded-2xl border-3 border-dashed border-cell-hi bg-box px-5 py-10 text-center font-heading text-3xl text-subtle">
          {t.noSnapshot}
        </p>
      )}
    </main>
  );
}

function PcHead({ page, shown, onPick }: { page: Pc; shown: string; onPick: (milestone: string) => void }) {
  const { data } = authClient.useSession();
  const you = data?.user.id === page.player.id;

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4 short:gap-y-2">
      <div className="flex min-w-0 flex-col gap-2 short:flex-row short:items-center short:gap-5">
        <nav aria-label={t.breadcrumb} className="flex font-heading text-[1.375rem]">
          <Link
            to="/players/$player/series/$number"
            params={{ player: page.player.id, number: String(page.series.number) }}
            aria-label={t.inSeries(page.player.name, page.series.number)}
            className="-my-2.5 flex min-h-11 items-center gap-2 text-primary decoration-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <svg viewBox="0 0 14 18" aria-hidden="true" className="h-3 w-2 fill-current">
              <path d="M12 2L2 9l10 7z" />
            </svg>
            {page.player.name}
          </Link>
          <span aria-hidden="true" className="mx-2 self-center text-faint">
            ·
          </span>
          <Link to="/series/$number" params={{ number: String(page.series.number) }} className="-my-2.5 flex min-h-11 items-center gap-2 text-primary decoration-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
            {t.series(page.series.number)}
          </Link>
        </nav>
        <div className="flex min-w-0 items-center gap-3.5">
          <Link to="/players/$player" params={{ player: page.player.id }} aria-label={t.profile(page.player.name)} className="flex-none rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <PlayerBadge name={page.player.name} colour={playerColour(page.player.name)} size="lg" />
          </Link>
          <h1 className="m-0 truncate font-heading text-5xl leading-[0.85] font-normal sm:text-6xl short:text-4xl">{t.pc(page.player.name)}</h1>
          {you && <span className="rounded-sm bg-yellow px-2 font-heading text-lg text-ink">{t.you}</span>}
        </div>
      </div>
      <div className="flex-1" />
      <div className="flex max-w-full flex-col items-end gap-2 max-sm:items-start short:flex-row-reverse short:items-center short:gap-4">
        <Segmented
          label={t.snapshot}
          size="lg"
          className="max-w-full flex-wrap"
          options={[...page.milestones.map((m) => ({ value: m.name, label: m.name, disabled: !m.taken })), ...(page.live ? [{ value: LIVE, label: t.live }] : [])]}
          value={shown}
          onChange={onPick}
        />
        {page.live?.shown && <span className="font-heading text-lg leading-none text-muted-foreground">{syncedAgo(page.live.syncedAt)}</span>}
      </div>
    </div>
  );
}
