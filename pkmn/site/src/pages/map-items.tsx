import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { fieldClass, Toggle } from "@/components/controls";
import { toolPage } from "@/components/page";
import { MapItemsFrame } from "@/components/page-frames";
import { SelectField } from "@/components/select-field";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import { MAP_ITEM_KINDS, mapItemsPage, spotCount, type ItemMap, type MapItemKind, type MapItemsPage as Page, type MapTrainer } from "../../shared/map-items";

const t = messages({
  en: {
    failed: "Something went wrong",
    breadcrumb: "Breadcrumb",
    series: (n: number) => `Series ${n}`,
    title: "Items",
    totals: (items: number, maps: number) => `${items} items on ${maps} maps`,
    wildTotal: (maps: number) => `${maps} maps with wild Pokémon`,
    kinds: "Kinds",
    wild: "Wild Pokémon",
    trainer: "Trainer",
    nobody: "No trainer",
    you: (name: string) => `${name} (you)`,
    unusedOnly: "Unused only",
    usedCount: (name: string, used: number, maps: number) => `${name} used ${used} of ${maps}`,
    used: "Used",
    unused: "Unused",
    usedBy: (name: string) => `Used by ${name}`,
    unusedBy: (name: string) => `Unused by ${name}`,
    search: "Search a map",
    maps: "Maps",
    noMatch: "No map matches",
    size: (width: number, height: number) => `${width} × ${height} tiles`,
    at: (x: number, y: number) => `${x}, ${y}`,
    board: (name: string) => `Where the items lie on ${name}`,
    kind: { ball: "Item ball", tm: "TM", stone: "Mega Stone", hidden: "Hidden item" } satisfies Record<MapItemKind, string>,
  },
  es: {
    failed: "Algo ha fallado",
    breadcrumb: "Ruta de navegación",
    series: (n: number) => `Serie ${n}`,
    title: "Objetos",
    totals: (items: number, maps: number) => `${items} objetos en ${maps} mapas`,
    wildTotal: (maps: number) => `${maps} mapas con Pokémon salvajes`,
    kinds: "Tipos",
    wild: "Pokémon salvajes",
    trainer: "Entrenador",
    nobody: "Ningún entrenador",
    you: (name: string) => `${name} (tú)`,
    unusedOnly: "Solo sin usar",
    usedCount: (name: string, used: number, maps: number) => `${name} ha usado ${used} de ${maps}`,
    used: "Usado",
    unused: "Sin usar",
    usedBy: (name: string) => `Usado por ${name}`,
    unusedBy: (name: string) => `Sin usar por ${name}`,
    search: "Busca un mapa",
    maps: "Mapas",
    noMatch: "Ningún mapa coincide",
    size: (width: number, height: number) => `${width} × ${height} casillas`,
    at: (x: number, y: number) => `${x}, ${y}`,
    board: (name: string) => `Dónde están los objetos en ${name}`,
    kind: { ball: "Objeto", tm: "MT", stone: "Megapiedra", hidden: "Objeto oculto" } satisfies Record<MapItemKind, string>,
  },
});

const FROM = "/series/$number/items";

const KIND_DOT: Record<MapItemKind, string> = {
  ball: "bg-spot-ball",
  tm: "bg-spot-tm",
  stone: "bg-spot-stone",
  hidden: "border-2 border-dashed border-spot-hidden bg-spot-hidden/25",
};

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function KindDot({ kind, className }: { kind: MapItemKind; className?: string }) {
  return <span aria-hidden="true" className={cn("inline-block size-3 flex-none rounded-full", KIND_DOT[kind], className)} />;
}

function MapName({ map }: { map: ItemMap }) {
  return (
    <span className="flex min-w-0 flex-col leading-tight">
      <span className="truncate font-bold">{map.name}</span>
      {map.area && <span className="truncate text-sm text-muted-foreground">{map.area}</span>}
    </span>
  );
}

function UseMark({ used, children }: { used: boolean; children: ReactNode }) {
  return <span className={cn("text-sm", used ? "text-muted-foreground" : "font-bold text-primary")}>{children}</span>;
}

