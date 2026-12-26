import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Check, Plus } from "lucide-react";
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { toolPage } from "@/components/page";
import type { TeamsSearch } from "@/router";
import { PixelIcon, type PixelIconName } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { api, ApiError } from "@/lib/api";
import { teamPage } from "@/lib/lazy-pages";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { SelectField } from "@/components/select-field";
import { TwoBlocks } from "@/components/page-frames";
import { spriteOfName } from "@/analysis/sprite";
import { SnapshotMenu } from "@/teams/components/snapshot-menu";
import { profilePage } from "../../shared/profile";
import {
  MAX_COMPARED,
  MIN_COMPARED,
  TEAM_KINDS,
  TEAM_STATES,
  hasToggle,
  teamKind,
  teamList,
  teamMade,
  teamWaits,
  type TeamKind,
  type TeamLeague,
  type TeamRow,
  type TeamState,
  type TeamWait,
} from "../../shared/team";
import { locale, messages } from "../../shared/i18n";

const t = messages({
  en: {
    failed: "Something went wrong",
    filled: (n: number, size: number) => `${n} of ${size}`,
    changedOn: (when: string) => `Changed ${when}`,
    loggedOn: (when: string) => `Logged ${when}`,
    lockedOn: (when: string) => `Locked ${when}`,
    today: "today",
    yesterday: "yesterday",
    daysAgo: (days: number) => `${days} days ago`,
    inMonth: (month: string) => `in ${month}`,
    any: "Any Pokémon",
    noSource: "No source",
    series: (n: number | string) => `Series ${n}`,
    theirs: (player: string, milestone: string) => `${player}'s ${milestone}`,
    livePc: "live PC",
    snapshots: (n: number) => `${n} snapshots`,
    title: "Teams",
    picked: (n: number) => `${n} picked`,
    cancel: "Cancel",
    compareTeams: "Compare teams",
    compare: "Compare",
    newTeam: "New team",
    startFrom: "Start from",
    orStart: (reason: string) => `${reason}. Or start from:`,
    yours: "Yours",
    others: "Other trainers",
    every: "Every team",
    empty: "No teams yet",
    noMatch: "No teams match these filters",
    filters: "Filters",
    filterTeams: "Filter teams",
    seriesFilter: "Series",
    kindFilter: "Kind",
    stateFilter: "State",
    ownerFilter: "Owner",
    allSeries: "All",
    allKinds: "All",
    allStates: "All",
    everyone: "Everyone",
    you: (name: string) => `${name} (you)`,
    kinds: { free: "Free", round: "League", tournament: "Tournament", try: "Pokémon League try" } satisfies Record<TeamKind, string>,
    states: { todo: "To build", locked: "Locked", edit: "Editable" } satisfies Record<TeamState, string>,
    leagueTry: (n: number) => `Pokémon League try ${n}`,
    roundMatch: (round: number, opponent: string | null) => (opponent ? `League round ${round} v ${opponent}` : `League round ${round}`),
    waiting: (milestone: string) => `Reach ${milestone} and upload its snapshot to get your team`,
    reach: (milestone: string) => `Reach ${milestone} in the game to get your team`,
    toSeries: "Upload it on the series page",
    private: "Private",
    privateTitle: "Only you and admins see it",
    shown: (n: number) => (n === 1 ? "1 team" : `${n} teams`),
    clearFilters: "Clear filters",
    clear: "Clear",
  },
  es: {
    failed: "Algo ha fallado",
    filled: (n: number, size: number) => `${n} de ${size}`,
    changedOn: (when: string) => `Cambiado ${when}`,
    loggedOn: (when: string) => `Anotado ${when}`,
    lockedOn: (when: string) => `Bloqueado ${when}`,
    today: "hoy",
    yesterday: "ayer",
    daysAgo: (days: number) => `hace ${days} días`,
    inMonth: (month: string) => `en ${month}`,
    any: "Cualquier Pokémon",
    noSource: "Sin fuente",
    series: (n: number | string) => `Serie ${n}`,
    theirs: (player: string, milestone: string) => `${milestone} de ${player}`,
    livePc: "PC en directo",
    snapshots: (n: number) => `${n} capturas`,
    title: "Equipos",
    picked: (n: number) => (n === 1 ? "1 elegido" : `${n} elegidos`),
    cancel: "Cancelar",
    compareTeams: "Comparar equipos",
    compare: "Comparar",
    newTeam: "Equipo nuevo",
    startFrom: "Empezar desde",
    orStart: (reason: string) => `${reason}. O empieza desde:`,
    yours: "Tuyos",
    others: "Otros entrenadores",
    every: "Todos los equipos",
    empty: "Aún no hay equipos",
    noMatch: "Ningún equipo coincide con estos filtros",
    filters: "Filtros",
    filterTeams: "Filtrar equipos",
    seriesFilter: "Serie",
    kindFilter: "Tipo",
    stateFilter: "Estado",
    ownerFilter: "Dueño",
    allSeries: "Todas",
    allKinds: "Todos",
    allStates: "Todos",
    everyone: "Todos",
    you: (name: string) => `${name} (tú)`,
    kinds: { free: "Libre", round: "Liga", tournament: "Torneo", try: "Intento de la Liga Pokémon" } satisfies Record<TeamKind, string>,
    states: { todo: "Por montar", locked: "Bloqueado", edit: "Editable" } satisfies Record<TeamState, string>,
    leagueTry: (n: number) => `Intento de la Liga Pokémon ${n}`,
    roundMatch: (round: number, opponent: string | null) => (opponent ? `Ronda de liga ${round} contra ${opponent}` : `Ronda de liga ${round}`),
    waiting: (milestone: string) => `Llega a ${milestone} y sube su captura para tener tu equipo`,
    reach: (milestone: string) => `Llega a ${milestone} en el juego para tener tu equipo`,
    toSeries: "Súbela en la página de la serie",
    private: "Privado",
    privateTitle: "Solo tú y los administradores lo veis",
    shown: (n: number) => (n === 1 ? "1 equipo" : `${n} equipos`),
    clearFilters: "Quitar filtros",
    clear: "Quitar",
  },
});

