import { Dex } from "@pkmn/dex";
import { z } from "zod";
import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { ArrowLeftRight, Ban, Check, Cherry, ChevronDown, CircleDot, Coins, KeyRound, Lock, Orbit, SlidersHorizontal, Crown, DoorClosed, Eye, Flag, Gift, type LucideIcon, PawPrint, Puzzle, ScrollText, ShoppingBag, Skull, Sparkle, Sparkles, Swords, Wrench } from "lucide-react";
import { type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fieldClass, Segmented } from "@/components/controls";
import { MapTrades, type TradeRow } from "@/components/map-trades";
import { toolPage } from "@/components/page";
import { MapItemsFrame } from "@/components/page-frames";
import { SelectField } from "@/components/select-field";
import { buttonVariants } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { api, apiUrl } from "@/lib/api";
import { followStream } from "@/lib/live";
import { money, syncedAgo } from "@/lib/records";
import { cn } from "@/lib/utils";
import { typeLabel } from "../../shared/dex-text";
import { lang, locale, messages } from "../../shared/i18n";
import {
  type AskedItem,
  MAP_ART_TILE,
  MAP_SPOT_KINDS,
  mapItemsPage,
  mapProgress,
  type MapService,
  type MapSpotKind,
  type MapItemsPage as Page,
  type MapTrainer,
  type PageMap as ItemMap,
  type PageSpot,
  spotKey,
} from "../../shared/map-items";
import { typeName } from "../../shared/mon";
import { STRETCHES, stretchOfBadges } from "../../shared/trainer-stretches";

const t = messages({
  en: {
    failed: "Something went wrong",
    breadcrumb: "Breadcrumb",
    series: (n: number) => `Series ${n}`,
    title: "Items",
    kinds: "Kinds",
    places: "Places",
    allKinds: "All kinds",
    someKinds: (shown: number, all: number) => `${shown} of ${all} kinds`,
    showAll: "Show all",
    withLeft: (kinds: string, left: string) => `${kinds}, ${left}`,
    notDone: "not done",
    unusedLeft: "unused",
    wild: "Wild Pokémon",
    trainer: "Trainer",
    nobody: "No trainer",
    you: (name: string) => `${name} (you)`,
    unusedOnly: "Unused only",
    notDoneOnly: "Hide done",
    done: "Done",
    gone: "No longer available",
    waiting: "Not yet available",
    view: "View",
    modeNow: "Now",
    modePlan: "By gym",
    modeAll: "Everything",
    searchShort: "Search",
    toDo: (count: number, maps: number) => `${count} to do on ${maps} ${maps === 1 ? "map" : "maps"}`,
    tally: (done: number, left: number) => `${done} done · ${left} left`,
    objectsOn: (count: number, maps: number) => `${count} objects on ${maps} ${maps === 1 ? "map" : "maps"}`,
    left: (count: number) => `${count} left`,
    allDone: "All done",
    anyMon: "Any Pokémon",
    asksFor: (species: string) => `Asks for ${species}`,
    showType: (types: string) => `Show a ${types} type`,
    showSpecies: (species: string) => `Show ${species}`,
    givesRandom: "Gives a random Pokémon",
    freeCatch: "Free catch, the map stays unused",
    usesCatch: "Uses the map's catch",
    riddleSteps: "Three riddles solved around the map, then a fight",
    bring: (items: string) => `Bring ${items}`,
    catchCount: (count: number) => `Catch ${count} different Pokémon`,
    stage: "Up to",
    wholeGame: "Whole game",
    upToGym: (n: number) => `Up to gym ${n}`,
    upToGyms: (a: number, b: number) => `Up to gyms ${a} and ${b}`,
    upToFinale: "Up to El Arma Definitiva",
    nextOf: (stage: string, name: string) => `${stage} · ${name}'s next`,
    used: "Used",
    unused: "Unused",
    search: "Search maps and objects",
    maps: "Maps",
    trades: "Trades",
    list: "List",
    tradeCount: (held: number, all: number) => `${held} of ${all} trades possible with the PC`,
    tradesIn: (count: number) => `${count} ${count === 1 ? "trade" : "trades"}`,
    noMatch: "No map matches",
    at: (x: number, y: number) => `${x}, ${y}`,
    board: (name: string) => `The map of ${name}`,
    back: "Maps",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "Fit",
    objects: "Objects",
    noObjects: "Nothing shown",
    noMap: "Pick a map from the list",
    kind: {
      ball: "Item ball",
      tm: "TM",
      stone: "Mega Stone",
      hidden: "Hidden item",
      berries: "Berry bush",
      story: "Story",
      trainer: "Trainer",
      prodigy: "Don Prodigio trade",
      trade: "Trade",
      mission: "Mission",
      giftPokemon: "Gift Pokémon",
      giftItem: "Gift item",
      recipe: "Recipe page",
      materials: "Materials",
      money: "Money",
      questItem: "Mission item",
      door: "Sealed door",
      portal: "Portal",
      riddle: "Riddles",
      encounter: "Fixed Pokémon",
      nest: "Alpha nest",
      boss: "Boss fight",
      mart: "Mart",
      service: "Service",
    } satisfies Record<MapSpotKind, string>,
    service: { relearner: "Move Relearner", abilities: "Ability changer", dayCare: "Day Care", missions: "Missions board", candies: "Free Rare Candies" } satisfies Record<MapService, string>,
  },
  es: {
    failed: "Algo ha fallado",
    breadcrumb: "Ruta de navegación",
    series: (n: number) => `Serie ${n}`,
    title: "Objetos",
    kinds: "Tipos",
    places: "Lugares",
    allKinds: "Todos los tipos",
    someKinds: (shown: number, all: number) => `${shown} de ${all} tipos`,
    showAll: "Mostrar todos",
    withLeft: (kinds: string, left: string) => `${kinds}, ${left}`,
    notDone: "sin hacer",
    unusedLeft: "sin usar",
    wild: "Pokémon salvajes",
    trainer: "Entrenador",
    nobody: "Ningún entrenador",
    you: (name: string) => `${name} (tú)`,
    unusedOnly: "Solo sin usar",
    notDoneOnly: "Ocultar lo hecho",
    done: "Hecho",
    gone: "Ya no está disponible",
    waiting: "Aún no disponible",
    view: "Vista",
    modeNow: "Ahora",
    modePlan: "Por gimnasio",
    modeAll: "Todo",
    searchShort: "Buscar",
    toDo: (count: number, maps: number) => `${count} por hacer en ${maps} ${maps === 1 ? "mapa" : "mapas"}`,
    tally: (done: number, left: number) => `${done} hechos · ${left} por hacer`,
    objectsOn: (count: number, maps: number) => `${count} objetos en ${maps} ${maps === 1 ? "mapa" : "mapas"}`,
    left: (count: number) => `quedan ${count}`,
    allDone: "Todo hecho",
    anyMon: "Cualquier Pokémon",
    asksFor: (species: string) => `Pide ${species}`,
    showType: (types: string) => `Enseña un Pokémon de tipo ${types}`,
    showSpecies: (species: string) => `Enseña ${species}`,
    givesRandom: "Da un Pokémon aleatorio",
    freeCatch: "Captura gratis, no gasta el mapa",
    usesCatch: "Gasta la captura del mapa",
    riddleSteps: "Tres acertijos por el mapa y después un combate",
    bring: (items: string) => `Trae ${items}`,
    catchCount: (count: number) => `Captura ${count} Pokémon distintos`,
    stage: "Hasta",
    wholeGame: "Todo el juego",
    upToGym: (n: number) => `Hasta el gimnasio ${n}`,
    upToGyms: (a: number, b: number) => `Hasta los gimnasios ${a} y ${b}`,
    upToFinale: "Hasta El Arma Definitiva",
    nextOf: (stage: string, name: string) => `${stage} · el siguiente de ${name}`,
    used: "Usado",
    unused: "Sin usar",
    search: "Busca mapas y objetos",
    maps: "Mapas",
    trades: "Intercambios",
    list: "Lista",
    tradeCount: (held: number, all: number) => `${held} de ${all} intercambios posibles con el PC`,
    tradesIn: (count: number) => `${count} ${count === 1 ? "intercambio" : "intercambios"}`,
    noMatch: "Ningún mapa coincide",
    at: (x: number, y: number) => `${x}, ${y}`,
    board: (name: string) => `El mapa de ${name}`,
    back: "Mapas",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    fit: "Ajustar",
    objects: "Objetos",
    noObjects: "Nada que mostrar",
    noMap: "Elige un mapa de la lista",
    kind: {
      ball: "Objeto",
      tm: "MT",
      stone: "Megapiedra",
      hidden: "Objeto oculto",
      berries: "Arbusto de bayas",
      story: "Historia",
      trainer: "Entrenador",
      prodigy: "Intercambio Prodigioso",
      trade: "Intercambio",
      mission: "Misión",
      giftPokemon: "Pokémon regalado",
      giftItem: "Regalo",
      recipe: "Página de Alquimia",
      materials: "Materiales",
      money: "Dinero",
      questItem: "Objeto de misión",
      door: "Puerta sellada",
      portal: "Portal",
      riddle: "Acertijos",
      encounter: "Pokémon fijo",
      nest: "Nido Alfa",
      boss: "Combate contra jefe",
      mart: "Tienda",
      service: "Servicio",
    } satisfies Record<MapSpotKind, string>,
    service: { relearner: "Recordador de movimientos", abilities: "Cambio de habilidad", dayCare: "Guardería", missions: "Tablón de misiones", candies: "Caramelos Raros gratis" } satisfies Record<MapService, string>,
  },
});