function Board({ map, shown, picked, onPick }: { map: ItemMap; shown: ReadonlySet<MapItemKind>; picked: number | null; onPick: (index: number) => void }) {
  return (
    <div
      role="group"
      aria-label={t.board(map.name)}
      className="relative w-full overflow-hidden rounded-xl border-3 bg-box"
      style={{
        aspectRatio: `${map.width} / ${map.height}`,
        backgroundImage: "linear-gradient(var(--cell) 1px, transparent 1px), linear-gradient(90deg, var(--cell) 1px, transparent 1px)",
        backgroundSize: `${100 / map.width}% ${100 / map.height}%`,
      }}
    >
      {map.spots.map((spot, index) =>
        shown.has(spot.kind) ? (
          <button
            key={index}
            type="button"
            aria-label={`${t.kind[spot.kind]} · ${t.at(spot.x, spot.y)}`}
            aria-pressed={picked === index}
            onClick={() => onPick(index)}
            className={cn(
              "absolute grid size-5 -translate-1/2 cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              picked === index && "ring-3 ring-primary",
            )}
            style={{ left: `${((spot.x + 0.5) / map.width) * 100}%`, top: `${((spot.y + 0.5) / map.height) * 100}%` }}
          >
            <KindDot kind={spot.kind} className="size-3.5 shadow-[0_0_0_2px_var(--ink)]" />
          </button>
        ) : null,
      )}
    </div>
  );
}

