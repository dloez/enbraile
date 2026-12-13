import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Sprites } from "@pkmn/img";
import { Segmented } from "@/components/controls";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { authClient } from "@/lib/auth-client";
import { api, apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import { FEED_POLL_MS, feedReply, type FeedPost, type FeedReply, type Reaction } from "../../shared/feed";
import { locale, messages } from "../../shared/i18n";
import { BALL, EmptyMark, GraveIcon, Pixel, StarIcon } from "./art";
import { Post } from "./post";

const t = messages({
  en: {
    title: "Feed",
    live: "Live",
    seriesLabel: "Series",
    allSeries: "All series",
    trainers: "Trainers",
    everyone: "Everyone",
    trainerCount: (n: number) => (n === 1 ? "1 trainer" : `${n} trainers`),
    highlights: "Highlights",
    you: "You",
    caught: "Caught",
    deaths: "Deaths",
    reactions: "Reactions",
    badge: (n: number) => `Gym ${n}`,
    graveyard: "Graveyard",
    shinies: "Shinies",
    shinyOf: (species: string, name: string) => `Shiny ${species}, ${name}`,
    fresh: (n: number) => (n === 1 ? "1 new post" : `${n} new posts`),
    today: "Today",
    yesterday: "Yesterday",
    now: "Just now",
    minutes: (n: number) => `${n} min ago`,
    hours: (n: number) => `${n} h ago`,
    empty: "No posts yet",
    clear: "Clear filters",
    failed: "Something went wrong",
  },
  es: {
    title: "Novedades",
    live: "En directo",
    seriesLabel: "Serie",
    allSeries: "Todas las series",
    trainers: "Entrenadores",
    everyone: "Todos",
    trainerCount: (n: number) => (n === 1 ? "1 entrenador" : `${n} entrenadores`),
    highlights: "Destacados",
    you: "Tú",
    caught: "Capturas",
    deaths: "Muertes",
    reactions: "Reacciones",
    badge: (n: number) => `Gimnasio ${n}`,
    graveyard: "Cementerio",
    shinies: "Shinies",
    shinyOf: (species: string, name: string) => `${species} shiny, ${name}`,
    fresh: (n: number) => (n === 1 ? "1 publicación nueva" : `${n} publicaciones nuevas`),
    today: "Hoy",
    yesterday: "Ayer",
    now: "Ahora mismo",
    minutes: (n: number) => `hace ${n} min`,
    hours: (n: number) => `hace ${n} h`,
    empty: "Aún no hay publicaciones",
    clear: "Quitar filtros",
    failed: "Algo ha fallado",
  },
});

const DAY_MS = 86_400_000;

function startOfDay(at: Date): number {
  return new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime();
}

function dayLabel(at: Date, now: Date): string {
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY_MS);
  if (days <= 0) return t.today;
  if (days === 1) return t.yesterday;
  return at.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
}

function clock(at: Date): string {
  return at.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
}

function whenOf(at: Date, now: Date): string {
  if (startOfDay(at) !== startOfDay(now)) return clock(at);
  const minutes = Math.floor((now.getTime() - at.getTime()) / 60_000);
  if (minutes < 1) return t.now;
  if (minutes < 60) return t.minutes(minutes);
  return t.hours(Math.floor(minutes / 60));
}

function lastSeen(at: string | null, now: Date): string {
  if (!at) return "";
  const date = new Date(at);
  if (startOfDay(date) === startOfDay(now)) return whenOf(date, now);
  return dayLabel(date, now);
}

function withReaction(post: FeedPost, glyph: Reaction | null): FeedPost {
  const counts = new Map(post.reactions.map((r) => [r.glyph, r.count]));
  if (post.mine) counts.set(post.mine, (counts.get(post.mine) ?? 1) - 1);
  if (glyph) counts.set(glyph, (counts.get(glyph) ?? 0) + 1);
  return {
    ...post,
    mine: glyph,
    reactions: [...counts.entries()]
      .filter(([, count]) => count > 0)
      .map(([g, count]) => ({ glyph: g, count }))
      .sort((a, b) => b.count - a.count),
  };
}