const CompareDialog = lazy(() => import("@/teams/components/compare-view").then((m) => ({ default: m.CompareDialog })));

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

const DAY = 86_400_000;

function ago(iso: string, now = Date.now()): string {
  const at = new Date(iso);
  const days = Math.floor((new Date(now).setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / DAY);
  if (days <= 0) return t.today;
  if (days === 1) return t.yesterday;
  if (days < 7) return t.daysAgo(days);
  return t.inMonth(at.toLocaleString(locale, { month: "long" }));
}

function when(team: Pick<TeamRow, "league" | "lockedAt" | "updatedAt">): string {
  if (team.league?.kind === "try") return t.loggedOn(ago(team.league.at));
  if (team.lockedAt) return t.lockedOn(ago(team.lockedAt));
  return t.changedOn(ago(team.updatedAt));
}

export function sourceLine(team: Pick<TeamRow, "owner" | "series" | "sources" | "anyPokemon">, whole = false): string {
  const from =
    team.sources.length > 2 && !whole
      ? [t.snapshots(team.sources.length)]
      : team.sources.map((s) => (s.player.id === team.owner.id ? (s.milestone ?? t.livePc) : t.theirs(s.player.name, s.milestone ?? t.livePc)));
  if (team.anyPokemon) from.push(t.any);
  if (team.series.length === 0) return from.join(" + ") || t.noSource;
  const series = t.series(team.series.join(", "));
  return from.length ? `${series} · ${from.join(" + ")}` : series;
}

type Search = TeamsSearch;

const EVERYONE = "all";

function kept(team: TeamRow, search: Search, owner: string | undefined): boolean {
  return (
    (search.series === undefined || team.series.includes(search.series)) &&
    (search.kind === undefined || teamKind(team) === search.kind) &&
    (search.state === undefined || team.state === search.state) &&
    (owner === undefined || team.owner.id === owner)
  );
}

function waitShown(wait: TeamWait, search: Search): boolean {
  return (search.series === undefined || search.series === wait.series) && (search.kind === undefined || search.kind === "round") && (search.state === undefined || search.state === "todo");
}

export function TeamsPage() {
  const { data } = authClient.useSession();
  const me = data?.user;
  const navigate = useNavigate();
  const search = useSearch({ from: "/teams" });
  const playing = me !== undefined && !me.admin;
  const filter = search.player === EVERYONE ? undefined : (search.player ?? (playing ? me.id : undefined));
  const [list, setList] = useState<TeamRow[] | null>(null);
  const [named, setNamed] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [making, setMaking] = useState(false);
  const [starting, setStarting] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [comparing, setComparing] = useState<string[] | null>(null);
  const [compareOpened, setCompareOpened] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [waits, setWaits] = useState<TeamWait[]>([]);
  const listed = list !== null && list.length > 0;

  useEffect(() => {
    if (!playing) return;
    let live = true;
    api("/teams/waiting", teamWaits).then(
      (next) => live && setWaits(next),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [playing]);

  useEffect(() => {
    if (listed) teamPage.load();
  }, [listed]);

  useEffect(() => {
    let live = true;
    api("/teams", teamList).then(
      (next) => live && setList(next),
      (caught: unknown) => live && setError(message(caught)),
    );
    return () => {
      live = false;
    };
  }, []);

  const unlisted = filter !== undefined && list !== null && filter !== me?.id && !list.some((team) => team.owner.id === filter) ? filter : null;

  useEffect(() => {
    if (!unlisted) return;
    let live = true;
    api(`/profiles/${encodeURIComponent(unlisted)}`, profilePage).then(
      (page) => live && setNamed(page.player),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [unlisted]);

  async function newTeam(sources?: string[], anyPokemon?: boolean) {
    setMaking(true);
    setError(null);
    setStarting(null);
    try {
      const made = await api("/teams", teamMade, { body: sources ? { sources, anyPokemon } : {} });
      await navigate({ to: "/teams/$id", params: { id: made.id } });
    } catch (caught) {
      if (!sources && caught instanceof ApiError && caught.status === 400) setStarting(caught.message);
      else setError(message(caught));
      setMaking(false);
    }
  }

  const player = me && !me.admin ? me : null;
  const shown = (list ?? []).filter((team) => kept(team, search, filter));
  const yours = player ? shown.filter((team) => team.owner.id === player.id) : [];
  const others = shown.filter((team) => team.owner.id !== player?.id);
  const filtered = Object.values(search).some((value) => value !== undefined);
  const active = Object.values(search).filter((value) => value !== undefined).length;
  const owners = new Map((list ?? []).map((team) => [team.owner.id, team.owner.name]));
  if (named && named.id === unlisted) owners.set(named.id, named.name);
  if (player) owners.delete(player.id);
  const ownerOptions = [
    { value: EVERYONE, label: t.everyone },
    ...(player ? [{ value: player.id, label: t.you(player.name) }] : []),
    ...[...owners].sort(([, a], [, b]) => a.localeCompare(b)).map(([value, label]) => ({ value, label })),
  ];
  const seriesNumbers = [...new Set([...(list ?? []).flatMap((team) => team.series), ...(search.series === undefined ? [] : [search.series])])].sort((a, b) => a - b);

  function refine(next: Search) {
    void navigate({ to: "/teams", search: (now) => ({ ...now, ...next }), replace: true });
  }
  const pick: Picking | null = picking
    ? {
        picked,
        full: picked.length >= MAX_COMPARED,
        onToggle: (id) => setPicked((now) => (now.includes(id) ? now.filter((x) => x !== id) : now.length < MAX_COMPARED ? [...now, id] : now)),
      }
    : null;

  function stopPicking() {
    setPicking(false);
    setPicked([]);
  }

  return (
    <main className={cn(toolPage, "gap-5 pt-5.5 pb-8 sm:gap-6 sm:pt-6")}>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <h1 className="m-0 font-heading text-5xl leading-[0.85] font-normal sm:text-6xl">{t.title}</h1>
        <div className="flex-1" />
        {picking ? (
          <div className="flex items-center gap-3 max-sm:order-last max-sm:w-full">
            <span role="status" className="font-heading text-2xl text-primary max-sm:flex-1">
              {t.picked(picked.length)}
            </span>
            <button type="button" onClick={stopPicking} className={buttonVariants({ className: "min-h-12 px-4.5 text-2xl sm:min-h-13" })}>
              {t.cancel}
            </button>
            <button
              type="button"
              disabled={picked.length < MIN_COMPARED}
              onClick={() => setComparing(picked)}
              className={buttonVariants({ variant: "go", className: "min-h-12 px-4 text-2xl sm:min-h-13 sm:px-5 sm:text-[1.625rem]" })}
            >
              {t.compareTeams}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setPicked([]);
              setPicking(true);
              setCompareOpened(true);
            }}
            className={buttonVariants({ className: "min-h-12 px-4.5 text-2xl max-sm:order-last max-sm:w-full sm:min-h-13" })}
          >
            {t.compare}
          </button>
        )}
        {player && !picking && (
          <span className="relative flex">
            <button type="button" disabled={making} onClick={() => void newTeam()} className={buttonVariants({ variant: "go", className: "min-h-13 text-[1.625rem]" })}>
              <Plus className="size-5" aria-hidden="true" />
              {t.newTeam}
            </button>
            {starting !== null && (
              <SnapshotMenu
                label={t.startFrom}
                note={<p role="alert" className="m-0 px-2.5 pt-1 pb-1.5 text-sm text-muted-foreground">{t.orStart(starting)}</p>}
                className="top-full right-0 mt-2"
                onClose={() => setStarting(null)}
                onPick={(row) => void newTeam([row.id])}
                onAny={() => void newTeam([], true)}
              />
            )}
          </span>
        )}
      </div>
      {error && (
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      )}
      {list && (
        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="team-filters"
            onClick={() => setFiltersOpen((open) => !open)}
            className={buttonVariants({ className: cn("min-h-12 gap-2 px-3.5 text-2xl sm:hidden", filtersOpen && "bg-border hover:bg-border") })}
          >
            <PixelIcon name="filter" className="size-3.5" />
            {t.filters}
            {active > 0 && <span className="min-w-6 rounded-full bg-primary px-1.5 text-center text-lg leading-6 text-primary-foreground">{active}</span>}
          </button>
          <div
            id="team-filters"
            role="group"
            aria-label={t.filterTeams}
            className={cn(
              "flex-col gap-3 rounded-[14px] border-3 bg-ink p-3 max-sm:order-last max-sm:w-full sm:flex sm:min-w-0 sm:flex-1 sm:flex-row sm:flex-wrap sm:items-center sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0",
              filtersOpen ? "flex" : "hidden",
            )}
          >
            <FilterGroup
              id="team-filter-series"
              label={t.seriesFilter}
              options={[{ value: "", label: t.allSeries }, ...seriesNumbers.map((n) => ({ value: String(n), label: String(n) }))]}
              value={search.series === undefined ? "" : String(search.series)}
              onPick={(value) => refine({ series: value ? Number(value) : undefined })}
            />
            <FilterGroup
              id="team-filter-kind"
              label={t.kindFilter}
              options={[{ value: "", label: t.allKinds }, ...TEAM_KINDS.map((kind) => ({ value: kind, label: t.kinds[kind] }))]}
              value={search.kind ?? ""}
              onPick={(value) => refine({ kind: value === "" ? undefined : (value as TeamKind) })}
            />
            <FilterGroup
              id="team-filter-state"
              label={t.stateFilter}
              options={[{ value: "", label: t.allStates }, ...TEAM_STATES.map((state) => ({ value: state, label: t.states[state] }))]}
              value={search.state ?? ""}
              onPick={(value) => refine({ state: value === "" ? undefined : (value as TeamState) })}
            />
            <div className="flex flex-col gap-1.5 sm:min-h-13.5 sm:flex-row sm:items-center sm:gap-2.5 sm:rounded-xl sm:border-3 sm:bg-ink sm:pr-1.5 sm:pl-3.5">
              <span aria-hidden="true" className="font-heading text-xl text-muted-foreground">{t.ownerFilter}</span>
              <SelectField
                label={t.ownerFilter}
                value={filter ?? EVERYONE}
                onChange={(picked) => refine({ player: picked === (player?.id ?? EVERYONE) ? undefined : picked })}
                options={ownerOptions}
                className={cn(
                  "h-12! justify-between rounded-lg border-2 bg-card px-2.5 font-heading text-[1.375rem] font-normal text-white sm:h-10! sm:border-0",
                  search.player !== undefined ? "sm:bg-border" : "sm:bg-transparent sm:hover:bg-cell",
                )}
              />
            </div>
          </div>
          <span role="status" className="font-heading text-[1.375rem] text-muted-foreground max-sm:flex-1 sm:flex-none">
            {t.shown(shown.length)}
          </span>
          {filtered && (
            <button
              type="button"
              onClick={() => void navigate({ to: "/teams", search: {}, replace: true })}
              className={buttonVariants({ className: "min-h-12 px-3 text-[1.375rem] sm:min-h-11 sm:flex-none sm:px-3.5" })}
            >
              <span className="sm:hidden">{t.clear}</span>
              <span className="max-sm:hidden">{t.clearFilters}</span>
            </button>
          )}
        </div>
      )}
      {!list && !error && <TwoBlocks className="h-32 rounded-2xl" />}
      {list && (
        <div className="flex flex-col gap-3.5">
          {player && (!filter || filter === player.id) && (
            <Group
              id="teams-yours"
              title={t.yours}
              rows={yours}
              pick={pick}
              empty={filtered ? t.noMatch : t.empty}
              lead={waits.filter((wait) => waitShown(wait, search)).map((wait) => <Waiting key={wait.match} wait={wait} />)}
              mine
            />
          )}
          {(!filter || filter !== player?.id) && (
            <Group id="teams-others" title={player ? t.others : t.every} rows={others} pick={pick} empty={filtered ? t.noMatch : t.empty} showOwner />
          )}
        </div>
      )}
      {compareOpened && (
        <Suspense fallback={null}>
          <CompareDialog
            ids={comparing}
            onClose={() => {
              setComparing(null);
              stopPicking();
            }}
          />
        </Suspense>
      )}
    </main>
  );
}

function FilterGroup({
  id,
  label,
  options,
  value,
  onPick,
}: {
  id: string;
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onPick: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-1 sm:rounded-xl sm:border-3 sm:bg-ink sm:py-1 sm:pr-1 sm:pl-3.5">
      <span id={id} className="font-heading text-xl text-muted-foreground sm:mr-1.5">
        {label}
      </span>
      <div role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-1.5 sm:flex-nowrap sm:gap-0.5">
        {options.map((option) => {
          const on = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onPick(option.value)}
              className={cn(
                "min-h-11 cursor-pointer rounded-lg border-2 px-3.5 pb-0.5 font-heading text-[1.375rem] whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-10 sm:border-0 sm:px-3",
                on ? "border-primary bg-border text-white" : "bg-card text-subtle hover:bg-cell hover:text-white sm:bg-transparent sm:text-muted-foreground",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface Picking {
  picked: readonly string[];
  full: boolean;
  onToggle: (id: string) => void;
}

function Group({
  id,
  title,
  rows,
  pick,
  empty,
  showOwner = false,
  mine = false,
  lead = [],
}: {
  id: string;
  title: string;
  rows: TeamRow[];
  pick: Picking | null;
  empty: string;
  showOwner?: boolean;
  mine?: boolean;
  lead?: ReactNode[];
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="m-0 px-1 font-heading text-[1.75rem] leading-none font-normal text-subtle">
        {title}
      </h2>
      {lead}
      {rows.length === 0 && lead.length > 0 ? null : rows.length === 0 ? (
        <p className="m-0 flex min-h-23 items-center rounded-[14px] border-3 border-dashed px-6 font-heading text-[1.75rem] text-muted-foreground">{empty}</p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-[repeat(auto-fill,minmax(25rem,1fr))]">
          {newestFirst(rows).map((team) => (
            <li key={team.id} className="flex">
              <TeamLink team={team} showOwner={showOwner} mine={mine} pick={pick} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function newestFirst(rows: readonly TeamRow[]): TeamRow[] {
  const latest = (row: TeamRow) => (row.series.length ? Math.max(...row.series) : -1);
  return [...rows].sort((a, b) => latest(b) - latest(a));
}

const rowClass =
  "relative flex w-full flex-col gap-2.5 rounded-[14px] border-3 bg-card p-3 text-left text-foreground no-underline outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

function TeamLink({ team, showOwner, mine, pick }: { team: TeamRow; showOwner: boolean; mine: boolean; pick: Picking | null }) {
  const filled = team.members.filter((m) => m !== null).length;
  if (!pick) {
    return (
      <Link to="/teams/$id" params={{ id: team.id }} className={cn(rowClass, "hover:border-primary")}>
        <RowBody team={team} showOwner={showOwner} mine={mine} filled={filled} />
      </Link>
    );
  }
  const on = pick.picked.includes(team.id);
  const off = !on && (pick.full || filled === 0);
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={off}
      onClick={() => pick.onToggle(team.id)}
      className={cn(rowClass, "font-[inherit]", on ? "border-primary bg-accent" : "cursor-pointer hover:border-primary", off && "cursor-default opacity-45 hover:border-border")}
    >
      <span
        aria-hidden="true"
        className={cn("absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-lg border-3 text-ink", on ? "border-primary bg-primary" : "border-cell-hi bg-ink")}
      >
        {on && <Check className="size-4.5" strokeWidth={3.5} />}
      </span>
      <RowBody team={team} showOwner={showOwner} mine={mine} filled={filled} picking />
    </button>
  );
}

function RowBody({ team, showOwner, mine, filled, picking = false }: { team: TeamRow; showOwner: boolean; mine: boolean; filled: number; picking?: boolean }) {
  const size = team.members.length;
  const shown = mine && team.private && hasToggle(teamKind(team), team.lockedAt !== null);
  const owner = showOwner ? `${team.owner.name} · ` : "";
  return (
    <>
      <span className={cn("flex min-w-0 items-start gap-3", picking && "pr-10")}>
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="truncate font-heading text-[2rem] leading-[0.9]">{team.name}</span>
          <span className="flex min-h-6 min-w-0 items-center gap-1.5 max-sm:flex-wrap sm:h-6 sm:overflow-hidden">
            {team.league && <KindChip league={team.league} />}
            {team.state === "todo" && <Chip className="bg-round text-white">{t.states.todo}</Chip>}
            {team.state === "locked" && (
              <Chip className="border-2 border-cell-hi bg-ink text-subtle">
                <PixelIcon name="lock" className="size-3" />
                {t.states.locked}
              </Chip>
            )}
            {shown && (
              <Chip className="border-2 border-dashed border-cell-hi text-muted-foreground" title={t.privateTitle}>
                <PixelIcon name="hidden" className="size-3" />
                {t.private}
              </Chip>
            )}
          </span>
        </span>
        <span className="flex-none pt-1 text-[0.8125rem] whitespace-nowrap text-muted-foreground">{when(team)}</span>
      </span>
      <span className="flex min-h-20 w-full min-w-0 items-center justify-between rounded-[10px] bg-box px-1.5">
        {team.members.map((species, at) => {
          const sprite = species ? spriteOfName(species) : null;
          return (
            <span key={at} className="flex h-18 max-w-20 min-w-0 flex-1 items-center justify-center">
              {sprite ? (
                <img src={sprite} alt="" className="block size-full object-contain [image-rendering:pixelated]" />
              ) : (
                <span aria-hidden="true" className="size-5 rounded-full border-2 border-dashed border-cell-hi" />
              )}
            </span>
          );
        })}
      </span>
      <span className="flex min-w-0 items-center gap-2">
        <PlayerBadge name={team.owner.name} colour={playerColour(team.owner.name)} size="xs" />
        <span title={owner + sourceLine(team, true)} className="min-w-0 flex-1 truncate text-sm font-bold text-muted-foreground">
          {owner}
          {sourceLine(team)}
        </span>
        {filled < size && <span className="flex-none font-heading text-lg leading-none text-warning">{t.filled(filled, size)}</span>}
      </span>
    </>
  );
}

function Waiting({ wait }: { wait: TeamWait }) {
  return (
    <p className="m-0 flex min-h-16 flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[14px] border-3 border-dashed bg-box px-4 py-3 font-heading text-xl text-subtle sm:px-6">
      <KindChip league={{ kind: "round", series: wait.series, match: wait.match, round: wait.round, milestone: wait.milestone, opponent: wait.opponent }} />
      <span>{wait.synced ? t.reach(wait.milestone) : t.waiting(wait.milestone)}</span>
      {!wait.synced && (
        <Link
          to="/series/$number"
          params={{ number: String(wait.series) }}
          className="text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {t.toSeries}
        </Link>
      )}
    </p>
  );
}

function Chip({ className, title, children }: { className: string; title?: string; children: ReactNode }) {
  return (
    <span title={title} className={cn("flex h-5 flex-none items-center gap-1.25 rounded-[5px] px-2 font-heading text-base leading-none sm:h-5.5 sm:text-[1.0625rem]", className)}>
      {children}
    </span>
  );
}

const KIND_CHIP: { [K in TeamLeague["kind"]]: { className: string; icon: PixelIconName } } = {
  try: { className: "border-2 border-try-rim bg-try-fill text-try", icon: "league" },
  round: { className: "border-2 border-round-team-rim bg-round-team-fill text-round-team", icon: "flag" },
  tournament: { className: "border-2 border-tournament-rim bg-tournament-fill text-tournament", icon: "trophy" },
};

function kindLabel(league: TeamLeague): string {
  if (league.kind === "try") return t.leagueTry(league.number);
  if (league.kind === "round") return t.roundMatch(league.round, league.opponent);
  return t.kinds.tournament;
}

function KindChip({ league }: { league: TeamLeague }) {
  const chip = KIND_CHIP[league.kind];
  const label = kindLabel(league);
  return (
    <Chip className={cn("min-w-0 flex-initial", chip.className)} title={label}>
      <PixelIcon name={chip.icon} className="size-2.5 flex-none sm:size-2.75" />
      <span className="min-w-0 truncate">{label}</span>
    </Chip>
  );
}