export function MapItemsPage() {
  const { number } = useParams({ from: FROM });
  const { map: chosen } = useSearch({ from: FROM });
  const navigate = useNavigate();
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState<ReadonlySet<MapItemKind>>(() => new Set(MAP_ITEM_KINDS));
  const [wildShown, setWildShown] = useState(true);
  const [chosenTrainer, setChosenTrainer] = useState<string | null>(null);
  const [unusedOnly, setUnusedOnly] = useState(false);
  const [picked, setPicked] = useState<{ map: number; index: number } | null>(null);

  useEffect(() => {
    let live = true;
    setError(null);
    api(`/series/${encodeURIComponent(number)}/items`, mapItemsPage).then(
      (next) => live && setPage(next),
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

  const counts = useMemo(() => {
    const out: Record<MapItemKind, number> = { ball: 0, tm: 0, stone: 0, hidden: 0 };
    for (const map of page?.maps ?? []) for (const spot of map.spots) out[spot.kind] += 1;
    return out;
  }, [page]);

  const trainer: MapTrainer | null = useMemo(() => {
    const trainers = page?.trainers ?? [];
    if (chosenTrainer === null) return trainers.find((held) => held.you) ?? null;
    return trainers.find((held) => held.id === chosenTrainer) ?? null;
  }, [page, chosenTrainer]);
  const used = useMemo(() => new Set(trainer?.used ?? []), [trainer]);
  const filterUnused = trainer !== null && unusedOnly;

  const listed = useMemo(() => {
    const words = fold(query.trim());
    return (page?.maps ?? [])
      .map((map) => ({ map, count: map.spots.filter((spot) => shown.has(spot.kind)).length }))
      .filter(({ map, count }) => (filterUnused ? map.wild && !used.has(map.id) : count > 0 || (wildShown && map.wild)))
      .filter(({ map }) => !words || fold(`${map.name} ${map.area ?? ""}`).includes(words));
  }, [page, query, shown, wildShown, filterUnused, used]);

  if (error) {
    return (
      <main className={cn(toolPage, "pt-5 pb-10")}>
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      </main>
    );
  }
  if (!page) return <MapItemsFrame />;

  const itemMaps = page.maps.filter((held) => held.spots.length > 0).length;
  const wildMaps = page.maps.filter((held) => held.wild);

  const map = listed.find((held) => held.map.id === chosen)?.map ?? listed[0]?.map ?? null;
  const here = map && picked?.map === map.id ? picked.index : null;
  const pickSpot = (index: number) => map && setPicked({ map: map.id, index });
  const pick = (id: number) => void navigate({ to: FROM, params: { number }, search: { map: id }, replace: true });
  const toggle = (kind: MapItemKind) =>
    setShown((now) => {
      const next = new Set(now);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });

  return (
    <main className={cn(toolPage, "gap-4 pt-5 pb-10 lg:max-h-[calc(100svh-var(--nav))] lg:min-h-144")}>
      <div className="flex min-w-0 flex-col gap-2">
        <nav aria-label={t.breadcrumb} className="flex font-heading text-[1.375rem]">
          <Link
            to="/series/$number"
            params={{ number: String(page.number) }}
            className="-my-2.5 flex min-h-11 items-center gap-2 text-primary decoration-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <svg viewBox="0 0 14 18" aria-hidden="true" className="h-3 w-2 fill-current">
              <path d="M12 2L2 9l10 7z" />
            </svg>
            {t.series(page.number)}
          </Link>
        </nav>
        <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
          <h1 className="m-0 font-heading text-5xl leading-[0.85] font-normal sm:text-6xl">{t.title}</h1>
          <span className="text-muted-foreground tabular-nums">{t.totals(spotCount(page.maps), itemMaps)}</span>
          {wildMaps.length > 0 && <span className="text-muted-foreground tabular-nums">{t.wildTotal(wildMaps.length)}</span>}
        </div>
      </div>
      <div role="group" aria-label={t.kinds} className="flex flex-wrap gap-2">
        {MAP_ITEM_KINDS.map((kind) => (
          <Toggle key={kind} pressed={shown.has(kind)} onChange={() => toggle(kind)}>
            <KindDot kind={kind} className="shadow-[0_0_0_2px_var(--ink)]" />
            {t.kind[kind]}
            <span className="tabular-nums">{counts[kind]}</span>
          </Toggle>
        ))}
        {wildMaps.length > 0 && (
          <Toggle pressed={wildShown} onChange={setWildShown}>
            {t.wild}
            <span className="tabular-nums">{wildMaps.length}</span>
          </Toggle>
        )}
      </div>
      {page.trainers.length > 0 && wildMaps.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <SelectField
            label={t.trainer}
            value={trainer?.id ?? ""}
            all={t.nobody}
            size="sm"
            onChange={(next) => setChosenTrainer(next)}
            options={page.trainers.map((held) => ({ value: held.id, label: held.you ? t.you(held.name) : held.name }))}
          />
          {trainer && (
            <>
              <Toggle pressed={unusedOnly} onChange={setUnusedOnly}>
                {t.unusedOnly}
                <span className="tabular-nums">{wildMaps.filter((held) => !used.has(held.id)).length}</span>
              </Toggle>
              <span className="text-muted-foreground tabular-nums">{t.usedCount(trainer.name, wildMaps.filter((held) => used.has(held.id)).length, wildMaps.length)}</span>
            </>
          )}
        </div>
      )}
      <div className="flex flex-col gap-4 lg:min-h-0 lg:flex-1 lg:flex-row lg:gap-6">
        <section aria-label={t.maps} className="flex max-h-80 flex-none flex-col gap-2 overflow-hidden rounded-2xl border-3 bg-card p-3 lg:max-h-none lg:w-80">
          <label className={fieldClass}>
            <span className="sr-only">{t.search}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.search}
              className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-faint"
            />
          </label>
          <ul className="m-0 flex min-h-0 flex-1 list-none flex-col overflow-y-auto p-0">
            {listed.length === 0 && <li className="px-2 py-3 text-muted-foreground">{t.noMatch}</li>}
            {listed.map(({ map: held, count }) => (
              <li key={held.id}>
                <button
                  type="button"
                  aria-current={held.id === map?.id ? "true" : undefined}
                  onClick={() => pick(held.id)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-left outline-none hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50",
                    held.id === map?.id && "bg-accent",
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <MapName map={held} />
                  </span>
                  {trainer && held.wild && <UseMark used={used.has(held.id)}>{used.has(held.id) ? t.used : t.unused}</UseMark>}
                  {count > 0 && <span className="text-sm text-muted-foreground tabular-nums">{count}</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
        {map && (
          <section aria-labelledby="map-title" className="flex min-w-0 flex-1 flex-col gap-3 rounded-2xl border-3 bg-card p-4 lg:overflow-y-auto">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 id="map-title" className="m-0 font-heading text-3xl font-normal">
                {map.name}
              </h2>
              {map.area && <span className="text-muted-foreground">{map.area}</span>}
              <span className="text-sm text-muted-foreground tabular-nums">{t.size(map.width, map.height)}</span>
              {trainer && map.wild && <UseMark used={used.has(map.id)}>{used.has(map.id) ? t.usedBy(trainer.name) : t.unusedBy(trainer.name)}</UseMark>}
            </div>
            <div className="mx-auto w-full" style={{ maxWidth: `min(50rem, calc((100svh - 28rem) * ${map.width / map.height}))` }}>
              <Board map={map} shown={shown} picked={here} onPick={pickSpot} />
            </div>
            <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-1.5 p-0">
              {map.spots.map((spot, index) =>
                shown.has(spot.kind) ? (
                  <li key={index}>
                    <button
                      type="button"
                      aria-pressed={here === index}
                      onClick={() => pickSpot(index)}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-2 rounded-lg border bg-box px-2.5 py-1.5 text-left outline-none hover:border-cell-hi focus-visible:ring-3 focus-visible:ring-ring/50",
                        here === index && "border-primary",
                      )}
                    >
                      <KindDot kind={spot.kind} />
                      <span className="min-w-0 flex-1 truncate">{t.kind[spot.kind]}</span>
                      <span className="text-sm text-muted-foreground tabular-nums">{t.at(spot.x, spot.y)}</span>
                    </button>
                  </li>
                ) : null,
              )}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