const FROM = "/series/$number/items";

const TRADES_ONLY: ReadonlySet<MapSpotKind> = new Set(["trade"]);

const PLACE_KINDS: readonly MapSpotKind[] = ["mart", "service"];

const savedView = z.object({
  view: z.enum(["now", "plan", "all"]).nullable(),
  hidden: z.array(z.enum(MAP_SPOT_KINDS)),
  wild: z.boolean(),
  hideDone: z.boolean(),
  trainer: z.string().nullable(),
  stage: z.int().nullable(),
});

type SavedView = z.infer<typeof savedView>;

function viewKey(series: string): string {
  return `items-view:${series}`;
}

function readView(series: string): SavedView | null {
  try {
    const read = savedView.safeParse(JSON.parse(localStorage.getItem(viewKey(series)) ?? "null"));
    return read.success ? read.data : null;
  } catch {
    return null;
  }
}

function writeView(series: string, view: SavedView) {
  try {
    localStorage.setItem(viewKey(series), JSON.stringify(view));
  } catch {
    return;
  }
}

function isPlace(kind: MapSpotKind): boolean {
  return PLACE_KINDS.includes(kind);
}

function stateText(state: PinState): string | null {
  return state === "done" ? t.done : state === "gone" ? t.gone : state === "waiting" ? t.waiting : null;
}

function settled(state: PinState): boolean {
  return state === "done" || state === "gone";
}

const ZOOM_STEP = 1.25;

const MOST_ZOOM = 8;

const KIND_DOT: Record<MapSpotKind, string> = {
  ball: "bg-spot-ball",
  tm: "bg-spot-tm",
  stone: "bg-spot-stone",
  hidden: "border-2 border-dashed border-spot-hidden bg-spot-hidden/25",
  berries: "bg-spot-berries",
  story: "bg-spot-story",
  trainer: "bg-spot-trainer",
  prodigy: "bg-spot-trade",
  trade: "bg-spot-trade",
  mission: "bg-spot-mission",
  giftPokemon: "bg-spot-gift",
  giftItem: "bg-spot-gift",
  recipe: "bg-spot-recipe",
  materials: "bg-spot-materials",
  money: "bg-spot-money",
  questItem: "bg-spot-mission",
  door: "bg-spot-recipe",
  portal: "bg-spot-recipe",
  riddle: "bg-spot-mission",
  encounter: "bg-spot-gift",
  nest: "bg-spot-nest",
  boss: "bg-spot-nest",
  mart: "bg-spot-shop",
  service: "bg-spot-shop",
};

