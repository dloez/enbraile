import { Search } from "lucide-react";
import { type KeyboardEvent, type MouseEvent, type RefObject, useEffect, useRef, useState } from "react";
import { readPage } from "@/components/page";
import { useMediaQuery } from "@/hooks/use-media-query";
import { fold } from "@/lib/search-rank";
import { cn } from "@/lib/utils";
import { findIn, type Hit, type Piece } from "@/rules/find";
import { messages } from "../../shared/i18n";

const t = messages({
  en: {
    label: "Search the rules",
    results: "Sections that match",
    count: (n: number) => (n === 0 ? "No section matches" : n === 1 ? "1 section" : `${n} sections`),
  },
  es: {
    label: "Buscar en las reglas",
    results: "Apartados que coinciden",
    count: (n: number) => (n === 0 ? "Ningún apartado coincide" : n === 1 ? "1 apartado" : `${n} apartados`),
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

export function RulesSearch({ within }: { within: RefObject<HTMLElement | null> }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const desktop = useMediaQuery("(min-width: 40rem)");

  useEffect(() => {
    if (!("highlights" in CSS)) return;
    CSS.highlights.set(MARKS, new Highlight(...hits.flatMap((hit) => hit.ranges)));
    return () => void CSS.highlights.delete(MARKS);
  }, [hits]);

  useEffect(() => {
    const root = within.current;
    if (!root || query === "") return;
    const observer = new MutationObserver((changes) => {
      if (changes.some((change) => !box.current?.contains(change.target))) setHits(findIn(root, query));
    });
    observer.observe(root, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [query, within]);

  const search = (text: string) => {
    setQuery(text);
    const found = within.current ? findIn(within.current, text) : [];
    setHits(found);
    if (!desktop && found.length > 0) box.current?.scrollIntoView();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      search("");
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      const first = list.current?.querySelector("a");
      if (!first) return;
      event.currentTarget.blur();
      first.click();
    }
  };
  const onPick = (event: MouseEvent, hit: Hit) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    reveal(hit);
  };

  const asked = fold(query).length > 1;
  return (
    <div ref={box} role="search" aria-label={t.label} className={cn(readPage, "flex-none scroll-mt-4 gap-2.5")}>
      <label className="flex h-12 w-full items-center gap-2 rounded-[10px] border-3 bg-ink px-3 focus-within:border-primary sm:max-w-160">
        <Search className="size-4 flex-none text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">{t.label}</span>
        <input
          type="search"
          autoComplete="off"
          value={query}
          onChange={(event) => search(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t.label}
          className="min-w-0 flex-1 bg-transparent outline-none"
        />
      </label>
      <p role="status" className={cn("m-0 text-[0.9375rem] font-bold text-muted-foreground", !asked && "sr-only")}>
        {asked && t.count(hits.length)}
      </p>
      {hits.length > 0 && (
        <ul
          ref={list}
          aria-label={t.results}
          className="m-0 flex max-h-[60svh] list-none flex-col gap-0.5 overflow-y-auto rounded-2xl border-3 bg-card p-2 [scrollbar-color:var(--cell-hi)_transparent] [scrollbar-width:thin]"
        >
          {hits.map((hit) => (
            <li key={hit.id}>
              <a
                href={`#${hit.id}`}
                onClick={(event) => onPick(event, hit)}
                className="flex flex-col gap-0.5 rounded-lg px-2.5 py-2 outline-none hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
              >
                <span className="flex flex-wrap items-baseline gap-x-2.5">
                  <span className="font-heading text-[1.375rem] leading-tight text-primary">
                    <Marked pieces={hit.title} />
                  </span>
                  {hit.under && <span className="text-sm font-bold text-muted-foreground">{hit.under}</span>}
                </span>
                {hit.excerpt && (
                  <span className="line-clamp-2 max-w-[90ch] text-[0.9375rem] leading-snug text-subtle">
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
