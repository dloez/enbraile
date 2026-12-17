import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fieldClass, Toggle } from "@/components/controls";
import { toolPage } from "@/components/page";
import { MapItemsFrame } from "@/components/page-frames";
import { SelectField } from "@/components/select-field";
import { buttonVariants } from "@/components/ui/button";
import { api, apiUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import { MAP_ART_TILE, MAP_ITEM_KINDS, mapItemsPage, spotCount, type ItemMap, type MapItemKind, type MapItemsPage as Page, type MapTrainer } from "../../shared/map-items";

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
    size: (width: number, height: number) => `${width} × ${height}`,
    sizeLabel: (width: number, height: number) => `${width} by ${height} tiles`,
    at: (x: number, y: number) => `${x}, ${y}`,
    board: (name: string) => `The map of ${name}`,
    back: "Maps",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "Fit",
    drag: "Drag to move the map",
    objects: "Objects on this map",
    noObjects: "Nothing of a shown kind on this map",
    noMap: "Pick a map from the list",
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
    size: (width: number, height: number) => `${width} × ${height}`,
    sizeLabel: (width: number, height: number) => `${width} por ${height} casillas`,
    at: (x: number, y: number) => `${x}, ${y}`,
    board: (name: string) => `El mapa de ${name}`,
    back: "Mapas",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    fit: "Ajustar",
    drag: "Arrastra para mover el mapa",
    objects: "Objetos en este mapa",
    noObjects: "Nada de un tipo mostrado en este mapa",
    noMap: "Elige un mapa de la lista",
    kind: { ball: "Objeto", tm: "MT", stone: "Megapiedra", hidden: "Objeto oculto" } satisfies Record<MapItemKind, string>,
  },
});

const FROM = "/series/$number/items";

const ZOOM_STEP = 1.25;

const MOST_ZOOM = 8;

const KIND_DOT: Record<MapItemKind, string> = {
  ball: "bg-spot-ball",
  tm: "bg-spot-tm",
  stone: "bg-spot-stone",
  hidden: "border-2 border-dashed border-spot-hidden bg-spot-hidden/25",
};

type Pin = { key: string; kind: MapItemKind; x: number; y: number };

type View = { x: number; y: number; scale: number };

function pinsOf(map: ItemMap): Pin[] {
  return map.spots.map((spot, index) => ({ key: spot.event === undefined ? `spot-${index}` : `event-${spot.event}`, kind: spot.kind, x: spot.x, y: spot.y }));
}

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

function useFillHeight() {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    if (!node) return;
    const measure = () => setTop(Math.max(0, Math.round(node.getBoundingClientRect().top + window.scrollY)));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [node]);
  return { ref: setNode, height: `calc(100svh - ${top}px)` };
}

const zoomButton = cn(buttonVariants({ size: "icon" }), "size-10 flex-none");

