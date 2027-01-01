import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import type { BagItem, BagTm } from "../../../shared/mon";
import { GapWarning } from "@/components/pc/summary";
import type { ExportGap } from "../../../shared/snapshot";
import { UnknownMark } from "@/components/marks";
import { CategoryTag, TypeTag } from "@/components/pc/summary";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useGameIcons, type GameIcons } from "@/lib/item-icons";
import { money as formatMoney } from "@/lib/records";
import { messages } from "../../../shared/i18n";
import { Z_TYPE_DISCS } from "../../../shared/items";

const t = messages({
  en: {
    items: "Items",
    berries: "Berries",
    tms: "TMs",
    bag: "Bag",
    money: "Money",
    moneySr: " money",
    pockets: "Pockets",
    searchLabel: "Search the bag",
    search: "Search",
    close: "Close the bag",
    noTms: "No TMs in this export",
    noItems: "No items in this export",
    nothing: "Nothing matches",
    empty: "Empty",
    power: "Pow.",
    accuracy: "Acc.",
  },
  es: {
    items: "Objetos",
    berries: "Bayas",
    tms: "MT",
    bag: "Mochila",
    money: "Dinero",
    moneySr: " de dinero",
    pockets: "Bolsillos",
    searchLabel: "Buscar en la mochila",
    search: "Buscar",
    close: "Cerrar la mochila",
    noTms: "No hay MT en esta exportación",
    noItems: "No hay objetos en esta exportación",
    nothing: "No hay coincidencias",
    empty: "Vacío",
    power: "Pot.",
    accuracy: "Prec.",
  },
});

type PocketId = "items" | "berries" | "tms";

export function MiniSeta({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <path d="M4 1h4v1H4zM2 2h8v1H2zM1 3h10v3H1z" className="fill-pixel-red" />
      <path d="M3 3h2v2H3zM8 2h1v2H8zM6 4h1v1H6z" className="fill-white" />
      <path d="M4 6h4v4H4zM3 10h6v1H3z" className="fill-seta-stem" />
    </svg>
  );
}

export function Mint({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <path d="M6 1h3v1H6zM4 2h6v1H4zM3 3h7v2H3zM2 5h7v2H2zM2 7h5v1H2zM3 8h2v1H3z" className="fill-green" />
      <path d="M8 3h1v1H8zM7 4h1v1H7zM6 5h1v1H6zM5 6h1v1H5zM4 7h1v1H4z" className="fill-ink" />
      <path d="M2 9h2v1H2zM1 10h2v1H1z" className="fill-seta-stem" />
    </svg>
  );
}

const GAME_ICON_SIZE = 48;

export function GameSprite({ icons, at, scale }: { icons: GameIcons; at: [number, number, number, number]; scale: number }) {
  const k = (scale * 24) / GAME_ICON_SIZE;
  const [x, y, w, h] = at;
  return (
    <span
      aria-hidden="true"
      className="block flex-none [image-rendering:pixelated]"
      style={{
        width: w * k,
        height: h * k,
        backgroundImage: `url(${icons.url})`,
        backgroundPosition: `${-x * k}px ${-y * k}px`,
        backgroundSize: `${icons.width * k}px ${icons.height * k}px`,
      }}
    />
  );
}

export function ItemIcon({ item, scale = 1 }: { item: BagItem; scale?: 1 | 2 | 3 }) {
  const box = scale === 3 ? "size-18" : scale === 2 ? "size-12" : "size-6";
  const icons = useGameIcons();
  const stem = icons && (item.game ?? icons.showdown[item.id]);
  const at = stem ? icons?.at[stem] : undefined;
  if (icons && at) {
    return (
      <span className={cn("grid flex-none place-items-center overflow-hidden", box)}>
        <GameSprite icons={icons} at={at} scale={scale} />
      </span>
    );
  }
  return (
    <span className={cn("relative grid flex-none place-items-center overflow-hidden rounded-md", box, !item.icon && "bg-muted")}>
      {item.icon && (
        <span
          aria-hidden="true"
          className={cn("block size-6 flex-none [image-rendering:pixelated]", scale === 3 ? "scale-300" : scale === 2 ? "scale-200" : "")}
          style={{ background: `url(${item.icon.url}) no-repeat ${item.icon.left}px ${item.icon.top}px` }}
        />
      )}
    </span>
  );
}

export function GameItemIcon({ item, scale = 1 }: { item: string; scale?: 1 | 3 }) {
  const icons = useGameIcons();
  const at = icons?.at[item];
  return <span className={cn("grid flex-none place-items-center overflow-hidden", scale === 3 ? "size-18" : "size-6")}>{icons && at && <GameSprite icons={icons} at={at} scale={scale} />}</span>;
}

export function TmIcon({ type, className }: { type: string | null; className?: string }) {
  const icons = useGameIcons();
  const named = type?.toUpperCase() ?? "";
  const at = icons ? (icons.at[`machine_${named}`] ?? icons.at[Z_TYPE_DISCS[named] ?? ""]) : undefined;
  if (icons && at) return <GameSprite icons={icons} at={at} scale={3} />;
  return <TmDisc type={type} className={className} />;
}

