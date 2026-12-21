import { useCallback, useEffect, useRef, useState } from "react";
import { api, apiFetch, apiUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import { cursorOf, FEED_STREAM, feedReply, type FeedPost, type FeedReply, type Reaction } from "../../shared/feed";
import { locale, messages } from "../../shared/i18n";
import { ANY_TIME, DateFilter, type DatePick, rangeOf } from "./date-filter";
import { LayoutGrid } from "lucide-react";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { LiveItem, Notes } from "./live";

const t = messages({
  en: {
    title: "Feed",
    everyone: "Everyone",
    eventsTitle: (n: number) => (n === 1 ? "1 event" : `${n} events`),
    badgesWord: "badges",
    caughtWord: "caught",
    fallenWord: "fallen",
    live: "Live",
    seriesLabel: "Series",
    allSeries: "All series",
    paper: "The Enbraile Times",
    standings: "Standings",
    trainer: "Trainer",
    badgesShort: "Badges",
    caughtShort: "Caught",
    obituaries: "Obituaries",
    sightings: "Shiny sightings",
    lv: (n: number) => `Lv ${n}`,
    trainers: "Trainers",
    when: "When",
    race: "The race",
    deathsShort: "deaths",
    week: "This week",
    caughtTitle: "Caught",
    gymsTitle: "Gyms",
    deathsTitle: "Deaths",
    graveyard: "Graveyard",
    shiniesTitle: "Shinies",
    deaths: (n: number) => (n === 1 ? "1 death" : `${n} deaths`),
    caught: (n: number) => `${n} caught`,
    shinies: (n: number) => (n === 1 ? "1 shiny" : `${n} shinies`),
    badges: (n: number, of: number) => `${n} of ${of} badges`,
    todayBadges: (n: number) => (n === 1 ? "+1 badge" : `+${n} badges`),
    todayCaught: (n: number) => `+${n} caught`,
    todayDeaths: (n: number) => (n === 1 ? "+1 death" : `+${n} deaths`),
    idle: "No sessions yet",
    lastPlayed: (when: string) => `played ${when}`,
    fresh: (n: number) => (n === 1 ? "1 new session" : `${n} new sessions`),
    today: "Today",
    yesterday: "Yesterday",
    now: "Just now",
    minutes: (n: number) => `${n} min ago`,
    hours: (n: number) => `${n} h ago`,
    empty: "Nothing here yet",
    clear: "Clear filters",
    filters: "Filters",
    more: "Load more",
    loading: "Loading…",
    failed: "Something went wrong",
  },
  es: {
    title: "Novedades",
    everyone: "Todos",
    eventsTitle: (n: number) => (n === 1 ? "1 evento" : `${n} eventos`),
    badgesWord: "medallas",
    caughtWord: "capturas",
    fallenWord: "caídos",
    live: "En directo",
    seriesLabel: "Serie",
    allSeries: "Todas las series",
    paper: "Diario Enbraile",
    standings: "Clasificación",
    trainer: "Entrenador",
    badgesShort: "Medallas",
    caughtShort: "Capturas",
    obituaries: "Necrológicas",
    sightings: "Shinies avistados",
    lv: (n: number) => `Nv ${n}`,
    trainers: "Entrenadores",
    when: "Cuándo",
    race: "La carrera",
    deathsShort: "muertes",
    week: "Esta semana",
    caughtTitle: "Capturas",
    gymsTitle: "Gimnasios",
    deathsTitle: "Muertes",
    graveyard: "Cementerio",
    shiniesTitle: "Shinies",
    deaths: (n: number) => (n === 1 ? "1 muerte" : `${n} muertes`),
    caught: (n: number) => `${n} capturas`,
    shinies: (n: number) => (n === 1 ? "1 shiny" : `${n} shinies`),
    badges: (n: number, of: number) => `${n} de ${of} medallas`,
    todayBadges: (n: number) => (n === 1 ? "+1 medalla" : `+${n} medallas`),
    todayCaught: (n: number) => `+${n} capturas`,
    todayDeaths: (n: number) => (n === 1 ? "+1 muerte" : `+${n} muertes`),
    idle: "Sin partidas aún",
    lastPlayed: (when: string) => `jugó ${when}`,
    fresh: (n: number) => (n === 1 ? "1 partida nueva" : `${n} partidas nuevas`),
    today: "Hoy",
    yesterday: "Ayer",
    now: "Ahora mismo",
    minutes: (n: number) => `hace ${n} min`,
    hours: (n: number) => `hace ${n} h`,
    empty: "Aún no hay nada",
    clear: "Quitar filtros",
    filters: "Filtros",
    more: "Cargar más",
    loading: "Cargando…",
    failed: "Algo ha fallado",
  },
});

const DAY_MS = 86_400_000;

function startOfDay(at: Date): number {
  return new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime();
}

function clock(at: Date): string {
  return at.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
}

function whenOf(at: Date, now: Date): string {
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY_MS);
  if (days === 1) return `${t.yesterday} ${clock(at)}`;
  if (days > 1) return at.toLocaleDateString(locale, { day: "numeric", month: "short", ...(days > 300 ? { year: "numeric" } : {}) });
  const minutes = Math.floor((now.getTime() - at.getTime()) / 60_000);
  if (minutes < 1) return t.now;
  if (minutes < 60) return t.minutes(minutes);
  return t.hours(Math.floor(minutes / 60));
}

