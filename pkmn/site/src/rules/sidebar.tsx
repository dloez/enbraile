import { List, Search } from "lucide-react";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { buttonClass } from "@/components/controls";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { type BandId, bandStyle } from "@/rules/band";
import { CopyRules } from "@/rules/copy";
import { RulesSearch, SearchSteps, useRulesSearch } from "@/rules/search";
import { messages } from "../../shared/i18n";
import type { SeriesRulesPage } from "../../shared/series-rules";

const t = messages({
  en: { contents: "Contents", open: "Contents and search", matches: "matches the search" },
  es: { contents: "Índice", open: "Índice y búsqueda", matches: "coincide con la búsqueda" },
});

export type Entry = { id: BandId; text: string; level: 1 } | { id: string; text: string; level: 2 | 3 };

const FITS_BESIDE = "(min-width: 118.75rem)";

const LEVELS = {
  1: "pl-2.5 font-heading text-2xl text-(--band)",
  2: "pl-2.5 font-bold text-subtle",
  3: "pl-6 text-sm font-bold text-muted-foreground",
} as const;

function useReading(entries: Entry[], ready: boolean): string | null {
  const [reading, setReading] = useState<string | null>(null);
  useEffect(() => {
    const update = () => {
      const drawn = entries.flatMap(({ id }) => document.getElementById(id) ?? []);
      const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const current = atEnd ? drawn.at(-1) : (drawn.findLast((one) => one.getBoundingClientRect().top <= 120) ?? drawn[0]);
      setReading(current?.id ?? null);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [entries, ready]);
  return reading;
}

function Index({ entries, reading, matched, onPick }: { entries: Entry[]; reading: string | null; matched: Set<string>; onPick: () => void }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = box.current;
    const link = nav?.querySelector("[aria-current]");
    if (!nav || !link) return;
    const [outer, inner] = [nav.getBoundingClientRect(), link.getBoundingClientRect()];
    if (inner.top < outer.top || inner.bottom > outer.bottom) nav.scrollTop += inner.top - outer.top - outer.height / 2;
  }, [reading]);
  return (
    <nav ref={box} aria-label={t.contents} className="min-h-0 overflow-y-auto overscroll-contain [scrollbar-color:var(--cell-hi)_transparent] [scrollbar-width:thin]">
      <ol className="m-0 flex list-none flex-col gap-0.5 p-0.75">
        {entries.map(({ id, text, level }) => (
          <li key={id} className={level === 1 ? "mt-3 first:mt-0" : undefined}>
            <a
              href={`#${id}`}
              style={level === 1 ? bandStyle(id as BandId) : undefined}
              onClick={onPick}
              aria-current={id === reading ? "location" : undefined}
              className={cn(
                "flex items-center justify-between gap-2 rounded-lg py-1 pr-2 leading-snug outline-none hover:bg-cell hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50",
                LEVELS[level],
                id === reading && "bg-cell text-white",
              )}
            >
              {text}
              {matched.has(id) && (
                <span className="size-2.5 flex-none rounded-full bg-yellow">
                  <span className="sr-only">{t.matches}</span>
                </span>
              )}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

const EDGE = 16;

function fitBeside(box: HTMLElement | null) {
  const column = box?.parentElement;
  if (!box || !column) return;
  const fit = () => {
    const top = column.getBoundingClientRect().top + parseFloat(getComputedStyle(column).paddingTop);
    box.style.maxHeight = `${window.innerHeight - Math.max(top, EDGE) - EDGE}px`;
  };
  const hold = (event: WheelEvent) => {
    if (event.ctrlKey) return;
    const scroller = (event.target as Element).closest("nav, ul");
    if (!scroller || scroller.scrollHeight <= scroller.clientHeight) event.preventDefault();
  };
  fit();
  const resized = new ResizeObserver(fit);
  resized.observe(document.body);
  window.addEventListener("scroll", fit, { passive: true });
  window.addEventListener("resize", fit);
  box.addEventListener("wheel", hold, { passive: false });
  return () => {
    resized.disconnect();
    window.removeEventListener("scroll", fit);
    window.removeEventListener("resize", fit);
    box.removeEventListener("wheel", hold);
  };
}

function keepKeyboardDown(event: Event) {
  if (!window.matchMedia("(pointer: coarse)").matches) return;
  event.preventDefault();
  (event.currentTarget as HTMLElement).focus();
}

export function RulesSidebar({ page, entries, within, ready }: { page: SeriesRulesPage; entries: Entry[]; within: RefObject<HTMLElement | null>; ready: boolean }) {
  const beside = useMediaQuery(FITS_BESIDE);
  const [open, setOpen] = useState(false);
  const search = useRulesSearch(within);
  const reading = useReading(entries, ready);
  const matched = useMemo(() => new Set(search.hits.map((hit) => hit.id)), [search.hits]);
  const close = () => setOpen(false);
  const body = (
    <>
      <RulesSearch search={search} onPick={close} />
      {beside && ready && !search.asked && <CopyRules page={page} within={within} />}
      {(!search.listing || search.hits.length === 0) && <Index entries={entries} reading={reading} matched={matched} onPick={close} />}
    </>
  );

  if (beside) {
    return (
      <aside aria-label={t.contents} className="pointer-events-auto absolute inset-y-0 right-[calc(100%-0.5rem)] w-[min(22rem,calc((100vw-86rem)/2-1rem))] pt-8 pb-8">
        <div ref={fitBeside} className="sticky top-4 flex flex-col gap-2.5 rounded-2xl border-3 bg-card p-2.5">{body}</div>
      </aside>
    );
  }
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <div className="pointer-events-auto fixed bottom-4 left-4 z-20 flex items-center gap-2">
        <SheetTrigger className={cn(buttonClass, "border-3 border-cell-hi bg-card shadow-lg hover:border-primary hover:bg-cell")}>
          <List aria-hidden="true" className="size-4.5" />
          <Search aria-hidden="true" className="size-4.5" />
          <span className="sr-only sm:not-sr-only">{t.open}</span>
        </SheetTrigger>
        <SearchSteps
          search={search}
          onList={() => {
            search.setListing(true);
            setOpen(true);
          }}
          className="rounded-lg border-3 border-cell-hi bg-card shadow-lg"
        />
      </div>
      {ready && (
        <div className="pointer-events-auto fixed right-4 bottom-4 z-20">
          <CopyRules page={page} within={within} floating />
        </div>
      )}
      <SheetContent side="left" aria-describedby={undefined} onOpenAutoFocus={keepKeyboardDown} onEscapeKeyDown={(event) => search.query !== "" && event.target instanceof HTMLInputElement && event.preventDefault()} className="gap-2.5 border-r-3 bg-card p-3 text-base data-[side=left]:w-80 data-[side=left]:max-w-[88vw]">
        <SheetTitle className="text-2xl">{t.contents}</SheetTitle>
        {body}
      </SheetContent>
    </Sheet>
  );
}