function TmDisc({ type, className }: { type: string | null; className?: string }) {
  return (
    <svg viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      <path
        fillRule="evenodd"
        d="M3 0h4v1H3zM1 1h8v1H1zM0 2h10v6H0zM1 8h8v1H1zM3 9h4v1H3zM4 4h2v2H4z"
        style={{ fill: type ? `var(--type-${type.toLowerCase()}, var(--faint))` : "var(--faint)" }}
      />
      <path d="M2 2h2v1H2zM1 3h1v2H1z" className="fill-white/55" />
    </svg>
  );
}

interface BagProps {
  items: readonly BagItem[];
  tms: readonly BagTm[];
  setas: number | null;
  money: number | null;
  gaps?: readonly ExportGap[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function Bag({ items, tms, setas, money, gaps = [], open, onOpenChange }: BagProps) {
  const [pocket, setPocket] = useState<PocketId>("items");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    if (open) setPicked(null);
  }, [open]);
  const q = query.trim().toLowerCase();

  const pockets: [PocketId, string, number][] = [
    ["items", t.items, items.filter((i) => i.pocket === "items").length],
    ["berries", t.berries, items.filter((i) => i.pocket === "berries").length],
    ["tms", t.tms, tms.length],
  ];
  const shownTms = pocket === "tms" ? tms.filter((tm) => !q || tm.move.name.toLowerCase().includes(q) || tm.label.toLowerCase().includes(q)) : [];
  const shownItems = pocket === "tms" ? [] : items.filter((item) => item.pocket === pocket && (!q || item.name.toLowerCase().includes(q)));
  const firstKey = pocket === "tms" ? (shownTms[0] && `tm:${shownTms[0].label}`) : (shownItems[0] && `item:${shownItems[0].id}`);
  const selectedKey = picked ?? firstKey ?? null;
  const selectedTm = shownTms.find((tm) => `tm:${tm.label}` === selectedKey);
  const selectedItem = shownItems.find((item) => `item:${item.id}` === selectedKey);
  const rowClass = (on: boolean) =>
    cn(
      "w-full cursor-pointer rounded-[10px] border-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default",
      on ? "border-primary bg-cell" : "border-cell bg-card hover:border-primary",
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-auto bottom-0 flex h-[90svh] max-w-none translate-y-0 flex-col gap-0 overflow-hidden rounded-t-2xl rounded-b-none border-3 border-cell-hi bg-card p-0 ring-0 sm:top-1/2 sm:bottom-auto sm:h-[min(780px,calc(100svh-80px))] sm:w-[min(1040px,calc(100vw-4rem))] sm:max-w-none sm:-translate-y-1/2 sm:rounded-[18px] sm:shadow-[0_12px_0_0_var(--edge)]"
      >
        <div className="flex flex-none flex-wrap items-center gap-x-4 gap-y-3 border-b-3 py-3 pr-3 pl-5 sm:py-4 sm:pr-4 sm:pl-6">
          <svg viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true" className="size-7.5 flex-none">
            <path d="M3 0h4v1H3zM2 1h1v2H2zM7 1h1v2H7z" className="fill-trophy-rim" />
            <path d="M1 3h8v1H1zM0 4h10v5H0zM1 9h8v1H1z" className="fill-orange" />
            <path d="M0 5h10v1H0z" className="fill-bag-strap" />
            <path d="M4 5h2v2H4z" className="fill-yellow" />
          </svg>
          <DialogTitle className="m-0 min-w-0 truncate font-heading text-[2.75rem] leading-none font-normal">
            {t.bag}
          </DialogTitle>
          <div className="flex items-center gap-3 font-heading text-[1.625rem] leading-none text-subtle">
            <span title="Mini Setas" className="flex items-center gap-1.5">
              <MiniSeta className="size-6" />
              {setas ?? "?"}
              <span className="sr-only"> Mini Setas</span>
            </span>
            <span title={t.money} className="tabular-nums">
              {formatMoney(money)}
              <span className="sr-only">{t.moneySr}</span>
            </span>
          </div>
          <div role="tablist" aria-label={t.pockets} className="order-last flex w-full gap-1 rounded-xl border-3 bg-ink p-1 sm:order-none sm:ml-3 sm:w-auto">
            {pockets.map(([id, name, count]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={pocket === id}
                onClick={() => {
                  setPocket(id);
                  setPicked(null);
                }}
                className={cn(
                  "flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border-none px-3.5 font-heading text-[1.4375rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex-none",
                  pocket === id ? "bg-border text-white" : "bg-transparent text-muted-foreground hover:bg-cell hover:text-white",
                )}
              >
                {name}
                <span className={pocket === id ? "text-subtle" : "text-faint"}>{count}</span>
              </button>
            ))}
          </div>
          <div className="flex-1" />
          <label className="order-last flex h-12 w-full items-center gap-2 rounded-[10px] border-3 bg-ink px-3 focus-within:border-primary sm:order-none sm:w-55">
            <Search className="size-4 flex-none text-muted-foreground" aria-hidden="true" />
            <span className="sr-only">{t.searchLabel}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.search}
              className="min-w-0 flex-1 bg-transparent outline-none"
            />
          </label>
          <DialogPrimitive.Close
            aria-label={t.close}
            className="grid size-12 flex-none cursor-pointer place-items-center rounded-[10px] border-3 border-cell-hi bg-cell text-subtle outline-none hover:border-primary hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <X className="size-5" aria-hidden="true" />
          </DialogPrimitive.Close>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-box px-4 py-3.5">
          {(pocket === "tms" ? gaps.includes("tms") : gaps.includes("items")) && (
            <div className="mb-3">
              <GapWarning>{pocket === "tms" ? t.noTms : t.noItems}</GapWarning>
            </div>
          )}
          {pocket === "tms" ? (
            <ul className="m-0 grid list-none gap-1.5 p-0 lg:grid-cols-2">
              {shownTms.map((tm) => {
                const key = `tm:${tm.label}`;
                return (
                  <li key={tm.label}>
                    <button
                      type="button"
                      aria-pressed={key === selectedKey}
                      onClick={() => setPicked(key)}
                      className={cn(rowClass(key === selectedKey), "grid min-h-13 grid-cols-[52px_56px_minmax(0,1fr)_auto_30px_36px] items-center gap-x-2.5 px-3 max-sm:grid-cols-[44px_56px_minmax(0,1fr)_auto_30px_36px] max-sm:gap-x-1.5 disabled:opacity-50")}
                    >
                      <span className="font-heading text-[1.375rem] text-muted-foreground">{tm.label}</span>
                      <TypeTag type={tm.type} className="px-0 text-[1.0625rem] leading-5.5" />
                      <span className="min-w-0 truncate text-[0.9375rem] font-bold">
                        {tm.move.name}
                        {tm.move.marked && <UnknownMark />}
                      </span>
                      <CategoryTag category={tm.category} />
                      <span className="text-right font-heading text-[1.3125rem] text-white">{tm.power ?? "—"}</span>
                      <span className="text-right font-heading text-[1.3125rem] text-muted-foreground">{tm.accuracy === null ? "—" : `${tm.accuracy}%`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="m-0 grid list-none gap-1.5 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {shownItems.map((item) => {
                const key = `item:${item.id}`;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-pressed={key === selectedKey}
                      onClick={() => setPicked(key)}
                      className={cn(rowClass(key === selectedKey), "flex min-h-14 items-center gap-2.5 py-0.5 pr-3.5 pl-1 disabled:opacity-50")}
                    >
                      <ItemIcon item={item} scale={2} />
                      <span className="min-w-0 flex-1 truncate text-[0.9375rem] font-bold">
                        {item.name}
                        {item.marked && <UnknownMark />}
                      </span>
                      <span className="flex-none font-heading text-2xl text-subtle">×{item.quantity}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {(pocket === "tms" ? shownTms : shownItems).length === 0 && (
            <p className="my-10 text-center font-heading text-[1.625rem] text-prose">{q ? t.nothing : t.empty}</p>
          )}
        </div>
        {(selectedTm || selectedItem) && (
          <div className="flex min-h-33 flex-none items-center gap-5 border-t-3 bg-card px-5 py-4 sm:px-6">
            <span className="grid size-24 flex-none place-items-center rounded-[14px] border-3 bg-box max-sm:size-18">
              {selectedTm ? <TmIcon type={selectedTm.type} className="size-16 max-sm:size-12" /> : selectedItem && <ItemIcon item={selectedItem} scale={3} />}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1.5">
                {selectedTm && <span className="font-heading text-[1.625rem] text-muted-foreground">{selectedTm.label}</span>}
                <span className="font-heading text-[2.125rem] leading-none">{selectedTm ? selectedTm.move.name : selectedItem?.name}</span>
                {selectedItem && <span className="font-heading text-[1.625rem] text-subtle">×{selectedItem.quantity}</span>}
                {selectedTm && (
                  <span className="flex flex-wrap items-center gap-2">
                    <TypeTag type={selectedTm.type} />
                    <CategoryTag category={selectedTm.category} className="text-xl leading-normal" />
                    <span className="font-heading text-[1.375rem] text-muted-foreground">
                      {t.power} <span className="text-foreground">{selectedTm.power ?? "—"}</span>
                    </span>
                    <span className="font-heading text-[1.375rem] text-muted-foreground">
                      {t.accuracy} <span className="text-foreground">{selectedTm.accuracy ?? "—"}</span>
                    </span>
                  </span>
                )}
              </span>
              <p className="m-0 text-base leading-[1.45] text-prose">{(selectedTm ? selectedTm.desc : selectedItem?.desc) || "—"}</p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