function dayLabel(at: Date, now: Date): string {
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY_MS);
  if (days <= 0) return t.today;
  if (days === 1) return t.yesterday;
  return at.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
}

type SessionGroup = { key: string; posts: FeedPost[] };

function groupsOf(posts: readonly FeedPost[]): SessionGroup[] {
  const groups: SessionGroup[] = [];
  for (const post of posts) {
    const last = groups.at(-1);
    if (last && last.key === post.session) last.posts.push(post);
    else groups.push({ key: post.session, posts: [post] });
  }
  return groups;
}

function oldestCursor(posts: readonly FeedPost[]): string | null {
  const last = posts.at(-1);
  if (!last) return null;
  const head = posts.find((post) => post.session === last.session)!;
  return cursorOf(head);
}


function withReaction(post: FeedPost, glyph: Reaction | null): FeedPost {
  const others = new Map<Reaction, (string | null)[]>(post.reactions.map((r) => [r.glyph, r.names.filter((name) => name !== null)]));
  if (glyph) others.set(glyph, [null, ...(others.get(glyph) ?? [])]);
  return {
    ...post,
    mine: glyph,
    reactions: [...others.entries()]
      .filter(([, names]) => names.length > 0)
      .map(([g, names]) => ({ glyph: g, count: names.length, names }))
      .sort((a, b) => b.count - a.count),
  };
}

type Filters = { series: number; player: string | null; date: DatePick };

const UNFILTERED: Filters = { series: 0, player: null, date: ANY_TIME };

function pathOf(filters: Filters, extra: Record<string, string> = {}): string {
  const query = new URLSearchParams();
  if (filters.series) query.set("series", String(filters.series));
  if (filters.player) query.set("player", filters.player);
  const range = rangeOf(filters.date);
  if (range) {
    query.set("from", range.from.toISOString());
    query.set("to", range.to.toISOString());
  }
  for (const [name, value] of Object.entries(extra)) query.set(name, value);
  const text = query.toString();
  return text ? `/feed?${text}` : "/feed";
}