function MapView({
  map,
  src,
  pins,
  picked,
  focus,
  onPick,
  onBack,
}: {
  map: ItemMap;
  src: string | null;
  pins: Pin[];
  picked: string | null;
  focus: { key: string; at: number } | null;
  onPick: (key: string) => void;
  onBack: () => void;
}) {
  const board = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View>({ x: 0, y: 0, scale: 1 });
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const fitted = useRef(true);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const width = map.width * MAP_ART_TILE;
  const height = map.height * MAP_ART_TILE;
  const fitScale = box.w > 0 && box.h > 0 ? Math.min(box.w / width, box.h / height) : 1;
  const least = Math.min(fitScale, 1) / 2;

  useLayoutEffect(() => {
    const node = board.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setBox({ w: node.clientWidth, h: node.clientHeight }));
    observer.observe(node);
    setBox({ w: node.clientWidth, h: node.clientHeight });
    return () => observer.disconnect();
  }, []);

  const fit = useCallback(() => {
    fitted.current = true;
    setView({ scale: fitScale, x: (box.w - width * fitScale) / 2, y: (box.h - height * fitScale) / 2 });
  }, [box.w, box.h, width, height, fitScale]);

  useLayoutEffect(() => {
    fitted.current = true;
  }, [map.id]);

  useLayoutEffect(() => {
    if (fitted.current) fit();
  }, [map.id, fit]);

  const zoomAt = useCallback(
    (factor: number, cx: number, cy: number) => {
      fitted.current = false;
      setView((now) => {
        const scale = Math.max(least, Math.min(MOST_ZOOM, now.scale * factor));
        const ratio = scale / now.scale;
        return { scale, x: cx - (cx - now.x) * ratio, y: cy - (cy - now.y) * ratio };
      });
    },
    [least],
  );

  useEffect(() => {
    const node = board.current;
    if (!node) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = node.getBoundingClientRect();
      zoomAt(Math.exp(-event.deltaY * 0.0015), event.clientX - rect.left, event.clientY - rect.top);
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [zoomAt]);

  const latest = useRef({ pins, box });
  latest.current = { pins, box };

  useEffect(() => {
    if (!focus) return;
    const { pins: held, box: size } = latest.current;
    const pin = held.find((one) => one.key === focus.key);
    if (!pin) return;
    fitted.current = false;
    setView((now) => ({ ...now, x: size.w / 2 - (pin.x + 0.5) * MAP_ART_TILE * now.scale, y: size.h / 2 - (pin.y + 0.5) * MAP_ART_TILE * now.scale }));
  }, [focus]);

  const local = (event: ReactPointerEvent) => {
    const rect = board.current!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("[data-pin]")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, local(event));
  };

  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const at = local(event);
    setHover({ x: Math.floor((at.x - view.x) / (MAP_ART_TILE * view.scale)), y: Math.floor((at.y - view.y) / (MAP_ART_TILE * view.scale)) });
    const held = pointers.current;
    const before = held.get(event.pointerId);
    if (!before) return;
    if (held.size === 1) {
      fitted.current = false;
      setView((now) => ({ ...now, x: now.x + at.x - before.x, y: now.y + at.y - before.y }));
    } else if (held.size === 2) {
      const other = [...held].find(([id]) => id !== event.pointerId)?.[1];
      if (other) {
        const was = Math.hypot(before.x - other.x, before.y - other.y);
        const is = Math.hypot(at.x - other.x, at.y - other.y);
        if (was > 0) zoomAt(is / was, (at.x + other.x) / 2, (at.y + other.y) / 2);
      }
    }
    held.set(event.pointerId, at);
  };

  const up = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
  };

  const centre = () => ({ x: box.w / 2, y: box.h / 2 });
  const inside = hover && hover.x >= 0 && hover.y >= 0 && hover.x < map.width && hover.y < map.height;

  return (
    <>
      <div className="flex h-16 flex-none items-center gap-3 border-b-3 px-3 max-[45rem]:h-26 max-[45rem]:flex-wrap max-[45rem]:content-center max-[45rem]:gap-y-1.5">
        <button type="button" onClick={onBack} className={cn(buttonVariants(), "min-h-10 flex-none px-3 text-xl min-[45rem]:hidden")}>
          ← {t.back}
        </button>
        <div className="flex min-w-0 flex-1 flex-col leading-tight max-[45rem]:order-last max-[45rem]:basis-full">
          <span className="truncate text-sm text-muted-foreground">{map.area ?? "\u00a0"}</span>
          <h2 id="map-title" className="m-0 truncate font-heading text-2xl leading-none font-normal">
            {map.name}
          </h2>
        </div>
        <span aria-label={t.sizeLabel(map.width, map.height)} className="flex-none text-sm whitespace-nowrap text-muted-foreground tabular-nums max-[45rem]:hidden">
          {t.size(map.width, map.height)}
        </span>
        <div className="ml-auto flex flex-none gap-1.5">
          <button type="button" aria-label={t.zoomOut} onClick={() => zoomAt(1 / ZOOM_STEP, centre().x, centre().y)} className={zoomButton}>
            −
          </button>
          <button type="button" aria-label={t.zoomIn} onClick={() => zoomAt(ZOOM_STEP, centre().x, centre().y)} className={zoomButton}>
            +
          </button>
          <button type="button" onClick={fit} className={cn(buttonVariants(), "min-h-10 flex-none px-3 text-xl")}>
            {t.fit}
          </button>
        </div>
      </div>
      <div
        ref={board}
        role="group"
        aria-label={t.board(map.name)}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={() => setHover(null)}
        className="relative min-h-0 flex-1 cursor-grab touch-none overflow-hidden rounded-b-xl bg-ink select-none active:cursor-grabbing"
      >
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{
            width,
            height,
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            backgroundColor: src ? undefined : "var(--box)",
            backgroundImage: src ? undefined : "linear-gradient(var(--cell) 1px, transparent 1px), linear-gradient(90deg, var(--cell) 1px, transparent 1px)",
            backgroundSize: src ? undefined : `${MAP_ART_TILE}px ${MAP_ART_TILE}px`,
          }}
        >
          {src && <img key={src} src={src} alt="" draggable={false} width={width} height={height} className="block size-full max-w-none [image-rendering:pixelated]" />}
        </div>
        {pins.map((pin) => (
          <button
            key={pin.key}
            type="button"
            data-pin=""
            aria-label={`${t.kind[pin.kind]} · ${t.at(pin.x, pin.y)}`}
            aria-pressed={picked === pin.key}
            onClick={() => onPick(pin.key)}
            className={cn(
              "absolute grid size-6 -translate-1/2 cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              picked === pin.key && "z-10 ring-3 ring-primary",
            )}
            style={{ left: view.x + (pin.x + 0.5) * MAP_ART_TILE * view.scale, top: view.y + (pin.y + 0.5) * MAP_ART_TILE * view.scale }}
          >
            <KindDot kind={pin.kind} className="size-4 shadow-[0_0_0_2px_var(--ink)]" />
          </button>
        ))}
        <span className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-ink/85 px-2 py-0.5 text-sm text-subtle tabular-nums">
          {inside ? t.at(hover.x, hover.y) : t.drag}
        </span>
      </div>
    </>
  );
}

