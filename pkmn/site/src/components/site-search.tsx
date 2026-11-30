import { useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import type { Hit, HitKind } from "@/lib/dex-search";
import { best } from "@/lib/search-rank";
import { loadSiteIndex, learnsLabel, type SiteIndex, type SiteKind, whoLabel } from "@/lib/site-index";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";

const t = messages({
  en: {
    label: "Search the site, Pokémon, moves, items and abilities",
    placeholder: "Search trainers, teams, Pokémon, moves…",
    none: "No matches",
    loading: "Loading…",
    onSite: "On the site",
    dex: "Pokédex",
    kinds: { pokemon: "Pokémon", move: "Move", item: "Item", ability: "Ability", series: "Series", page: "Page", trainer: "Trainer", team: "Team", who: "Ability search", learns: "Move search" } as Record<HitKind | SiteKind, string>,
  },
  es: {
    label: "Buscar en la web, Pokémon, movimientos, objetos y habilidades",
    placeholder: "Buscar entrenadores, equipos, Pokémon, movimientos…",
    none: "Sin resultados",
    loading: "Cargando…",
    onSite: "En la web",
    dex: "Pokédex",
    kinds: { pokemon: "Pokémon", move: "Movimiento", item: "Objeto", ability: "Habilidad", series: "Serie", page: "Página", trainer: "Entrenador", team: "Equipo", who: "Buscar habilidad", learns: "Buscar movimiento" } as Record<HitKind | SiteKind, string>,
  },
});

const KIND_COLOUR: Record<HitKind | SiteKind, string> = {
  pokemon: "bg-red",
  move: "bg-cyan",
  item: "bg-yellow",
  ability: "bg-green",
  series: "bg-red",
  page: "bg-primary",
  trainer: "bg-cyan",
  team: "bg-yellow",
  who: "bg-green",
  learns: "bg-green",
};

type Search = (text: string, limit?: number) => Hit[];

type Row =
  | { key: string; group: "site"; kind: SiteKind; name: string; alt: string | null; href: string }
  | { key: string; group: "dex"; kind: HitKind; name: string; alt: string | null; url: string; sprite: string | null };

let dexModule: Promise<Search> | null = null;

const loadDex = () => (dexModule ??= import("@/lib/dex-search").then((m) => m.searchDex));

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

function rowsFor(text: string, site: SiteIndex | null, dex: Search | null): Row[] {
  if (!text.trim()) return [];
  const dexHits = dex ? dex(text, 6) : [];
  const siteRows: Row[] = site ? best(site.hits, text, 5).map((h) => ({ key: h.key, group: "site", kind: h.kind, name: h.name, alt: h.alt, href: h.href })) : [];
  if (site?.running != null) {
    for (const ability of dexHits.filter((h) => h.kind === "ability").slice(0, 2)) {
      siteRows.push({ key: `who:${ability.id}`, group: "site", kind: "who", name: whoLabel(ability.name, site.running), alt: null, href: `/series/${site.running}/search?ability=${encodeURIComponent(ability.id)}` });
    }
    for (const move of dexHits.filter((h) => h.kind === "move").slice(0, 2)) {
      siteRows.push({ key: `learns:${move.id}`, group: "site", kind: "learns", name: learnsLabel(move.name, site.running), alt: null, href: `/series/${site.running}/search?move=${encodeURIComponent(move.id)}` });
    }
  }
  return [...siteRows, ...dexHits.map((h): Row => ({ key: h.key, group: "dex", kind: h.kind, name: h.name, alt: h.alt, url: h.url, sprite: h.sprite }))];
}

export function SiteSearch({ className }: { className?: string }) {
  const id = useId();
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { data } = authClient.useSession();
  const me = data?.user && !data.user.admin ? data.user.id : null;
  const input = useRef<HTMLInputElement>(null);
  const siteLoad = useRef<Promise<SiteIndex> | null>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [dex, setDex] = useState<Search | null>(null);
  const [site, setSite] = useState<SiteIndex | null>(null);
  const [active, setActive] = useState(0);
  const rows = rowsFor(text, site, dex);

  useEffect(() => {
    siteLoad.current = null;
  }, [pathname]);

  useEffect(() => {
    const focus = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", focus);
    return () => window.removeEventListener("keydown", focus);
  }, []);

  const start = () => {
    setOpen(true);
    void loadDex().then((fn) => setDex(() => fn));
    if (!siteLoad.current) {
      siteLoad.current = loadSiteIndex(me);
      void siteLoad.current.then(setSite);
    }
  };

  const go = (row: Row) => {
    setOpen(false);
    setText("");
    input.current?.blur();
    if (row.group === "site") router.history.push(row.href);
    else window.open(row.url, "_blank", "noopener,noreferrer");
  };

  const showing = open && text.trim() !== "";
  const waiting = !dex && !site;

  return (
    <div className={cn("relative min-w-0", className)}>
      <label
        className={cn(
          "flex h-12 items-center gap-3 rounded-full border-3 bg-card pr-2 pl-4.5 transition-colors",
          open ? "border-primary" : "border-border hover:border-cell-hi",
        )}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4.5 flex-none fill-none stroke-muted-foreground stroke-[2.5]" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        <span className="sr-only">{t.label}</span>
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-expanded={showing}
          aria-controls={`${id}-list`}
          aria-activedescendant={showing && rows[active] ? `${id}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          value={text}
          placeholder={t.placeholder}
          onFocus={start}
          onBlur={() => setOpen(false)}
          onChange={(event) => {
            setText(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && rows.length) {
              event.preventDefault();
              setActive((active + 1) % rows.length);
            } else if (event.key === "ArrowUp" && rows.length) {
              event.preventDefault();
              setActive((active - 1 + rows.length) % rows.length);
            } else if (event.key === "Enter" && rows[active]) {
              event.preventDefault();
              go(rows[active]);
            } else if (event.key === "Escape") {
              setText("");
              input.current?.blur();
            }
          }}
          className="min-w-0 flex-1 bg-transparent text-[0.9375rem] text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
        />
        <kbd className="hidden flex-none rounded-lg bg-cell px-2.5 py-1 font-sans text-xs font-bold text-subtle sm:block">{isMac ? "⌘ K" : "Ctrl K"}</kbd>
      </label>
      {showing && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label={t.label}
          className="absolute inset-x-0 top-full z-40 m-0 mt-2 flex max-h-[min(34rem,70svh)] list-none flex-col gap-0.5 overflow-y-auto rounded-2xl border-3 border-cell-hi bg-ink p-1.5 shadow-[0_8px_0_var(--edge)]"
        >
          {waiting ? (
            <li className="px-3 py-2.5 text-sm text-muted-foreground">{t.loading}</li>
          ) : rows.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-muted-foreground">{t.none}</li>
          ) : (
            rows.map((row, index) => (
              <SearchRow key={row.key} id={`${id}-${index}`} row={row} active={index === active} heading={index === 0 || rows[index - 1]!.group !== row.group} onHover={() => setActive(index)} onPick={() => go(row)} />
            ))
          )}
        </ul>
      )}
    </div>
  );
}

function SearchRow({ id, row, active, heading, onHover, onPick }: { id: string; row: Row; active: boolean; heading: boolean; onHover: () => void; onPick: () => void }) {
  return (
    <>
      {heading && (
        <li role="presentation" className="px-2.5 pt-2 pb-1 text-[0.6875rem] font-bold tracking-wider text-muted-foreground uppercase">
          {row.group === "site" ? t.onSite : t.dex}
        </li>
      )}
      <li
        id={id}
        role="option"
        aria-selected={active}
        onMouseDown={(event) => event.preventDefault()}
        onMouseEnter={onHover}
        onClick={onPick}
        className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2.5", active && "bg-cell")}
      >
        <span className="grid size-10 flex-none place-items-center">
          {row.group === "dex" && row.sprite ? (
            <img src={row.sprite} alt="" className="max-h-10 max-w-10 [image-rendering:pixelated]" />
          ) : (
            <span aria-hidden="true" className={cn("size-3 rounded-[3px]", KIND_COLOUR[row.kind])} />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate font-heading text-2xl leading-none text-white">{row.name}</span>
          {row.alt && <span className="truncate text-xs text-muted-foreground">{row.alt}</span>}
        </span>
        <span className="flex flex-none flex-col items-end text-xs leading-tight">
          <span className="font-bold text-subtle">{t.kinds[row.kind]}</span>
          {row.group === "dex" && <span className="text-muted-foreground">{row.kind === "pokemon" ? "Pokémon DB" : "WikiDex"} ↗</span>}
        </span>
      </li>
    </>
  );
}