const KIND_ICON: Partial<Record<MapSpotKind, LucideIcon>> = {
  berries: Cherry,
  story: Flag,
  trainer: Swords,
  prodigy: Sparkles,
  trade: ArrowLeftRight,
  mission: Eye,
  giftPokemon: PawPrint,
  giftItem: Gift,
  recipe: ScrollText,
  materials: Sparkle,
  money: Coins,
  questItem: KeyRound,
  door: DoorClosed,
  portal: Orbit,
  riddle: Puzzle,
  encounter: CircleDot,
  nest: Crown,
  boss: Skull,
  mart: ShoppingBag,
  service: Wrench,
};

type Pin = { key: string; id: string | null; done: string | null; spot: PageSpot; x: number; y: number };

type View = { x: number; y: number; scale: number };

type Mode = "now" | "plan" | "all";

type PinState = "open" | "waiting" | "done" | "gone";

type Focus = { map: number; key: string; at: number };

const FRESH = 10 * 60_000;

function pinsOf(map: ItemMap, stage: number | null = null): Pin[] {
  const all = map.spots.map((spot, index) => ({
    key: spot.event === undefined ? `spot-${index}` : `event-${spot.event}`,
    id: spot.event === undefined ? null : spotKey(map.id, spot.event),
    done: spot.once && spot.event !== undefined ? spotKey(map.id, spot.event) : null,
    spot,
    x: spot.x,
    y: spot.y,
  }));
  return all.filter((pin) => inStage(pin.spot.gym ?? map.gym, stage));
}

function wildIn(map: ItemMap, stage: number | null): boolean {
  return map.wild && inStage(map.gym, stage);
}

type Row = { map: ItemMap; count: number; once: number; left: number | null; done: number; wild: boolean; places: number };

type Group = { place: string; rows: (Row & { nth: number | null })[] };

function groupsOf(rows: Row[]): Group[] {
  const byPlace = new Map<string, Row[]>();
  for (const row of rows) byPlace.set(row.map.place, [...(byPlace.get(row.map.place) ?? []), row]);
  const first = (held: Row[]) => Math.min(...held.map((row) => row.map.gym ?? 0));
  const start = (held: Row[]) => Math.min(...held.map((row) => row.map.order));
  return [...byPlace]
    .sort(([, a], [, b]) => first(a) - first(b) || start(a) - start(b))
    .map(([place, held]) => {
      const sorted = [...held].sort((a, b) => a.map.order - b.map.order);
      const names = new Map<string, number>();
      for (const row of sorted) names.set(row.map.name, (names.get(row.map.name) ?? 0) + 1);
      const seen = new Map<string, number>();
      return {
        place,
        rows: sorted.map((row) => {
          const nth = (seen.get(row.map.name) ?? 0) + 1;
          seen.set(row.map.name, nth);
          return { ...row, nth: (names.get(row.map.name) ?? 0) > 1 ? nth : null };
        }),
      };
    });
}

function listOf(names: string[], type: "conjunction" | "disjunction" = "conjunction"): string {
  return new Intl.ListFormat(locale, { type }).format(names);
}

function speciesName(held: { id: string; name: string }): string {
  if (lang === "es") return held.name;
  const entry = Dex.species.get(held.id);
  return entry.exists ? entry.name : held.name;
}

function itemName(held: AskedItem): string {
  return lang === "en" ? (held.nameEn ?? held.name) : held.name;
}

function stageName(stage: number): string {
  if (stage > 12) return t.upToFinale;
  const before = STRETCHES[STRETCHES.indexOf(stage) - 1];
  return before !== undefined && stage - before === 2 ? t.upToGyms(stage - 1, stage) : t.upToGym(stage);
}

function inStage(gym: number | undefined, stage: number | null): boolean {
  return stage === null || gym === undefined || gym <= stage;
}

function kindName(spot: PageSpot): string {
  return spot.service ? t.service[spot.service] : t.kind[spot.kind];
}

function asksOf(spot: PageSpot): string[] {
  if (spot.kind === "encounter") return [spot.free ? t.freeCatch : t.usesCatch];
  if (spot.kind === "riddle") return [t.riddleSteps];
  if (spot.amount) return [money(spot.amount)];
  const asks = spot.asks;
  if (!asks) return [];
  const out: string[] = [];
  const species = (asks.species ?? []).map(speciesName);
  if (spot.kind === "mission" || spot.kind === "door" || spot.kind === "portal") {
    if (asks.items?.length) out.push(t.bring(listOf(asks.items.map((held) => (held.count > 1 ? `${itemName(held)} ×${held.count}` : itemName(held))))));
    if (asks.caught) out.push(t.catchCount(asks.caught));
    if (asks.types?.length) out.push(t.showType(listOf(asks.types.map((type) => typeLabel(typeName(type))))));
    if (species.length) out.push(t.showSpecies(listOf(species)));
  } else {
    if (asks.any) out.push(t.anyMon);
    if (species.length) out.push(t.asksFor(listOf(species, "disjunction")));
  }
  if (spot.kind === "trade") out.push(t.givesRandom);
  return out;
}

