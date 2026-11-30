import { useEffect, useMemo, useRef, useState } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { ChevronLeft, Plus, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { StatsTable } from "@pkmn/dex";
import { memberName } from "@/analysis/compare";
import { buildMember, STATS, type Member } from "@/analysis/member";
import { parsePaste } from "@/analysis/paste";
import { spriteOf, spriteOfName } from "@/analysis/sprite";
import { Segmented } from "@/components/controls";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useMediaQuery } from "@/hooks/use-media-query";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { liveSlots } from "@/teams/dex";
import { showdownMember, showdownTeam } from "@/teams/showdown";
import { stockOf, type Slots, type Stocks } from "@/teams/team";
import { dexFor, type Gen } from "../../../shared/dex";
import { STAT_LABELS, type Mon } from "../../../shared/mon";
import { boxKey, slotKey as keyOf, type StatsSource } from "@/teams/components/stats-compare-button";
import { teamList, teamPage, type TeamPage, type TeamRow } from "../../../shared/team";
import { messages } from "../../../shared/i18n";

const MIN_STATS_COMPARED = 2;
const MAX_STATS_COMPARED = 6;

const t = messages({
  en: {
    failed: "Something went wrong",
    title: "Compare stats",
    close: "Close",
    back: "Back to the team",
    base: "Base",
    real: "Real",
    shown: "Stats shown",
    add: "Add a Pokémon",
    search: "Search your teams",
    none: "No Pokémon found",
    loading: "Loading…",
    remove: (name: string) => `Remove ${name}`,
    level: (n: number) => `Lv. ${n}`,
    pickTwo: "Add at least two Pokémon",
    total: "Total",
    bar: (name: string, stat: string, value: number) => `${name} · ${stat} ${value}`,
  },
  es: {
    failed: "Algo ha fallado",
    title: "Comparar estadísticas",
    close: "Cerrar",
    back: "Volver al equipo",
    base: "Base",
    real: "Reales",
    shown: "Estadísticas mostradas",
    add: "Añadir un Pokémon",
    search: "Busca en tus equipos",
    none: "No hay Pokémon",
    loading: "Cargando…",
    remove: (name: string) => `Quitar a ${name}`,
    level: (n: number) => `Nv. ${n}`,
    pickTwo: "Añade al menos dos Pokémon",
    total: "Total",
    bar: (name: string, stat: string, value: number) => `${name} · ${stat} ${value}`,
  },
});

type Mode = "base" | "real";

interface Picked {
  key: string;
  teamName: string;
  member: Member;
  colour: number;
}

interface Listed {
  key: string;
  species: string;
  name: string;
  member?: Member;
  slot?: number;
}

interface Source {
  id: string;
  name: string;
  team: boolean;
  members: Listed[];
}


function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

function slotMember(gen: Gen, slots: Slots, stocks: Stocks, slot: number): Member | null {
  const set = parsePaste(showdownTeam([slots[slot] ?? null], stocks), 1)[0];
  return set ? buildMember(gen, set) : null;
}

function pageMembers(gen: Gen, page: TeamPage): Map<number, Member> {
  const stocks: Stocks = new Map(page.sources.map((s) => [s.id, stockOf(s)]));
  const slots = liveSlots(page.slots, stocks);
  const out = new Map<number, Member>();
  slots.forEach((_, slot) => {
    const member = slotMember(gen, slots, stocks, slot);
    if (member) out.set(slot, member);
  });
  return out;
}

function monMember(gen: Gen, mon: Mon): Member | null {
  const moves = (mon.learnable?.current ?? []).slice(0, 4).map((move) => move.id);
  const text = showdownMember({ source: "", index: mon.index, species: mon.species.id, item: null, ability: null, nature: null, moves: [...moves, null, null, null, null].slice(0, 4) }, mon);
  const set = parsePaste(text, 1)[0];
  return set ? buildMember(gen, set) : null;
}

function localSource(gen: Gen, source: StatsSource): Source {
  if (source.kind === "team") {
    const members: Listed[] = [];
    source.slots.forEach((_, slot) => {
      const member = slotMember(gen, source.slots, source.stocks, slot);
      if (member) members.push({ key: keyOf(source.id, slot), species: member.species, name: memberName(member), member });
    });
    return { id: source.id, name: source.name, team: true, members };
  }
  return {
    id: source.id,
    name: source.name,
    team: false,
    members: source.mons.flatMap((mon) => {
      const member = mon.fainted ? null : monMember(gen, mon);
      return member ? [{ key: boxKey(source.id, mon.index), species: member.species, name: memberName(member), member }] : [];
    }),
  };
}

function freeColour(picked: readonly Picked[]): number {
  const used = new Set(picked.map((p) => p.colour));
  let at = 0;
  while (used.has(at)) at++;
  return at;
}

const colourOf = (at: number) => `var(--compare-${at + 1})`;

const statsOf = (m: Member, mode: Mode): StatsTable => (mode === "base" ? m.base : m.stats);

const totalOf = (stats: StatsTable) => STATS.reduce((sum, k) => sum + stats[k], 0);

