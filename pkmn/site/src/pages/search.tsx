import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { buttonClass } from "@/components/controls";
import { toolPage } from "@/components/page";
import { PcFrame } from "@/components/page-frames";
import { PcBox, SummaryAside, SummarySheet, summaryWidth } from "@/components/pc/pc-box";
import { Placeholder } from "@/components/placeholder";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { SelectField } from "@/components/select-field";
import { useMediaQuery } from "@/hooks/use-media-query";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { searchPage, type SearchPage as Page, type SearchHolder, type SearchTrainer } from "../../shared/search";
import { unpackPc, upToCap, type BagTm, type Mon } from "../../shared/mon";
import type { BoxRule } from "../../shared/pool";
import type { BoxMon, MoveFilter } from "@/components/pc/pc-box";
import { localizePc, localizeSearch } from "../../shared/describe";
import { messages } from "../../shared/i18n";
import { pcPage } from "../../shared/pc";
import { MonTagBar, TagFilter } from "@/teams/components/tags";
import { tagMatch, useTags } from "@/teams/tags";
import { useSavedSets } from "@/teams/sets";
import { SetMark } from "@/teams/components/set-picker";
import { pokemonKey } from "../../shared/tags";
import type { ExportGap } from "../../shared/snapshot";

const t = messages({
  en: {
    failed: "Something went wrong",
    pcAt: (name: string, milestone: string | null) => `${name}'s PC · ${milestone ?? "Live"}`,
    breadcrumb: "Breadcrumb",
    series: (n: number) => `Series ${n}`,
    title: "Abilities & moves",
    trainer: "Trainer",
    allTrainers: "All trainers",
    noPick: "No Pokémon picked",
  },
  es: {
    failed: "Algo ha salido mal",
    pcAt: (name: string, milestone: string | null) => `PC de ${name} · ${milestone ?? "En directo"}`,
    breadcrumb: "Ruta de navegación",
    series: (n: number) => `Serie ${n}`,
    title: "Habilidades y movimientos",
    trainer: "Entrenador",
    allTrainers: "Todos los entrenadores",
    noPick: "Ningún Pokémon elegido",
  },
});

const FROM = "/series/$number/search";

type SeriesMon = Omit<SearchHolder, "moves"> & BoxMon & { fainted: boolean; own: number; trainer: SearchTrainer };

type Held = { mons: Mon[]; tms: BagTm[]; gaps: ExportGap[] };

function clean(search: { ability?: string; move?: string; learns?: BoxRule }) {
  return {
    ...(search.ability ? { ability: search.ability } : {}),
    ...(search.move ? { move: search.move } : {}),
    ...(search.move && search.learns && search.learns !== "any" ? { learns: search.learns } : {}),
  };
}