function searchText(map: ItemMap): string {
  const parts = [map.name, map.area ?? "", map.place];
  for (const spot of map.spots) {
    if (spot.label) parts.push(spot.label);
    for (const held of spot.asks?.species ?? []) parts.push(held.name, speciesName(held));
    for (const type of spot.asks?.types ?? []) parts.push(typeLabel(typeName(type)));
  }
  return parts.join(" ");
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function KindDot({ kind, className }: { kind: MapSpotKind; className?: string }) {
  const Icon = KIND_ICON[kind];
  if (!Icon) return <span aria-hidden="true" className={cn("inline-block size-3 flex-none rounded-full", KIND_DOT[kind], className)} />;
  return (
    <span aria-hidden="true" className={cn("grid size-4 flex-none place-items-center rounded-full text-ink", KIND_DOT[kind], className)}>
      <Icon className="size-2.5" strokeWidth={3} />
    </span>
  );
}

function MapName({ map, nth }: { map: ItemMap; nth: number | null }) {
  const area = map.area && map.area !== map.place && map.area !== map.name ? map.area : null;
  return (
    <span className="flex min-w-0 flex-col leading-tight">
      <span className="truncate font-bold">
        {map.name}
        {nth !== null && <span className="font-normal text-muted-foreground"> · {nth}</span>}
      </span>
      {area && <span className="truncate text-sm text-muted-foreground">{area}</span>}
    </span>
  );
}

function UseMark({ used, children }: { used: boolean; children: ReactNode }) {
  return <span className={cn("text-sm", used ? "text-muted-foreground" : "font-bold text-primary")}>{children}</span>;
}

function fraction(held: { done: number; all: number } | undefined, count: number) {
  return held ? `${held.done}/${held.all}` : count;
}

const menuRow = "flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 text-left text-sm outline-none hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50";

function KindFilter({
  kinds,
  counts,
  shown,
  onToggle,
  progress,
  wildUsed,
  wild,
  wildShown,
  onWild,
  onAll,
  left,
}: {
  kinds: readonly MapSpotKind[];
  counts: ReadonlyMap<MapSpotKind, number>;
  shown: ReadonlySet<MapSpotKind>;
  onToggle: (kind: MapSpotKind) => void;
  progress: ReadonlyMap<MapSpotKind, { done: number; all: number }>;
  wildUsed: number | null;
  wild: number;
  wildShown: boolean;
  onWild: (shown: boolean) => void;
  onAll: () => void;
  left: { on: boolean; set: (on: boolean) => void; maps: number; tracked: boolean } | null;
}) {
  const todo = kinds.filter((kind) => !isPlace(kind));
  const places = kinds.filter(isPlace);
  const all = todo.length + (wild > 0 ? 1 : 0);
  const on = todo.filter((kind) => shown.has(kind)).length + (wild > 0 && wildShown ? 1 : 0);
  const row = (kind: MapSpotKind) => (
    <button key={kind} type="button" aria-pressed={shown.has(kind)} onClick={() => onToggle(kind)} className={menuRow}>
      <KindDot kind={kind} className={cn("shadow-[0_0_0_2px_var(--ink)]", !shown.has(kind) && "opacity-35")} />
      <span className={cn("flex-1", !shown.has(kind) && "text-muted-foreground")}>{t.kind[kind]}</span>
      <span className="text-muted-foreground tabular-nums">{fraction(progress.get(kind), counts.get(kind) ?? 0)}</span>
      <Check aria-hidden="true" className={cn("size-4 text-primary", !shown.has(kind) && "invisible")} />
    </button>
  );
  return (
    <Popover>
      <PopoverTrigger
        aria-label={left?.on ? t.withLeft(on === all ? t.allKinds : t.someKinds(on, all), left.tracked ? t.notDone : t.unusedLeft) : on === all ? t.allKinds : t.someKinds(on, all)}
        className={cn(
          "flex h-10 flex-none cursor-pointer items-center gap-1.5 rounded-[10px] border-3 border-border bg-ink px-2.5 text-sm font-bold outline-none hover:border-cell-hi focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:border-primary",
          (on < all || left?.on) && "text-primary",
        )}
      >
        <SlidersHorizontal aria-hidden="true" className="size-4" />
        <span className="tabular-nums">{on < all ? `${on}/${all}` : t.kinds}</span>
        <ChevronDown aria-hidden="true" className="size-4 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={6} collisionPadding={8} className="max-h-(--radix-popover-content-available-height) w-72 gap-0.5 overflow-y-auto p-1.5">
        {left && (
          <button type="button" aria-pressed={left.on} onClick={() => left.set(!left.on)} className={cn(menuRow, "mb-1 border-b pb-1 font-bold")}>
            <span className="flex-1">{left.tracked ? t.notDoneOnly : t.unusedOnly}</span>
            <span className="text-muted-foreground tabular-nums">{left.maps}</span>
            <Check aria-hidden="true" className={cn("size-4 text-primary", !left.on && "invisible")} />
          </button>
        )}
        <div role="group" aria-label={t.kinds} className="flex flex-col gap-0.5">
          {todo.map(row)}
          {wild > 0 && (
            <button type="button" aria-pressed={wildShown} onClick={() => onWild(!wildShown)} className={menuRow}>
              <span aria-hidden="true" className="size-4 flex-none" />
              <span className={cn("flex-1", !wildShown && "text-muted-foreground")}>{t.wild}</span>
              <span className="text-muted-foreground tabular-nums">{wildUsed === null ? wild : `${wildUsed}/${wild}`}</span>
              <Check aria-hidden="true" className={cn("size-4 text-primary", !wildShown && "invisible")} />
            </button>
          )}
        </div>
        {places.length > 0 && (
          <div role="group" aria-label={t.places} className="mt-1 flex flex-col gap-0.5 border-t pt-1">
            <p className="m-0 px-2 pt-1 text-sm font-bold tracking-wide text-muted-foreground uppercase">{t.places}</p>
            {places.map(row)}
          </div>
        )}
        {(on < all || left?.on) && (
          <button type="button" onClick={onAll} className={cn(menuRow, "mt-1 border-t pt-1 font-bold text-primary")}>
            {t.showAll}
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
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
  stateOf,
  onPick,
  onBack,
}: {
  map: ItemMap;
  src: string | null;
  pins: Pin[];
  picked: string | null;
  focus: Focus | null;
  stateOf: (pin: Pin) => PinState;
  onPick: (key: string) => void;
  onBack: () => void;
}) {
  const board = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View>({ x: 0, y: 0, scale: 1 });
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  const fitted = useRef(true);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const width = map.width * MAP_ART_TILE;
  const height = map.height * MAP_ART_TILE;
  const fitScale = box.w > 0 && box.h > 0 ? Math.min(box.w / width, box.h / height) : 1;
  const ready = box.w > 0 && box.h > 0;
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
    if (!focus || focus.map !== map.id || !ready) return;
    const { pins: held, box: size } = latest.current;
    const pin = held.find((one) => one.key === focus.key);
    if (!pin) return;
    fitted.current = false;
    setView((now) => ({ ...now, x: size.w / 2 - (pin.x + 0.5) * MAP_ART_TILE * now.scale, y: size.h / 2 - (pin.y + 0.5) * MAP_ART_TILE * now.scale }));
  }, [focus, map.id, ready]);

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

  const drawn = src !== null && loaded === src;
  const centre = () => ({ x: box.w / 2, y: box.h / 2 });
  const inside = hover && hover.x >= 0 && hover.y >= 0 && hover.x < map.width && hover.y < map.height;

  return (
    <>
      <div className="flex h-16 flex-none items-center gap-3 border-b-3 px-3 max-[45rem]:h-26 max-[45rem]:flex-wrap max-[45rem]:content-center max-[45rem]:gap-y-1.5">
        <button type="button" onClick={onBack} className={cn(buttonVariants(), "min-h-10 flex-none px-3 text-xl min-[45rem]:hidden")}>
          ← {t.back}
        </button>
        <div className="flex min-w-0 flex-1 flex-col leading-tight max-[45rem]:order-last max-[45rem]:basis-full">
          <span className="truncate text-sm text-muted-foreground">{(map.place !== map.name ? map.place : map.area) ?? "\u00a0"}</span>
          <h2 id="map-title" className="m-0 truncate font-heading text-2xl leading-none font-normal">
            {map.name}
          </h2>
        </div>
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
            backgroundColor: drawn ? undefined : "var(--box)",
            backgroundImage: drawn ? undefined : "linear-gradient(var(--cell) 1px, transparent 1px), linear-gradient(90deg, var(--cell) 1px, transparent 1px)",
            backgroundSize: drawn ? undefined : `${MAP_ART_TILE}px ${MAP_ART_TILE}px`,
          }}
        >
          {src && (
            <img
              key={src}
              src={src}
              alt=""
              draggable={false}
              width={width}
              height={height}
              onLoad={() => setLoaded(src)}
              className="block size-full max-w-none [image-rendering:pixelated]"
            />
          )}
        </div>
        {pins.map((pin) => (
          <button
            key={pin.key}
            type="button"
            data-pin=""
            aria-label={[kindName(pin.spot), pin.spot.label, pin.spot.amount && money(pin.spot.amount), t.at(pin.x, pin.y), stateText(stateOf(pin))].filter(Boolean).join(" · ")}
            aria-pressed={picked === pin.key}
            onClick={() => onPick(pin.key)}
            className={cn(
              "absolute grid size-6 -translate-1/2 cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              picked === pin.key && "z-10 ring-3 ring-primary",
            )}
            style={{ left: view.x + (pin.x + 0.5) * MAP_ART_TILE * view.scale, top: view.y + (pin.y + 0.5) * MAP_ART_TILE * view.scale }}
          >
            <KindDot kind={pin.spot.kind} className={cn("size-4 shadow-[0_0_0_2px_var(--ink)]", stateOf(pin) !== "open" && "opacity-35")} />
          </button>
        ))}
        {inside && (
          <span className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-ink/85 px-2 py-0.5 text-sm text-subtle tabular-nums">{t.at(hover.x, hover.y)}</span>
        )}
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
  const [saved] = useState(() => readView(number));
  const [trading, setTrading] = useState(false);
  const [kindsShown, setShown] = useState<ReadonlySet<MapSpotKind>>(() => new Set(MAP_SPOT_KINDS.filter((kind) => (saved ? !saved.hidden.includes(kind) : !isPlace(kind)))));
  const [wildPicked, setWildShown] = useState(saved?.wild ?? true);
  const [chosenTrainer, setChosenTrainer] = useState<string | null>(saved?.trainer ?? null);
  const [leftOnly, setLeftOnly] = useState(saved?.hideDone ?? false);
  const [view, setView] = useState<Mode | null>(saved?.view ?? null);
  const [planStage, setPlanStage] = useState<number | null>(saved?.stage ?? null);

  useEffect(() => {
    writeView(number, { view, hidden: MAP_SPOT_KINDS.filter((kind) => !kindsShown.has(kind)), wild: wildPicked, hideDone: leftOnly, trainer: chosenTrainer, stage: planStage });
  }, [number, view, kindsShown, wildPicked, leftOnly, chosenTrainer, planStage]);
  const shown = trading ? TRADES_ONLY : kindsShown;
  const wildShown = wildPicked && !trading;
  const [now, setNow] = useState(() => new Date());
  const [picked, setPicked] = useState<{ map: number; key: string } | null>(null);
  const [focus, setFocus] = useState<Focus | null>(null);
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

  const live = (page?.trainers.length ?? 0) > 0;
  useEffect(() => {
    if (!live) return;
    let on = true;
    const refresh = () =>
      api(`/series/${encodeURIComponent(number)}/items/progress`, mapProgress).then(
        (next) => {
          if (!on) return true;
          setPage((held) => (held ? { ...held, trainers: next.trainers } : held));
          setNow(new Date());
          return true;
        },
        () => false,
      );
    const stop = followStream("progress", refresh);
    return () => {
      on = false;
      stop();
    };
  }, [live, number]);

  const trainer: MapTrainer | null = useMemo(() => {
    const trainers = page?.trainers ?? [];
    if (chosenTrainer === null) return trainers.find((held) => held.you) ?? null;
    return trainers.find((held) => held.id === chosenTrainer) ?? null;
  }, [page, chosenTrainer]);
  const used = useMemo(() => new Set(trainer?.used ?? []), [trainer]);
  const doneSet = useMemo(() => (trainer?.done ? new Set(trainer.done) : null), [trainer]);
  const goneSet = useMemo(() => new Set(trainer?.gone ?? []), [trainer]);
  const waitingSet = useMemo(() => new Set(trainer?.waiting ?? []), [trainer]);
  const tracked = doneSet !== null;
  const stateOf = useCallback(
    (pin: Pin): PinState => {
      if (doneSet && pin.done !== null && doneSet.has(pin.done)) return "done";
      if (pin.id !== null && goneSet.has(pin.id)) return "gone";
      if (pin.id !== null && waitingSet.has(pin.id)) return "waiting";
      return "open";
    },
    [doneSet, goneSet, waitingSet],
  );
  const stages = useMemo(() => STRETCHES.filter((held) => (page?.maps ?? []).some((map) => map.gym === held)), [page]);
  const nextStage = trainer?.badges === undefined || !stages.length ? null : stretchOfBadges(trainer.badges);
  const wanted: Mode = view ?? (trainer?.you ? "now" : "all");
  const mode: Mode = trading || (wanted === "now" && !trainer) || (wanted === "plan" && !stages.length) ? "all" : wanted;
  const stage = mode === "now" ? nextStage : mode === "plan" ? (planStage ?? nextStage ?? stages[0] ?? null) : null;
  const hideSettled = !trading && (mode === "now" || (trainer !== null && leftOnly));
  const reach = mode === "now" ? (trainer?.reach ?? null) : null;
  const reachMaps = useMemo(() => (reach ? new Set(reach.maps) : null), [reach]);
  const cutSet = useMemo(() => new Set(reach?.cut ?? []), [reach]);
  const reachable = useCallback((map: ItemMap) => !reachMaps || reachMaps.has(map.id), [reachMaps]);
  const keep = useCallback(
    (pin: Pin) => {
      const state = stateOf(pin);
      if (mode === "now") return state === "open" && !isPlace(pin.spot.kind) && (pin.id === null || !cutSet.has(pin.id));
      return !hideSettled || !settled(state);
    },
    [stateOf, mode, hideSettled, cutSet],
  );
  const wildKept = useCallback(
    (map: ItemMap) => wildShown && wildIn(map, stage) && reachable(map) && (!hideSettled || trainer === null || !used.has(map.id)),
    [wildShown, stage, hideSettled, trainer, used, reachable],
  );

  const counts = useMemo(() => {
    const out = new Map<MapSpotKind, number>();
    for (const map of page?.maps ?? []) if (reachable(map)) for (const pin of pinsOf(map, stage)) if (keep(pin)) out.set(pin.spot.kind, (out.get(pin.spot.kind) ?? 0) + 1);
    return out;
  }, [page, stage, keep, reachable]);
  const kinds = MAP_SPOT_KINDS.filter((kind) => (counts.get(kind) ?? 0) > 0);

  const listed = useMemo(() => {
    const words = fold(query.trim());
    return (page?.maps ?? [])
      .filter(reachable)
      .map((map) => {
        const shownPins = pinsOf(map, stage).filter((pin) => shown.has(pin.spot.kind) && keep(pin));
        const pins = shownPins.filter((pin) => !isPlace(pin.spot.kind));
        const places = shownPins.length - pins.length;
        const once = pins.filter((pin) => pin.done !== null);
        const left = tracked ? once.filter((pin) => !settled(stateOf(pin))).length : null;
        const done = tracked ? once.filter((pin) => stateOf(pin) === "done").length : 0;
        return { map, count: pins.length, once: once.length, left, done, wild: wildKept(map), places };
      })
      .filter(({ count, wild, places }) => count > 0 || wild || places > 0)
      .filter(({ map }) => !words || fold(searchText(map)).includes(words));
  }, [page, query, shown, tracked, stateOf, keep, wildKept, stage, reachable]);
  const groups = useMemo(() => groupsOf(listed), [listed]);
  const hasTrades = useMemo(() => (page?.maps ?? []).some((map) => map.spots.some((spot) => spot.kind === "trade" && spot.asks?.species?.length)), [page]);
  const trades = useMemo((): TradeRow[] => {
    if (!trading) return [];
    const words = fold(query.trim());
    const held = new Set(trainer?.tradeable ?? []);
    return groups.flatMap(({ place, rows }) =>
      rows.flatMap(({ map }) =>
        pinsOf(map).flatMap((pin) => {
          if (pin.spot.kind !== "trade") return [];
          const where = [...new Set([map.name, map.area, map.place].filter((name) => name !== null))];
          return (pin.spot.asks?.species ?? [])
            .filter((asked) => !words || fold([asked.name, speciesName(asked), ...where].join(" ")).includes(words))
            .map((asked) => ({ map: map.id, pin: pin.key, species: asked.id, name: speciesName(asked), where: map.name === place ? place : `${place} · ${map.name}`, state: stateOf(pin), held: held.has(asked.id), from: trainer?.evolvable?.[asked.id] ?? null }));
        }),
      ),
    );
  }, [trading, groups, query, trainer, stateOf]);

  const map = useMemo(() => {
    const found = listed.find((held) => held.map.id === chosen);
    if (found) return found.map;
    const gone = (page?.maps ?? []).find((held) => held.id === chosen);
    if (!gone) return listed[0]?.map ?? null;
    const ghost: Row = { map: gone, count: 0, once: 0, left: null, done: 0, wild: false, places: 0 };
    const order = groupsOf([...listed, ghost]).flatMap((group) => group.rows.map((row) => row.map));
    const at = order.findIndex((held) => held.id === gone.id);
    return order[at + 1] ?? order[at - 1] ?? null;
  }, [listed, chosen, page]);
  const pins = useMemo(
    () => (map ? pinsOf(map, stage).filter((pin) => shown.has(pin.spot.kind) && keep(pin)) : []),
    [map, shown, keep, stage],
  );
  const art = page?.art ?? null;
  const mapId = map?.id;

  useEffect(() => {
    if (chosen === undefined || mapId === undefined || mapId === chosen) return;
    void navigate({ to: FROM, params: { number }, search: { map: mapId }, replace: true });
  }, [chosen, mapId, navigate, number]);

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

  const wildMaps = page.maps.filter((held) => wildIn(held, stage) && reachable(held) && (!hideSettled || trainer === null || !used.has(held.id)));
  const progress = new Map<MapSpotKind, { done: number; all: number }>();
  if (tracked && mode !== "now")
    for (const held of page.maps)
      for (const pin of pinsOf(held, stage)) {
        if (pin.done === null || stateOf(pin) === "gone") continue;
        const was = progress.get(pin.spot.kind) ?? { done: 0, all: 0 };
        progress.set(pin.spot.kind, { done: was.done + (stateOf(pin) === "done" ? 1 : 0), all: was.all + 1 });
      }
  const wildUsed = trainer && mode !== "now" ? page.maps.filter((held) => wildIn(held, stage) && used.has(held.id)).length : null;
  const leftMaps = page.maps.filter(
    (held) =>
      (wildShown && wildIn(held, stage) && !used.has(held.id)) ||
      pinsOf(held, stage).some((pin) => pin.done !== null && shown.has(pin.spot.kind) && tracked && !settled(stateOf(pin))),
  ).length;
  const shownCount = listed.reduce((sum, row) => sum + row.count, 0);
  const summary = trading
    ? trainer?.tradeable
      ? t.tradeCount(trades.filter((row) => (row.held || row.from !== null) && !settled(row.state)).length, trades.length)
      : t.tradesIn(trades.length)
    : mode === "now"
      ? t.toDo(shownCount, listed.length)
      : tracked
        ? t.tally(
            listed.reduce((sum, row) => sum + row.done, 0),
            listed.reduce((sum, row) => sum + (row.left ?? 0), 0),
          )
        : t.objectsOn(shownCount, listed.length);
  const fresh = trainer?.stateAt !== undefined && now.getTime() - new Date(trainer.stateAt).getTime() < FRESH;
  const stageOptions = stages.map((held) => ({
    value: String(held),
    label: held === nextStage && trainer ? t.nextOf(stageName(held), trainer.you ? t.you(trainer.name) : trainer.name) : stageName(held),
  }));
  const here = map && picked?.map === map.id ? picked.key : null;
  const pickPin = (key: string) => {
    if (!map) return;
    setPicked({ map: map.id, key });
    document.getElementById(`pin-row-${key}`)?.scrollIntoView({ block: "nearest" });
  };
  const pickRow = (key: string) => {
    if (!map) return;
    setPicked({ map: map.id, key });
    setFocus({ map: map.id, key, at: Date.now() });
  };
  const pick = (id: number) => {
    setViewing(true);
    setFocus(null);
    void navigate({ to: FROM, params: { number }, search: { map: id }, replace: true });
  };
  const pickTrade = (row: TradeRow) => {
    pick(row.map);
    setPicked({ map: row.map, key: row.pin });
    setFocus({ map: row.map, key: row.pin, at: Date.now() });
  };
  const todoKinds = kinds.filter((kind) => !isPlace(kind));
  const everything = todoKinds.every((kind) => shown.has(kind)) && (wildMaps.length === 0 || wildShown);
  const showAll = () => {
    setShown((now) => new Set([...MAP_SPOT_KINDS.filter((kind) => !isPlace(kind)), ...[...now].filter(isPlace)]));
    setWildShown(true);
  };
  const toggle = (kind: MapSpotKind) => {
    if (isPlace(kind)) {
      setShown((now) => {
        const next = new Set(now);
        if (next.has(kind)) next.delete(kind);
        else next.add(kind);
        return next;
      });
      return;
    }
    if (everything) {
      setShown(new Set([kind, ...[...shown].filter(isPlace)]));
      setWildShown(false);
      return;
    }
    const next = new Set(shown);
    if (next.has(kind)) next.delete(kind);
    else next.add(kind);
    if (!todoKinds.some((held) => next.has(held)) && !wildShown) showAll();
    else setShown(next);
  };
  const toggleWild = (on: boolean) => {
    if (everything) {
      setShown(new Set([...shown].filter(isPlace)));
      setWildShown(true);
      return;
    }
    if (!on && !todoKinds.some((held) => shown.has(held))) showAll();
    else setWildShown(on);
  };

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
            <h1 className="m-0 font-heading text-5xl leading-[0.85] font-normal">{t.title}</h1>
            {page.trainers.length > 0 && (
              <div className="flex flex-col gap-1">
                <SelectField
                  label={t.trainer}
                  value={trainer?.id ?? ""}
                  all={t.nobody}
                  size="sm"
                  onChange={(next) => setChosenTrainer(next)}
                  options={page.trainers.map((held) => ({ value: held.id, label: held.you ? t.you(held.name) : held.name }))}
                  className="w-full justify-between"
                />
                {trainer?.stateAt && (
                  <span className="flex items-center gap-1.5 px-1 text-sm text-muted-foreground">
                    <span aria-hidden="true" className={cn("size-2 flex-none rounded-full", fresh ? "animate-pulse bg-chart-2" : "bg-faint")} />
                    {syncedAgo(trainer.stateAt, now)}
                  </span>
                )}
              </div>
            )}
            {hasTrades && (
              <Segmented
                label={t.list}
                value={trading ? "trades" : "maps"}
                onChange={(next) => setTrading(next === "trades")}
                options={[
                  { value: "maps" as const, label: t.maps },
                  { value: "trades" as const, label: t.trades },
                ]}
                className="w-full"
              />
            )}
            {!trading && (
              <Segmented
                label={t.view}
                value={mode}
                onChange={setView}
                options={[
                  { value: "now" as const, label: t.modeNow, disabled: !trainer },
                  { value: "plan" as const, label: t.modePlan, disabled: !stages.length },
                  { value: "all" as const, label: t.modeAll },
                ]}
                className="w-full"
              />
            )}
            {mode === "plan" && stage !== null && (
              <SelectField
                label={t.stage}
                value={String(stage)}
                size="sm"
                onChange={(next) => setPlanStage(Number(next))}
                options={stageOptions}
                className="w-full justify-between"
              />
            )}
            <div className="flex gap-2">
              <label className={cn(fieldClass, "min-w-0 flex-1")}>
                <span className="sr-only">{t.search}</span>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t.searchShort}
                  className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-faint"
                />
              </label>
              {!trading && (
                <KindFilter
                  kinds={kinds}
                  counts={counts}
                  shown={shown}
                  onToggle={toggle}
                  progress={progress}
                  wildUsed={wildUsed}
                  wild={wildMaps.length}
                  left={trainer && mode !== "now" ? { on: leftOnly, set: setLeftOnly, maps: leftMaps, tracked } : null}
                  wildShown={wildShown}
                  onWild={toggleWild}
                  onAll={() => {
                    showAll();
                    setLeftOnly(false);
                  }}
                />
              )}
            </div>
            <p aria-live="polite" className="m-0 text-sm font-bold text-muted-foreground tabular-nums">
              {summary}
            </p>
          </div>
          {trading ? (
            <MapTrades rows={trades} trainer={trainer?.tradeable ? trainer : null} picked={picked} onPick={pickTrade} />
          ) : (
            <ul className="m-0 flex min-h-48 flex-1 list-none flex-col overflow-y-auto border-t-3 p-1.5">
              {listed.length === 0 && <li className="px-2 py-3 text-muted-foreground">{t.noMatch}</li>}
              {groups.map((group) => {
                const lone = group.rows.length === 1 && group.rows[0]!.map.name === group.place;
                return (
                  <li key={group.place}>
                    {!lone && <p className="m-0 px-2 pt-2.5 pb-0.5 text-sm font-bold tracking-wide text-muted-foreground uppercase">{group.place}</p>}
                    <ul className={cn("m-0 list-none p-0", !lone && "ml-2 border-l-2 border-cell pl-1")}>
                      {group.rows.map(({ map: held, count, once, left, nth, wild }) => (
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
                              <MapName map={held} nth={nth} />
                            </span>
                            {trainer && wild && !used.has(held.id) && (
                              <span title={t.unused} className="relative size-2 flex-none rounded-full bg-primary">
                                <span className="sr-only">{t.unused}</span>
                              </span>
                            )}
                            {mode === "now" ? (
                              count > 0 && <span className="text-sm font-bold text-primary tabular-nums">{count}</span>
                            ) : left !== null && once > 0 ? (
                              left === 0 ? (
                                <Check aria-label={t.allDone} className="size-4 flex-none text-muted-foreground" />
                              ) : (
                                <span title={t.left(left)} className="text-sm font-bold text-primary tabular-nums">
                                  {left}
                                </span>
                              )
                            ) : (
                              count > 0 && <span className="text-sm text-muted-foreground tabular-nums">{count}</span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
        <section
          aria-labelledby={map ? "map-title" : undefined}
          className={cn(
            "flex min-h-0 min-w-0 flex-col rounded-2xl border-3 bg-card min-[45rem]:col-start-2 min-[45rem]:row-start-1",
            !viewing && "max-[45rem]:hidden",
          )}
        >
          {map ? (
            <MapView map={map} src={src} pins={pins} picked={here} focus={focus} stateOf={stateOf} onPick={pickPin} onBack={() => setViewing(false)} />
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
          {map && wildKept(map) && (
            <div className="flex flex-none items-center justify-between gap-2 border-b px-3 py-2">
              <span className="font-bold">{t.wild}</span>
              {trainer && <UseMark used={used.has(map.id)}>{used.has(map.id) ? t.used : t.unused}</UseMark>}
            </div>
          )}
          {pins.length === 0 && <p className="m-0 px-3 py-3 text-muted-foreground">{t.noObjects}</p>}
          <ul className="m-0 flex list-none flex-col gap-1 p-1.5">
            {pins.map((pin) => {
              const asks = asksOf(pin.spot);
              const state = stateOf(pin);
              const done = state === "done";
              const gone = state === "gone";
              const waiting = state === "waiting";
              return (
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
                      <KindDot kind={pin.spot.kind} className={cn(state !== "open" && "opacity-35")} />
                    </span>
                    <span className={cn("flex min-w-0 flex-1 flex-col leading-tight", state !== "open" && "opacity-50")}>
                      <span className="truncate font-bold">{kindName(pin.spot)}</span>
                      {pin.spot.label && <span className="truncate text-sm">{pin.spot.label}</span>}
                      {asks.map((line) => (
                        <span key={line} className="text-sm text-muted-foreground">
                          {line}
                        </span>
                      ))}
                    </span>
                    {done && <Check aria-label={t.done} className="size-4 flex-none text-muted-foreground" />}
                    {gone && <Ban aria-label={t.gone} className="size-4 flex-none text-muted-foreground" />}
                    {waiting && <Lock aria-label={t.waiting} className="size-4 flex-none text-muted-foreground" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </main>
  );
}