export function Feed({ initial }: { initial: FeedReply }) {
  const [filters, setFilters] = useState<Filters>(UNFILTERED);
  const [reply, setReply] = useState<FeedReply>(initial);
  const [seen, setSeen] = useState<Set<string>>(() => new Set(initial.posts.map((p) => p.session)));
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [growing, setGrowing] = useState(false);
  const [missed, setMissed] = useState(0);
  const asked = useRef(filters);
  const loaded = useRef(initial.posts);
  const generation = useRef(0);

  const place = useCallback((next: FeedReply) => {
    loaded.current = next.posts;
    setReply(next);
    setNow(new Date());
    setError(null);
  }, []);

  const failed = useCallback((caught: unknown) => setError(caught instanceof Error ? caught.message : t.failed), []);

  const refresh = useCallback(() => {
    const wanted = asked.current;
    const at = generation.current;
    const oldest = oldestCursor(loaded.current);
    return api(pathOf(wanted, oldest ? { through: oldest } : {}), feedReply).then((next) => {
      if (asked.current !== wanted || generation.current !== at) return;
      if (document.visibilityState === "hidden") {
        const had = new Set(loaded.current.map((p) => p.key));
        setMissed((count) => count + next.posts.filter((p) => !had.has(p.key)).length);
        setSeen((held) => new Set([...held, ...next.posts.map((p) => p.session)]));
      }
      place(next);
    }, failed);
  }, [place, failed]);

  const choose = (next: Filters) => {
    asked.current = next;
    loaded.current = [];
    const at = ++generation.current;
    setFilters(next);
    setGrowing(false);
    void api(pathOf(next), feedReply).then((fetched) => {
      if (asked.current !== next || generation.current !== at) return;
      place(fetched);
      setSeen(new Set(fetched.posts.map((p) => p.session)));
    }, failed);
  };

  const loadMore = () => {
    const wanted = asked.current;
    const at = generation.current;
    const oldest = oldestCursor(loaded.current);
    if (!oldest) return;
    setGrowing(true);
    void api(pathOf(wanted, { before: oldest }), feedReply)
      .then((next) => {
        if (asked.current !== wanted || generation.current !== at) return;
        generation.current++;
        const have = new Set(loaded.current.map((p) => p.key));
        const added = next.posts.filter((p) => !have.has(p.key));
        place({ ...next, posts: [...loaded.current, ...added] });
        setSeen((held) => new Set([...held, ...added.map((p) => p.session)]));
      }, failed)
      .finally(() => {
        if (asked.current === wanted) setGrowing(false);
      });
  };

  useEffect(() => {
    const source = new EventSource(apiUrl(FEED_STREAM), { withCredentials: true });
    let mark: string | null = null;
    const changed = (event: MessageEvent<string>) => {
      if (mark !== null && event.data !== mark) void refresh();
      mark = event.data;
    };
    source.addEventListener("mark", changed);
    return () => {
      source.removeEventListener("mark", changed);
      source.close();
    };
  }, [refresh]);

  useEffect(() => {
    const back = () => {
      if (document.visibilityState === "visible") setMissed(0);
    };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);

  useEffect(() => {
    if (missed === 0) return;
    const title = document.title;
    document.title = `(${missed}) ${title}`;
    return () => {
      document.title = title;
    };
  }, [missed]);

  const react = (post: FeedPost, glyph: Reaction | null) => {
    setReply((held) => {
      const posts = held.posts.map((p) => (p.key === post.key ? withReaction(p, glyph) : p));
      loaded.current = posts;
      return { ...held, posts };
    });
    void apiFetch(`/feed/posts/${encodeURIComponent(post.key)}/reaction`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ glyph }),
    }).then(
      () => refresh(),
      () => refresh(),
    );
  };

  const groups = groupsOf(reply.posts);
  const shown = groups.filter((group) => group.posts.some((post) => seen.has(post.session)));
  const fresh = groups.filter((group) => !group.posts.some((post) => seen.has(post.session)));
  const filtered = filters.series !== 0 || filters.player !== null || filters.date.preset !== "any";
  const days: { label: string; posts: FeedPost[] }[] = [];
  for (const post of shown.flatMap((group) => group.posts).toSorted((a, b) => b.at.localeCompare(a.at))) {
    const label = dayLabel(new Date(post.at), now);
    const day = days.at(-1);
    if (day && day.label === label) day.posts.push(post);
    else days.push({ label, posts: [post] });
  }
  const seriesPick = reply.series.length > 1 && (
    <section className="flex flex-col gap-1 rounded-2xl bg-card p-2.5">
      <h2 className="m-0 px-2 pt-1 pb-1.5 text-xs font-extrabold tracking-[0.14em] text-muted-foreground uppercase">{t.seriesLabel}</h2>
      {[{ number: 0, name: t.allSeries, game: null, events: reply.series.reduce((sum, one) => sum + one.events, 0) }, ...reply.series].map((one) => {
        const on = filters.series === one.number;
        return (
          <button
            key={one.number}
            type="button"
            aria-pressed={on}
            onClick={() => choose({ ...filters, series: one.number })}
            className={cn("flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50", on ? "bg-cell" : "hover:bg-row-hi")}
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-heading text-2xl leading-none text-white">{one.name}</span>
              {one.game && <span className="truncate text-[0.6875rem] font-bold text-muted-foreground">{one.game.split(" + ")[0]}</span>}
            </span>
            <span title={t.eventsTitle(one.events)} className="flex-none font-heading text-xl leading-none text-muted-foreground tabular-nums">
              {one.events}
            </span>
          </button>
        );
      })}
    </section>
  );
  const rail = (on: boolean) =>
    cn("grid size-12 flex-none cursor-pointer place-items-center rounded-xl text-subtle outline-none focus-visible:ring-3 focus-visible:ring-ring/50", on ? "bg-cell text-white" : "hover:bg-row-hi hover:text-white");
  const clearTool = filtered && (
    <button type="button" onClick={() => choose(UNFILTERED)} className="cursor-pointer px-2 py-1 text-left text-sm font-bold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
      {t.clear}
    </button>
  );

  return (
    <div className="feed grid w-full min-w-0 flex-1 grid-cols-[3.25rem_minmax(0,1fr)] content-start gap-x-3 sm:gap-x-6 lg:grid-cols-[3.25rem_minmax(0,1fr)_17rem] xl:grid-cols-[minmax(19rem,1fr)_minmax(0,44rem)_minmax(19rem,1fr)] xl:gap-x-10">
      <header className="col-start-2 row-start-1 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 pb-6">
        <div className="flex flex-col">
          <span className="flex items-center gap-2.5 text-[0.8125rem] font-extrabold tracking-[0.14em] text-muted-foreground uppercase">
            <span aria-hidden="true" className="size-2.5 animate-feed-live bg-green motion-reduce:animate-none" />
            {t.live}
          </span>
          <h1 className="m-0 font-heading text-6xl leading-[0.95] font-normal text-white sm:text-7xl">{t.title}</h1>
        </div>
        <div role="group" aria-label={t.filters} className="flex flex-wrap items-center gap-2">
          {clearTool}
          <DateFilter value={filters.date} onChange={(date) => choose({ ...filters, date })} />
        </div>
      </header>
      <aside className="col-start-1 row-start-2 xl:hidden">
        <nav aria-label={t.filters} className="sticky top-6 flex flex-col items-center gap-1.5 pt-3">
          {reply.series.length > 1 &&
            [{ number: 0, name: t.allSeries }, ...reply.series].map((one) => (
              <button key={one.number} type="button" title={one.name} aria-label={one.name} aria-pressed={filters.series === one.number} onClick={() => choose({ ...filters, series: one.number })} className={rail(filters.series === one.number)}>
                {one.number === 0 ? <LayoutGrid aria-hidden="true" className="size-5" /> : <span className="font-heading text-2xl leading-none">{one.number}</span>}
              </button>
            ))}
          {reply.series.length > 1 && <span aria-hidden="true" className="my-1 h-px w-8 bg-border" />}
          {[{ id: null, name: t.everyone }, ...reply.players].map((p) => (
            <button key={p.id ?? "everyone"} type="button" title={p.name} aria-label={p.name} aria-pressed={filters.player === p.id} onClick={() => choose({ ...filters, player: p.id })} className={rail(filters.player === p.id)}>
              {p.id ? <PlayerBadge name={p.name} colour={playerColour(p.name)} size="xs" className="size-9" /> : <span aria-hidden="true" className="font-heading text-2xl leading-none">★</span>}
            </button>
          ))}
        </nav>
      </aside>
      <aside className="col-start-1 row-start-2 hidden xl:block">
        <div role="group" aria-label={t.filters} className="sticky top-6 ml-auto flex w-full max-w-[21rem] flex-col gap-3.5 pt-3">
          {seriesPick}
          <section className="flex flex-col gap-1 rounded-2xl bg-card p-2.5">
            <h2 className="m-0 px-2 pt-1 pb-1.5 text-xs font-extrabold tracking-[0.14em] text-muted-foreground uppercase">{t.trainers}</h2>
            {[{ id: null, name: t.everyone, last: null }, ...reply.players].map((p) => {
              const on = filters.player === p.id;
              const lane = p.id ? reply.race?.lanes.find((one) => one.player.id === p.id) : undefined;
              return (
                <button
                  key={p.id ?? "everyone"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => choose({ ...filters, player: p.id })}
                  className={cn("flex min-h-15 w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50", on ? "bg-cell" : "hover:bg-row-hi")}
                >
                  {p.id ? <PlayerBadge name={p.name} colour={playerColour(p.name)} size="xs" className="size-10" /> : <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-lg bg-box font-heading text-2xl text-subtle">★</span>}
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-heading text-2xl leading-none text-white">{p.name}</span>
                      {p.last && <span className="flex-none text-[0.6875rem] font-bold text-muted-foreground">{whenOf(new Date(p.last), now)}</span>}
                    </span>
                    {lane && (
                      <span className="flex flex-wrap gap-x-2 text-[0.6875rem] font-bold text-muted-foreground tabular-nums">
                        <span>
                          <span className="text-cyan">{lane.badge ?? 0}</span> {t.badgesWord}
                        </span>
                        <span>
                          <span className="text-foreground">{lane.caught}</span> {t.caughtWord}
                        </span>
                        <span>
                          <span className={lane.deaths ? "text-stat-up" : "text-faint"}>{lane.deaths}</span> {t.fallenWord}
                        </span>
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </section>
        </div>
      </aside>

      <div className="col-start-2 row-start-2 flex min-w-0 flex-col">
        {error && (
          <p role="alert" className="m-0 mb-4 text-destructive">
            {error}
          </p>
        )}
        {fresh.length > 0 && (
          <button
            type="button"
            onClick={() => setSeen(new Set(reply.posts.map((p) => p.session)))}
            className="sticky top-3 z-30 mb-4 h-9 cursor-pointer self-center rounded-full bg-primary px-4 text-sm font-extrabold text-ink outline-none hover:brightness-110 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {t.fresh(fresh.length)}
          </button>
        )}
        {days.length > 0 ? (
          days.map((day) => (
            <section key={day.label} aria-label={day.label} className="flex flex-col not-first-of-type:mt-6">
              <h2 className="sticky top-0 z-10 m-0 flex items-center gap-3.5 bg-background pt-3 pb-1 text-[0.8125rem] font-extrabold tracking-[0.16em] text-muted-foreground uppercase">
                {day.label}
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
              </h2>
              <ul className="m-0 flex list-none flex-col gap-3 p-0 pt-3">
                {day.posts.map((post) => (
                  <LiveItem key={post.key} post={post} time={clock(new Date(post.at))} series={filters.series === 0 && reply.series.length > 1} onReact={(glyph) => react(post, glyph)} />
                ))}
              </ul>
            </section>
          ))
        ) : (
          <p className="m-0 py-14 text-center text-muted-foreground">{t.empty}</p>
        )}
        {reply.more && (
          <button
            type="button"
            disabled={growing}
            aria-busy={growing}
            onClick={loadMore}
            className="mt-4 h-10 cursor-pointer rounded-lg text-sm font-extrabold text-subtle outline-none hover:bg-card hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-60"
          >
            {growing ? t.loading : t.more}
          </button>
        )}
      </div>

      <aside className="col-start-3 row-start-2 hidden lg:block">
        <div className="sticky top-6 mr-auto w-full max-w-[21rem] pt-3">
          <Notes reply={reply} />
        </div>
      </aside>
    </div>
  );
}