function inPc(mons: readonly Mon[], selected: SeriesMon): Mon | undefined {
  const live = selected.trainer.milestone === null && selected.personalId !== null;
  return live ? mons.find((mon) => mon.personalId === selected.personalId) : mons[selected.own];
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

export function SearchPage() {
  const { number } = useParams({ from: FROM });
  const { ability, move, learns } = useSearch({ from: FROM });
  const navigate = useNavigate();
  const wide = useMediaQuery("(min-width: 64rem)");
  const { data } = authClient.useSession();
  const you = data?.user.id;
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trainer, setTrainer] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  const tags = useTags();
  const [tagFilter, setTagFilter] = useState<string[]>([]);
  const saved = useSavedSets(true);
  const matchOf = (mon: SeriesMon) =>
    tagMatch(tagFilter, mon.species.id, tags.stored(pokemonKey(mon.trainer.player.id, mon.trainer.source, { personalId: mon.personalId, index: mon.own })), mon.forbidden, saved.sets.filter((set) => set.series === page?.series.number));
  const [held, setHeld] = useState<Record<string, Held>>({});

  useEffect(() => {
    let live = true;
    setError(null);
    api(`/series/${encodeURIComponent(number)}/search`, searchPage).then(
      (next) => live && setPage(localizeSearch(next)),
      (caught: unknown) => {
        if (!live) return;
        setPage(null);
        setError(message(caught));
      },
    );
    return () => {
      live = false;
    };
  }, [number]);

  const mons = useMemo<SeriesMon[]>(() => {
    if (!page) return [];
    const trainers = [...page.trainers].sort((a, b) => Number(b.player.id === you) - Number(a.player.id === you));
    let at = 0;
    const named = (ids: readonly string[]) => ids.map((id) => ({ id, name: page.moves[id] ?? id }));
    return trainers.flatMap((t) =>
      t.mons.map(({ moves, ...m }) =>
        upToCap(
          {
            ...m,
            learnable: moves && { current: named(moves.current), relearner: named(moves.relearner), tms: named(moves.tms), levels: moves.levels },
            index: at++,
            own: m.index,
            fainted: false,
            trainer: t,
          },
          t.levelCap,
        ),
      ),
    );
  }, [page, you]);

  const selected = mons.find((m) => m.index === picked);
  const tagBar = selected && (
    <MonTagBar tagKey={pokemonKey(selected.trainer.player.id, selected.trainer.source, { personalId: selected.personalId, index: selected.own })} forbidden={selected.forbidden} />
  );
  const owner = selected?.trainer;
  const full = owner && held[owner.player.id];
  const summary = selected && full ? inPc(full.mons, selected) : undefined;

  useEffect(() => {
    if (!owner || held[owner.player.id]) return;
    let live = true;
    const id = owner.player.id;
    api(`/series/${encodeURIComponent(number)}/trainers/${encodeURIComponent(id)}/pc${owner.milestone === null ? "" : `?snapshot=${encodeURIComponent(owner.milestone)}`}`, pcPage).then(
      (next) => {
        if (!live || !next.pc) return;
        const pc = localizePc(next.pc);
        setHeld((now) => ({ ...now, [id]: { mons: unpackPc(pc).map((mon) => upToCap(mon, next.levelCap)), tms: pc.tms, gaps: next.missing?.missing ?? [] } }));
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [owner, held, number]);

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

  const series = page.series.number;
  const go = (next: { ability?: string; move?: string; learns?: BoxRule }) =>
    void navigate({ to: FROM, params: { number }, search: (now) => clean({ ...now, ...next }), replace: true });
  const moveFilter: MoveFilter = { move: move ?? "", rule: learns ?? "any" };
  const footer = selected && (
    <div className="flex-none border-t-3 px-4.5 py-3.5">
      <Link
        to="/players/$player/series/$number/pc"
        params={{ player: selected.trainer.player.id, number }}
        search={selected.trainer.milestone !== null ? { snapshot: selected.trainer.milestone, mon: selected.own } : selected.personalId !== null ? { pid: selected.personalId } : { mon: selected.own }}
        className={cn(buttonClass, "w-full justify-start gap-3")}
      >
        <PlayerBadge name={selected.trainer.player.name} colour={playerColour(selected.trainer.player.name)} size="xs" />
        <span className="min-w-0 flex-1 truncate text-left">
          {t.pcAt(selected.trainer.player.name, selected.trainer.milestone)}
        </span>
        <ArrowRight className="size-4 flex-none text-primary" aria-hidden="true" />
      </Link>
    </div>
  );

  return (
    <main className={cn(toolPage, "pt-5 lg:max-h-[calc(100svh-var(--nav))] lg:min-h-144 short:pt-3")}>
      <div className="flex min-w-0 flex-col gap-2 short:flex-row short:items-center short:gap-5">
        <nav aria-label={t.breadcrumb} className="flex font-heading text-[1.375rem]">
          <Link
            to="/series/$number"
            params={{ number: String(series) }}
            className="-my-2.5 flex min-h-11 items-center gap-2 text-primary decoration-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <svg viewBox="0 0 14 18" aria-hidden="true" className="h-3 w-2 fill-current">
              <path d="M12 2L2 9l10 7z" />
            </svg>
            {t.series(series)}
          </Link>
        </nav>
        <h1 className="m-0 font-heading text-5xl leading-[0.85] font-normal sm:text-6xl short:text-4xl">{t.title}</h1>
      </div>
      <div className="flex flex-1 gap-6 pt-3.5 pb-3 sm:pb-6 lg:min-h-0 short:gap-4 short:pt-2.5 short:pb-3">
        <PcBox
          mons={mons}
          selected={picked}
          onPick={setPicked}
          ability={ability ?? ""}
          onAbility={(next) => go({ ability: next })}
          move={moveFilter}
          onMove={(next) => go({ move: next.move, learns: next.rule })}
          filter={(mon) => (!trainer || mon.trainer.player.id === trainer) && matchOf(mon) !== null}
          mark={(mon) => {
            const set = matchOf(mon)?.set;
            return (
              <span className="flex gap-0.5">
                <PlayerBadge name={mon.trainer.player.name} colour={playerColour(mon.trainer.player.name)} size="cell" />
                {set && <SetMark set={set} />}
              </span>
            );
          }}
          filters={
            <>
              <SelectField
                label={t.trainer}
                value={trainer}
                onChange={setTrainer}
                all={t.allTrainers}
                options={page.trainers.map((t) => ({ value: t.player.id, label: t.player.name }))}
              />
              <TagFilter value={tagFilter} onChange={setTagFilter} />
            </>
          }
        />
        {wide &&
          (summary ? (
            <SummaryAside mon={summary} tms={full?.tms ?? []} gaps={full?.gaps} series={series} top={tagBar} footer={footer} />
          ) : selected ? (
            <Placeholder className={cn("sticky top-4 max-h-[calc(100svh-2rem)] flex-none self-start rounded-[18px] lg:self-stretch", summaryWidth)} />
          ) : (
            <p className={cn("sticky top-4 m-0 grid max-h-[calc(100svh-2rem)] flex-none place-items-center self-start rounded-[18px] border-3 border-dashed border-cell-hi bg-box px-5 text-center font-heading text-3xl text-subtle lg:self-stretch", summaryWidth)}>
              {t.noPick}
            </p>
          ))}
      </div>
      {!wide && <SummarySheet mon={summary} tms={full?.tms ?? []} gaps={full?.gaps} series={series} top={tagBar} open={summary !== undefined} onClose={() => setPicked(null)} footer={footer} />}
    </main>
  );
}
