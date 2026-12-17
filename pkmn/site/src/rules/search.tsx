import { ChevronDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { type KeyboardEvent, type MouseEvent, type RefObject, useEffect, useRef, useState } from "react";
import { fold } from "@/lib/search-rank";
import { cn } from "@/lib/utils";
import { findIn, type Hit, type Piece } from "@/rules/find";
import { messages } from "../../shared/i18n";

const t = messages({
  en: {
    label: "Search the rules",
    results: "Sections that match",
    count: (n: number) => (n === 0 ? "No section matches" : n === 1 ? "1 section" : `${n} sections`),
    place: (at: number, n: number) => `${at} of ${n} sections`,
    previous: "Previous match",
    next: "Next match",
    clear: "Clear the search",
  },
  es: {
    label: "Buscar en las reglas",
    results: "Apartados que coinciden",
    count: (n: number) => (n === 0 ? "Ningún apartado coincide" : n === 1 ? "1 apartado" : `${n} apartados`),
    place: (at: number, n: number) => `${at} de ${n} apartados`,
    previous: "Coincidencia anterior",
    next: "Coincidencia siguiente",
    clear: "Borrar la búsqueda",
  },
});

const MARKS = "rules-search";

function reveal(hit: Hit) {
  for (const range of hit.ranges) {
    for (let box = range.startContainer.parentElement?.closest("details"); box; box = box.parentElement?.closest("details")) box.open = true;
  }
  requestAnimationFrame(() => {
    const { top, bottom } = hit.shown.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) hit.shown.startContainer.parentElement?.scrollIntoView({ block: "center" });
  });
}

function Marked({ pieces }: { pieces: Piece[] }) {
  return pieces.map(([text, marked], index) =>
    marked ? (
      <mark key={index} className="rounded-sm bg-yellow text-ink">
        {text}
      </mark>
    ) : (
      text
    ),
  );
}

export function useRulesSearch(within: RefObject<HTMLElement | null>) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [listing, setListing] = useState(false);

  useEffect(() => {
    if (!("highlights" in CSS)) return;
    CSS.highlights.set(MARKS, new Highlight(...hits.flatMap((hit) => hit.ranges)));
    return () => void CSS.highlights.delete(MARKS);
  }, [hits]);

  useEffect(() => {
    const root = within.current;
    if (!root || query === "") return;
    const observer = new MutationObserver(() => setHits(findIn(root, query)));
    observer.observe(root, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [query, within]);

  const ask = (text: string) => {
    setQuery(text);
    setPicked(null);
    setListing(true);
    setHits(within.current ? findIn(within.current, text) : []);
  };
  const pick = (hit: Hit) => {
    setPicked(hit.id);
    setListing(false);
    reveal(hit);
  };
  const at = hits.findIndex((hit) => hit.id === picked);
  const step = (by: 1 | -1) => {
    const hit = hits[at === -1 ? (by === 1 ? 0 : hits.length - 1) : (at + by + hits.length) % hits.length];
    if (!hit) return;
    window.location.replace(`#${hit.id}`);
    pick(hit);
  };
  const asked = fold(query).length > 1;
  return { query, hits, ask, pick, step, at, asked, listing: asked && listing, setListing };
}

type Searching = ReturnType<typeof useRulesSearch>;

const stepClass = "grid size-9 flex-none cursor-pointer place-items-center rounded-lg text-subtle outline-none hover:bg-cell hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50";

export function SearchSteps({ search: { hits, at, step, listing }, onList, className }: { search: Searching; onList: () => void; className?: string }) {
  if (hits.length === 0) return null;
  return (
    <div className={cn("flex flex-none items-center gap-0.5", className)}>
      <button type="button" aria-label={t.previous} title={t.previous} onClick={() => step(-1)} className={stepClass}>
        <ChevronLeft aria-hidden="true" className="size-5" />
      </button>
      <button
        type="button"
        aria-expanded={listing}
        onClick={onList}
        className="flex min-h-9 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-[0.9375rem] font-bold whitespace-nowrap text-subtle tabular-nums outline-none hover:bg-cell hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {at === -1 ? t.count(hits.length) : t.place(at + 1, hits.length)}
        <ChevronDown aria-hidden="true" className={cn("size-4", listing && "rotate-180")} />
      </button>
      <button type="button" aria-label={t.next} title={t.next} onClick={() => step(1)} className={stepClass}>
        <ChevronRight aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}

export function RulesSearch({ search, onPick }: { search: Searching; onPick: () => void }) {
  const { query, hits, ask, pick, asked, at, listing, setListing } = search;
  const list = useRef<HTMLUListElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      ask("");
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      const first = list.current?.querySelector("a");
      if (!first) return;
      event.currentTarget.blur();
      first.click();
    }
  };
  const follow = (event: MouseEvent, hit: Hit) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    onPick();
    pick(hit);
  };

  return (
    <div role="search" aria-label={t.label} className={cn("flex flex-col gap-2", listing ? "min-h-0" : "flex-none", hits.length > 0 && !listing && "mb-1 border-b-3 pb-3", !asked && "mb-1.5")}>
      <label className="flex h-11 w-full flex-none items-center gap-2 rounded-[10px] border-3 bg-ink px-3 focus-within:border-primary">
        <Search className="size-4 flex-none text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">{t.label}</span>
        <input
          ref={input}
          type="search"
          autoComplete="off"
          value={query}
          onChange={(event) => ask(event.target.value)}
          onKeyDown={onKeyDown}
          onClick={() => setListing(true)}
          placeholder={t.label}
          className="min-w-0 flex-1 bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query !== "" && (
          <button
            type="button"
            aria-label={t.clear}
            title={t.clear}
            onClick={() => {
              ask("");
              input.current?.focus();
            }}
            className="-mr-1.5 grid size-8 flex-none cursor-pointer place-items-center rounded-md text-muted-foreground outline-none hover:bg-cell hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <X aria-hidden="true" className="size-4.5" />
          </button>
        )}
      </label>
      <p role="status" className={cn("m-0 flex-none px-2.5 text-[0.9375rem] font-bold text-muted-foreground", (!asked || hits.length > 0) && "sr-only")}>
        {asked && t.count(hits.length)}
      </p>
      <SearchSteps search={search} onList={() => setListing(!listing)} />
      {listing && hits.length > 0 && (
        <ul
          ref={list}
          aria-label={t.results}
          className="m-0 flex min-h-0 list-none flex-col gap-0.5 overflow-y-auto overscroll-contain p-0 [scrollbar-color:var(--cell-hi)_transparent] [scrollbar-width:thin]"
        >
          {hits.map((hit, index) => (
            <li key={hit.id}>
              <a
                href={`#${hit.id}`}
                onClick={(event) => follow(event, hit)}
                aria-current={index === at ? "true" : undefined}
                className={cn("flex flex-col gap-0.5 rounded-lg px-2.5 py-2 outline-none hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset", index === at && "bg-cell")}
              >
                <span className="flex flex-wrap items-baseline gap-x-2.5">
                  <span className="font-heading text-[1.375rem] leading-tight text-primary">
                    <Marked pieces={hit.title} />
                  </span>
                  {hit.under && <span className="text-sm font-bold text-muted-foreground">{hit.under}</span>}
                </span>
                {hit.excerpt && (
                  <span className="line-clamp-3 text-[0.9375rem] leading-snug text-subtle">
                    <Marked pieces={hit.excerpt} />
                  </span>
                )}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