function Highlights({ reply, name }: { reply: FeedReply; name: string | null }) {
  const top = reply.graves[0]?.deaths ?? 0;
  if (!reply.you && reply.graves.length === 0 && reply.shinies.length === 0) return null;
  return (
    <div role="group" aria-label={t.highlights} className="-mx-4 flex gap-2.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      {reply.you && name && (
        <section className="flex w-57.5 flex-none flex-col gap-2 rounded-2xl border-3 border-trophy-rim bg-card p-3 sm:flex-1">
          <div className="flex items-center gap-2.5">
            <PlayerBadge name={name} colour={playerColour(name)} size="sm" />
            <span className="flex flex-col leading-none">
              <span className="font-heading text-2xl">{t.you}</span>
              <span className="text-xs font-bold text-muted-foreground">
                {reply.you.series}
                {reply.you.badge !== null && ` · ${t.badge(reply.you.badge)}`}
              </span>
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              [reply.you.caught, t.caught, "text-foreground"],
              [reply.you.deaths, t.deaths, "text-stat-up"],
              [reply.you.reactions, t.reactions, "text-primary"],
            ].map(([n, label, ink]) => (
              <span key={String(label)} className="flex flex-col rounded-lg bg-box px-2 pt-1 pb-1.5">
                <span className={cn("font-heading text-2xl leading-none tabular-nums", String(ink))}>{n}</span>
                <span className="text-[0.6875rem] font-bold text-muted-foreground">{label}</span>
              </span>
            ))}
          </div>
        </section>
      )}
      {reply.graves.length > 0 && (
        <section className="flex w-62.5 flex-none flex-col gap-1.5 rounded-2xl border-3 bg-card p-3 sm:flex-1">
          <h2 className="m-0 mb-0.5 flex items-center gap-2 font-heading text-2xl leading-none font-normal">
            <GraveIcon className="size-4" />
            {t.graveyard}
          </h2>
          {reply.graves.map((g) => (
            <div key={g.id} className="flex items-center gap-2">
              <PlayerBadge name={g.name} colour={playerColour(g.name)} size="cell" />
              <span className="w-12.5 flex-none truncate font-heading text-xl">{g.name}</span>
              <span aria-hidden="true" className="h-2.5 flex-1 overflow-hidden rounded bg-ink">
                <span className="block h-full bg-destructive" style={{ width: `${Math.round((g.deaths / top) * 100)}%` }} />
              </span>
              <span className="w-4.5 text-right font-heading text-2xl text-stat-up tabular-nums">{g.deaths}</span>
            </div>
          ))}
        </section>
      )}
      {reply.shinies.length > 0 && (
        <section className="flex w-52.5 flex-none flex-col gap-2 rounded-2xl border-3 border-trophy-rim bg-card p-3 sm:flex-1">
          <h2 className="m-0 flex items-center gap-2 font-heading text-2xl leading-none font-normal text-yellow">
            <StarIcon className="size-4" />
            {t.shinies}
          </h2>
          <div className="flex gap-1.5">
            {reply.shinies.map((s, i) => (
              <span key={i} title={t.shinyOf(s.species, s.player.name)} className="relative grid flex-1 place-items-center rounded-[10px] bg-box pt-1">
                <img src={Sprites.getPokemon(s.species, { gen: "gen5", shiny: true }).url} alt={t.shinyOf(s.species, s.player.name)} className="block size-12 object-contain [image-rendering:pixelated]" />
                <span className="absolute right-0.75 bottom-0.75">
                  <PlayerBadge name={s.player.name} colour={playerColour(s.player.name)} size="cell" />
                </span>
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function Feed({ initial }: { initial: FeedReply }) {
  const { data: session } = authClient.useSession();
  const reader = session?.user ?? null;
  const [series, setSeries] = useState<number>(0);
  const [player, setPlayer] = useState<string | null>(null);
  const [reply, setReply] = useState<FeedReply>(initial);
  const [seen, setSeen] = useState<Set<string>>(() => new Set(initial.posts.map((p) => p.key)));
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const filters = useRef({ series, player });
  const path = useCallback((s: number, p: string | null) => {
    const query = new URLSearchParams();
    if (s) query.set("series", String(s));
    if (p) query.set("player", p);
    const text = query.toString();
    return text ? `/feed?${text}` : "/feed";
  }, []);

  const load = useCallback(
    (reset: boolean) => {
      const asked = filters.current;
      return api(path(asked.series, asked.player), feedReply).then(
        (next) => {
          if (filters.current !== asked) return;
          setError(null);
          setNow(new Date());
          setReply(next);
          if (reset) setSeen(new Set(next.posts.map((p) => p.key)));
        },
        (caught: unknown) => setError(caught instanceof Error ? caught.message : t.failed),
      );
    },
    [path],
  );

  const choose = (s: number, p: string | null) => {
    filters.current = { series: s, player: p };
    setSeries(s);
    setPlayer(p);
    void load(true);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load(false);
    }, FEED_POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const react = (post: FeedPost, glyph: Reaction | null) => {
    setReply((held) => ({ ...held, posts: held.posts.map((p) => (p.key === post.key ? withReaction(p, glyph) : p)) }));
    void apiFetch(`/feed/posts/${encodeURIComponent(post.key)}/reaction`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ glyph }),
    }).then(
      () => load(false),
      () => load(false),
    );
  };

  const shown = reply.posts.filter((p) => seen.has(p.key));
  const fresh = reply.posts.filter((p) => !seen.has(p.key));
  const freshFaces = [...new Set(fresh.map((p) => p.player.name))].slice(0, 2);
  const days = useMemo(() => {
    const list: { label: string; posts: FeedPost[] }[] = [];
    for (const post of shown) {
      const label = dayLabel(new Date(post.at), now);
      const day = list.at(-1);
      if (day && day.label === label) day.posts.push(post);
      else list.push({ label, posts: [post] });
    }
    return list;
  }, [shown, now]);
  const filtered = series !== 0 || player !== null;

  return (
    <div className="feed flex w-full max-w-220 min-w-0 flex-1 flex-col gap-4 sm:gap-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="m-0 font-heading text-5xl leading-none font-normal sm:text-6xl">{t.title}</h1>
        <span className="flex h-7.5 items-center gap-2 rounded-lg border-3 bg-ink px-3 font-heading text-2xl text-green">
          <span aria-hidden="true" className="size-2.5 animate-feed-live bg-green" />
          {t.live}
        </span>
        <span className="flex-1" />
        {reply.series.length > 1 && (
          <Segmented
            label={t.seriesLabel}
            options={[{ value: 0, label: t.allSeries }, ...reply.series.map((s) => ({ value: s.number, label: s.name }))]}
            value={series}
            onChange={(value) => choose(value, player)}
          />
        )}
      </div>

      <div
        role="group"
        aria-label={t.trainers}
        className="-mx-4 flex gap-1 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:rounded-[18px] sm:border-3 sm:bg-box sm:p-1.5"
      >
        {[{ id: null, name: t.everyone, last: null }, ...reply.players].map((p) => {
          const on = player === p.id;
          return (
            <button
              key={p.id ?? ""}
              type="button"
              aria-pressed={on}
              onClick={() => choose(series, p.id)}
              className={cn(
                "feed-story flex flex-[1_0_4.875rem] cursor-pointer flex-col items-center gap-1.5 rounded-[14px] px-1 pt-2.5 pb-2 text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                on ? "bg-cell" : "hover:bg-card",
              )}
            >
              <span className="feed-face">
                {p.id === null ? (
                  <span className={cn("grid size-14 place-items-center rounded-2xl border-4 border-ink bg-box ring-3", on ? "ring-red" : "ring-cell-hi")}>
                    <Pixel paths={BALL} size={32} />
                  </span>
                ) : (
                  <PlayerBadge name={p.name} colour={playerColour(p.name)} size="lg" className={cn("size-14 rounded-2xl border-4", on && "ring-red")} />
                )}
              </span>
              <span className="flex flex-col items-center leading-none">
                <span className="font-heading text-2xl">{p.name}</span>
                <span className="text-xs font-bold whitespace-nowrap text-muted-foreground">{p.id === null ? t.trainerCount(reply.players.length) : lastSeen(p.last, now)}</span>
              </span>
            </button>
          );
        })}
      </div>

      <Highlights reply={reply} name={reader?.name ?? null} />

      {error && (
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      )}

      {fresh.length > 0 && (
        <button
          type="button"
          onClick={() => setSeen(new Set(reply.posts.map((p) => p.key)))}
          className="flex h-11 animate-feed-hop cursor-pointer items-center gap-2.5 self-center rounded-full bg-primary pr-4.5 pb-0.5 pl-2 font-heading text-2xl text-ink shadow-[0_3px_0_var(--edge)] outline-none hover:brightness-110 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span aria-hidden="true" className="flex">
            {freshFaces.map((name, i) => (
              <span key={name} className={cn(i > 0 && "-ml-1.5")}>
                <PlayerBadge name={name} colour={playerColour(name)} size="xs" />
              </span>
            ))}
          </span>
          {t.fresh(fresh.length)}
        </button>
      )}

      {shown.length > 0 ? (
        days.map((day) => (
          <section key={day.label} aria-label={day.label} className="flex flex-col gap-4">
            <h2 className="m-0 flex items-center gap-3 font-heading text-[1.625rem] leading-none font-normal text-muted-foreground">
              <span aria-hidden="true" className="h-0.75 flex-1 bg-cell" />
              {day.label}
              <span aria-hidden="true" className="h-0.75 flex-1 bg-cell" />
            </h2>
            <ul className="m-0 flex list-none flex-col gap-4 p-0">
              {day.posts.map((post) => (
                <li key={post.key}>
                  <Post post={post} when={whenOf(new Date(post.at), now)} onReact={(glyph) => react(post, glyph)} />
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <div className="flex flex-col items-center gap-3.5 rounded-[18px] border-3 border-dashed border-cell-hi px-6 py-12">
          <EmptyMark className="size-12" />
          <span className="font-heading text-3xl leading-none text-subtle">{t.empty}</span>
          {filtered && (
            <button
              type="button"
              onClick={() => choose(0, null)}
              className="h-11 cursor-pointer rounded-full bg-face px-4.5 pb-0.5 font-heading text-2xl text-white shadow-[0_3px_0_var(--edge)] outline-none hover:bg-face-hi focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {t.clear}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