export function MapItemsPage() {
  const { number } = useParams({ from: FROM });
  const { map: chosen } = useSearch({ from: FROM });
  const navigate = useNavigate();
  const { ref, height } = useFillHeight();
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState<ReadonlySet<MapItemKind>>(() => new Set(MAP_ITEM_KINDS));
  const [wildShown, setWildShown] = useState(true);
  const [chosenTrainer, setChosenTrainer] = useState<string | null>(null);
  const [unusedOnly, setUnusedOnly] = useState(false);
  const [picked, setPicked] = useState<{ map: number; key: string } | null>(null);
  const [focus, setFocus] = useState<{ key: string; at: number } | null>(null);
  const [viewing, setViewing] = useState(chosen !== undefined);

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

  const map = listed.find((held) => held.map.id === chosen)?.map ?? listed[0]?.map ?? null;
  const pins = useMemo(() => (map ? pinsOf(map).filter((pin) => shown.has(pin.kind)) : []), [map, shown]);
  const art = page?.art ?? null;
  const mapId = map?.id;

  useEffect(() => {
    if (mapId !== undefined) document.querySelector('aside [aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [mapId, page]);
  const src = map && art?.maps.includes(map.id) ? apiUrl(`/series/${encodeURIComponent(number)}/items/art/${art.version}/${map.id}.png`) : null;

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
  const here = map && picked?.map === map.id ? picked.key : null;
  const pickPin = (key: string) => {
    if (!map) return;
    setPicked({ map: map.id, key });
    document.getElementById(`pin-row-${key}`)?.scrollIntoView({ block: "nearest" });
  };
  const pickRow = (key: string) => {
    if (!map) return;
    setPicked({ map: map.id, key });
    setFocus({ key, at: Date.now() });
  };
  const pick = (id: number) => {
    setViewing(true);
    void navigate({ to: FROM, params: { number }, search: { map: id }, replace: true });
  };
  const toggle = (kind: MapItemKind) =>
    setShown((now) => {
      const next = new Set(now);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });

  return (
    <main ref={ref} style={{ height }} className={cn(toolPage, "min-h-[30rem] flex-none py-3 sm:py-4")}>
      <div
        className={cn(
          "grid min-h-0 flex-1 gap-3 sm:gap-4",
          viewing ? "grid-rows-[minmax(0,1fr)_38%]" : "grid-rows-[minmax(0,1fr)]",
          "min-[45rem]:grid-cols-[17.5rem_minmax(0,1fr)] min-[45rem]:grid-rows-[minmax(0,1fr)_40%]",
          "min-[68.75rem]:grid-cols-[18.75rem_minmax(0,1fr)_20rem] min-[68.75rem]:grid-rows-[minmax(0,1fr)]",
        )}
      >
        <aside
          aria-label={t.maps}
          className={cn(
            "flex min-h-0 min-w-0 flex-col overflow-y-auto rounded-2xl border-3 bg-card min-[45rem]:row-span-2 min-[68.75rem]:row-span-1",
            viewing && "max-[45rem]:hidden",
          )}
        >
          <div className="flex flex-none flex-col gap-3 p-3">
            <nav aria-label={t.breadcrumb} className="flex font-heading text-xl">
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
            <div className="flex flex-col gap-1">
              <h1 className="m-0 font-heading text-5xl leading-[0.85] font-normal">{t.title}</h1>
              <span className="text-sm text-muted-foreground tabular-nums">{t.totals(spotCount(page.maps), itemMaps)}</span>
              {wildMaps.length > 0 && <span className="text-sm text-muted-foreground tabular-nums">{t.wildTotal(wildMaps.length)}</span>}
            </div>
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
            <div role="group" aria-label={t.kinds} className="flex flex-wrap gap-1.5">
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
              <div className="flex flex-col gap-2">
                <SelectField
                  label={t.trainer}
                  value={trainer?.id ?? ""}
                  all={t.nobody}
                  size="sm"
                  onChange={(next) => setChosenTrainer(next)}
                  options={page.trainers.map((held) => ({ value: held.id, label: held.you ? t.you(held.name) : held.name }))}
                  className="w-full justify-between"
                />
                {trainer && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <Toggle pressed={unusedOnly} onChange={setUnusedOnly}>
                      {t.unusedOnly}
                      <span className="tabular-nums">{wildMaps.filter((held) => !used.has(held.id)).length}</span>
                    </Toggle>
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {t.usedCount(trainer.name, wildMaps.filter((held) => used.has(held.id)).length, wildMaps.length)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
          <ul className="m-0 flex min-h-48 flex-1 list-none flex-col overflow-y-auto border-t-3 p-1.5">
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
        </aside>
        <section
          aria-labelledby={map ? "map-title" : undefined}
          className={cn(
            "flex min-h-0 min-w-0 flex-col rounded-2xl border-3 bg-card min-[45rem]:col-start-2 min-[45rem]:row-start-1",
            !viewing && "max-[45rem]:hidden",
          )}
        >
          {map ? (
            <MapView map={map} src={src} pins={pins} picked={here} focus={focus} onPick={pickPin} onBack={() => setViewing(false)} />
          ) : (
            <p className="m-auto p-4 text-muted-foreground">{t.noMap}</p>
          )}
        </section>
        <section
          aria-labelledby="objects-title"
          className={cn(
            "flex min-h-0 min-w-0 flex-col overflow-y-auto rounded-2xl border-3 bg-card min-[45rem]:col-start-2 min-[45rem]:row-start-2 min-[68.75rem]:col-start-3 min-[68.75rem]:row-start-1",
            !viewing && "max-[45rem]:hidden",
          )}
        >
          <div className="sticky top-0 z-10 flex flex-none items-baseline justify-between gap-2 border-b-3 bg-card px-3 py-2.5">
            <h2 id="objects-title" className="m-0 font-heading text-2xl font-normal text-muted-foreground">
              {t.objects}
            </h2>
            <span className="text-sm text-muted-foreground tabular-nums">{pins.length}</span>
          </div>
          {map?.wild && (
            <div className="flex flex-none items-center justify-between gap-2 border-b px-3 py-2">
              <span className="font-bold">{t.wild}</span>
              {trainer && <UseMark used={used.has(map.id)}>{used.has(map.id) ? t.usedBy(trainer.name) : t.unusedBy(trainer.name)}</UseMark>}
            </div>
          )}
          {pins.length === 0 && <p className="m-0 px-3 py-3 text-muted-foreground">{t.noObjects}</p>}
          <ul className="m-0 flex list-none flex-col gap-1 p-1.5">
            {pins.map((pin) => (
              <li key={pin.key} id={`pin-row-${pin.key}`}>
                <button
                  type="button"
                  aria-pressed={here === pin.key}
                  onClick={() => pickRow(pin.key)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-transparent px-2 py-1.5 text-left outline-none hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50",
                    here === pin.key && "border-primary bg-accent",
                  )}
                >
                  <span className="grid size-7 flex-none place-items-center rounded-md bg-box">
                    <KindDot kind={pin.kind} />
                  </span>
                  <span className="min-w-0 flex-1 truncate font-bold">{t.kind[pin.kind]}</span>
                  <span className="text-sm text-muted-foreground tabular-nums">{t.at(pin.x, pin.y)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
