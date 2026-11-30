import { useDeferredValue, useState, type ReactNode } from "react";
import { Bookmark, Search } from "lucide-react";
import { MonSprite } from "@/components/pc/mon-sprite";
import { cn } from "@/lib/utils";
import { displayName, type Mon } from "../../../shared/mon";
import type { SavedSet } from "../../../shared/set";
import { TagChips } from "@/teams/components/tags";
import { useTags } from "@/teams/tags";
import { messages } from "../../../shared/i18n";

const t = messages({
  en: {
    title: "Saved sets",
    count: (n: number) => (n === 1 ? "1 set" : `${n} sets`),
    search: "Search",
    searchLabel: "Search sets and Pokémon",
    lv: (n: number | string) => `Lv. ${n}`,
    inTeam: "In the team",
    none: "None of your sets in this series fits a Pokémon of this source",
    nothing: "Nothing matches",
  },
  es: {
    title: "Sets guardados",
    count: (n: number) => (n === 1 ? "1 set" : `${n} sets`),
    search: "Buscar",
    searchLabel: "Buscar sets y Pokémon",
    lv: (n: number | string) => `Nv. ${n}`,
    inTeam: "En el equipo",
    none: "Ninguno de tus sets de esta serie encaja con un Pokémon de esta fuente",
    nothing: "No hay coincidencias",
  },
});

export interface SetEntry {
  mon: Mon;
  set: SavedSet;
  tags: readonly string[];
}

export function SetEntries({ entries, filters, selected, taken, onPick }: {
  entries: readonly SetEntry[];
  filters?: ReactNode;
  selected: { index: number; set: string } | null;
  taken: ReadonlySet<number>;
  onPick: (entry: SetEntry) => void;
}) {
  const tags = useTags();
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query).trim().toLowerCase();
  const shown = entries.filter(
    (entry) => !q || [entry.set.name, entry.set.notes, displayName(entry.mon), entry.mon.species.name].some((text) => text.toLowerCase().includes(q)),
  );
  return (
    <section aria-label={t.title} className="flex min-w-0 flex-1 flex-col gap-3 rounded-[18px] border-3 bg-card p-3.5 text-foreground lg:min-h-0">
      <div className="flex min-h-12 flex-none flex-wrap items-center gap-3">
        <span className="pl-1 font-heading text-[1.875rem] leading-none">{t.count(shown.length)}</span>
        <div className="flex-1" />
        <label className="flex h-12 flex-[1_1_100%] items-center gap-2 rounded-[10px] border-3 bg-ink px-3 focus-within:border-primary sm:max-w-55 sm:flex-[1_1_160px]">
          <Search className="size-4 flex-none text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">{t.searchLabel}</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} className="min-w-0 flex-1 bg-transparent outline-none" />
        </label>
        {filters}
      </div>
      <ul className="m-0 flex min-h-0 flex-1 list-none flex-col gap-1.5 overflow-y-auto overscroll-contain rounded-xl bg-box p-2 [scrollbar-color:var(--cell-hi)_transparent] [scrollbar-width:thin]">
        {shown.map((entry) => {
          const on = selected?.index === entry.mon.index && selected.set === entry.set.id;
          const inTeam = taken.has(entry.mon.index);
          return (
            <li key={`${entry.mon.index}:${entry.set.id}`} className="flex">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onPick(entry)}
                className={cn(
                  "flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl border-3 px-2 py-1.5 text-left text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  on ? "border-primary bg-cell" : "border-transparent bg-pc-cell hover:border-cell-hi",
                  inTeam && "opacity-45",
                )}
              >
                <span className="flex size-16 flex-none items-center justify-center">
                  <MonSprite mon={entry.mon} className="size-full object-contain" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex min-w-0 items-center gap-2">
                    <Bookmark className="size-4 flex-none text-primary" aria-hidden="true" />
                    <span className="truncate font-heading text-[1.5rem] leading-none">{entry.set.name}</span>
                  </span>
                  {entry.set.notes && <span className="line-clamp-2 text-sm whitespace-pre-line text-subtle">{entry.set.notes}</span>}
                  <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-heading text-base text-muted-foreground">
                    <span className="truncate">
                      {displayName(entry.mon)} · {t.lv(entry.mon.level ?? "?")}
                    </span>
                    {inTeam && <span className="text-warning">{t.inTeam}</span>}
                    <TagChips ids={entry.tags} custom={tags.custom} />
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        {shown.length === 0 && <li className="my-10 text-center font-heading text-[1.625rem] text-prose">{entries.length === 0 ? t.none : t.nothing}</li>}
      </ul>
    </section>
  );
}