function bestOf(values: readonly number[]): number | null {
  const top = Math.max(...values);
  return values.filter((v) => v === top).length === 1 ? values.indexOf(top) : null;
}

export function StatsCompareDialog({
  open,
  onClose,
  gen,
  sources,
  start,
}: {
  open: boolean;
  onClose: () => void;
  gen: Gen;
  sources: readonly StatsSource[];
  start: readonly string[] | "all";
}) {
  const wide = useMediaQuery("(min-width: 64rem)");
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="inset-0 top-0 left-0 flex h-svh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 bg-background p-0 ring-0 sm:max-w-none"
      >
        {open && <Comparison gen={gen} sources={sources} start={start} wide={wide} />}
      </DialogContent>
    </Dialog>
  );
}

const closeClass =
  "grid flex-none cursor-pointer place-items-center rounded-[10px] border-3 border-cell-hi bg-cell text-subtle outline-none hover:border-primary hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50";

function Comparison({ gen, sources, start, wide }: { gen: Gen; sources: readonly StatsSource[]; start: readonly string[] | "all"; wide: boolean }) {
  const local = useMemo(() => sources.map((source) => localSource(gen, source)), [gen, sources]);
  const [picked, setPicked] = useState<Picked[]>(() => {
    const all = local.flatMap((source) => source.members.map((m) => ({ key: m.key, teamName: source.name, member: m.member })));
    const chosen = start === "all" ? all : start.flatMap((key) => all.filter((entry) => entry.key === key));
    return chosen.flatMap((entry) => (entry.member ? [{ key: entry.key, teamName: entry.teamName, member: entry.member }] : [])).slice(0, MAX_STATS_COMPARED).map((entry, colour) => ({ ...entry, colour }));
  });
  const [mode, setMode] = useState<Mode>("real");
  const [error, setError] = useState<string | null>(null);

  function add(next: Omit<Picked, "colour">) {
    setPicked((now) => (now.length >= MAX_STATS_COMPARED || now.some((p) => p.key === next.key) ? now : [...now, { ...next, colour: freeColour(now) }]));
  }

  return (
    <>
      {wide ? (
        <div className="flex min-h-19 flex-none items-center gap-4 border-b-4 border-red bg-ink pr-8 pl-10">
          <DialogTitle className="m-0 flex-1 truncate font-heading text-[2.5rem] leading-none font-normal">{t.title}</DialogTitle>
          <DialogPrimitive.Close aria-label={t.close} className={cn(closeClass, "size-12")}>
            <X className="size-5" aria-hidden="true" />
          </DialogPrimitive.Close>
        </div>
      ) : (
        <div className="flex h-15 flex-none items-center gap-2.5 border-b-4 border-red bg-ink px-3">
          <DialogPrimitive.Close aria-label={t.back} className={cn(closeClass, "size-11")}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </DialogPrimitive.Close>
          <DialogTitle className="m-0 flex-1 truncate font-heading text-[1.875rem] leading-none font-normal">{t.title}</DialogTitle>
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-4 lg:px-10 lg:py-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <Segmented
            label={t.shown}
            size="lg"
            value={mode}
            onChange={setMode}
            options={[
              { value: "real", label: t.real },
              { value: "base", label: t.base },
            ]}
          />
          <div className="flex-1" />
          {picked.length < MAX_STATS_COMPARED && <AddPicker gen={gen} local={local} taken={picked.map((p) => p.key)} onAdd={add} onError={setError} />}
        </div>
        {error && (
          <p role="alert" className="m-0 text-destructive">
            {error}
          </p>
        )}
        <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 lg:grid-cols-3 xl:grid-cols-6">
          {picked.map((p) => (
            <li key={p.key} className="flex min-w-0 items-center gap-2 rounded-xl border-3 bg-card py-1.5 pr-1.5 pl-2" style={{ borderColor: colourOf(p.colour) }}>
              <img src={spriteOf(p.member)} alt="" className="size-9 flex-none sm:size-12 object-contain [image-rendering:pixelated]" />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-heading text-2xl leading-none">{memberName(p.member)}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {t.level(p.member.set.level)} · {p.teamName}
                </span>
              </div>
              <button
                type="button"
                aria-label={t.remove(memberName(p.member))}
                title={t.remove(memberName(p.member))}
                onClick={() => setPicked((now) => now.filter((x) => x.key !== p.key))}
                className="grid size-8 flex-none cursor-pointer place-items-center rounded-md border-none bg-transparent text-subtle outline-none hover:bg-cell hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        {picked.length < MIN_STATS_COMPARED ? (
          <p className="m-0 rounded-2xl border-3 border-dashed border-cell-hi bg-box px-5 py-10 text-center font-heading text-3xl text-subtle">{t.pickTwo}</p>
        ) : (
          <StatBars picked={picked} mode={mode} />
        )}
      </div>
    </>
  );
}

function StatBars({ picked, mode }: { picked: readonly Picked[]; mode: Mode }) {
  const tables = picked.map((p) => statsOf(p.member, mode));
  const top = Math.max(...tables.flatMap((s) => STATS.map((k) => s[k])), 1);
  const totals = tables.map(totalOf);
  const groups = [
    ...STATS.map((k) => ({ key: k, label: STAT_LABELS[k], values: tables.map((s) => s[k]), max: top })),
    { key: "total", label: t.total, values: totals, max: Math.max(...totals, 1) },
  ];
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
      {groups.map((g) => {
        const best = bestOf(g.values);
        return (
          <section key={g.key} aria-label={g.label} className="flex flex-col gap-1.5 rounded-[18px] border-3 bg-card px-4 pt-2.5 pb-3.5">
            <h3 className="m-0 font-heading text-2xl font-normal">{g.label}</h3>
            {picked.map((p, at) => (
              <div key={p.key} title={t.bar(memberName(p.member), g.label, g.values[at])} className="flex items-center gap-2">
                <img src={spriteOf(p.member)} alt={memberName(p.member)} className="size-7 flex-none object-contain [image-rendering:pixelated]" />
                <div className="relative h-3.5 min-w-0 flex-1 rounded-full bg-secondary">
                  <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(100 * g.values[at]) / g.max}%`, background: colourOf(p.colour) }} />
                </div>
                <span className={cn("w-10 flex-none text-right text-sm tabular-nums", best === at ? "font-extrabold text-yellow" : "font-semibold text-foreground")}>{g.values[at]}</span>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function AddPicker({
  gen,
  local,
  taken,
  onAdd,
  onError,
}: {
  gen: Gen;
  local: readonly Source[];
  taken: readonly string[];
  onAdd: (picked: Omit<Picked, "colour">) => void;
  onError: (error: string | null) => void;
}) {
  const { data } = authClient.useSession();
  const me = data?.user.id;
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<TeamRow[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const pages = useRef(new Map<string, Promise<Map<number, Member>>>());

  useEffect(() => {
    if (!open || rows !== null) return;
    let live = true;
    api("/teams", teamList).then(
      (next) => live && setRows(next),
      (caught: unknown) => live && onError(message(caught)),
    );
    return () => {
      live = false;
    };
  }, [open, rows, onError]);

  const sources = useMemo<Source[]>(() => {
    const species = dexFor(gen).species;
    const shown = new Set(local.filter((source) => source.team).map((source) => source.id));
    const mine = (rows ?? [])
      .filter((row) => row.owner.id === me && !shown.has(row.id))
      .map((row) => ({
        id: row.id,
        name: row.name,
        team: true,
        members: row.members.flatMap((id, slot) => {
          if (!id) return [];
          const entry = species.get(id);
          return entry.exists ? [{ key: keyOf(row.id, slot), slot, species: entry.name, name: entry.name }] : [];
        }),
      }))
      .filter((source) => source.members.length > 0);
    return [...local, ...mine];
  }, [gen, local, rows, me]);

  function membersOf(id: string): Promise<Map<number, Member>> {
    let found = pages.current.get(id);
    if (!found) {
      found = api(`/teams/${encodeURIComponent(id)}`, teamPage).then((page) => pageMembers(gen, page));
      found.catch(() => pages.current.delete(id));
      pages.current.set(id, found);
    }
    return found;
  }

  function pick(source: Source, listed: Listed) {
    const { key, slot } = listed;
    onError(null);
    if (listed.member || slot === undefined) {
      if (listed.member) onAdd({ key, teamName: source.name, member: listed.member });
      setOpen(false);
      return;
    }
    setBusy(key);
    membersOf(source.id).then(
      (members) => {
        setBusy(null);
        const member = members.get(slot);
        if (member) onAdd({ key, teamName: source.name, member });
        setOpen(false);
      },
      (caught: unknown) => {
        setBusy(null);
        onError(message(caught));
      },
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={buttonVariants({ className: "min-h-12" })}>
        <Plus className="size-4" aria-hidden="true" />
        {t.add}
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} aria-label={t.add} className="w-[min(22rem,calc(100vw-1.5rem))] p-2">
        <Command>
          <CommandInput placeholder={t.search} />
          <CommandList className="mt-2 max-h-[min(24rem,60svh)]">
            <CommandEmpty>{rows === null ? t.loading : t.none}</CommandEmpty>
            {sources.map((source) => (
              <CommandPrimitive.Group
                key={source.id}
                heading={source.name}
                className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:font-heading [&_[cmdk-group-heading]]:text-lg [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                {source.members.map((m) => {
                  const key = m.key;
                  return (
                    <CommandItem key={key} value={key} keywords={[m.name, m.species, source.name]} disabled={taken.includes(key) || busy !== null} onSelect={() => pick(source, m)}>
                      <img src={m.member ? spriteOf(m.member) : spriteOfName(m.species)} alt="" className="size-8 flex-none object-contain [image-rendering:pixelated]" />
                      <span className="min-w-0 flex-1 truncate">{m.name}</span>
                      {busy === key && <span className="text-xs text-muted-foreground">{t.loading}</span>}
                    </CommandItem>
                  );
                })}
              </CommandPrimitive.Group>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
