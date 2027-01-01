import { and, count, desc, eq, gte, inArray, or } from "drizzle-orm";
import { Hono } from "hono";
import * as z from "zod";
import { actionOf, countedDeath, FEED_KINDS, FEED_PAGE, feedCursor, SESSION_GAP_MS, SHINY_MATCH_MS, feedEvent, type FeedPost, type FeedReply, type Foe, type GroupedPost, type PcLink, olderThan, postsOf, REACTIONS, type Reaction, reactionInput, sessionsOf, type StoredEvent, tradedShinies } from "../../shared/feed.js";
import { streamSSE } from "hono/streaming";
import type { GameItem } from "../../shared/items.js";
import { body } from "./body.js";
import { db, write } from "./db.js";
import { liveMarks, type Marks, onLiveChange } from "./feed-stream.js";
import { says } from "./i18n.js";
import { feedReaction, game, gameAction, milestone, save, series, seriesEvent, seriesPlayer, showdownBattle, snapshot, user } from "./schema.js";
import { replayUrl } from "./battle-replays.js";
import { WILD_SIDE } from "../../shared/fight-replay.js";
import { seriesShown, type Viewer, viewer } from "./series-data.js";

function givenItem(given: GameItem | undefined, event: StoredEvent["event"]): GameItem | null {
  if (!given || event.kind !== "giftItem" || event.data.item === given.item) return given ?? null;
  return { ...given, item: event.data.item, name: event.data.name, nameEn: given.move ? event.data.item : undefined };
}

const t = says({
  en: {
    signIn: "Sign in first",
    notReaction: "Not a reaction",
    noPost: "No such post",
    badQuery: "Not a valid date or position in the feed",
  },
  es: {
    signIn: "Inicia sesión primero",
    notReaction: "No es una reacción",
    noPost: "Esa publicación no existe",
    badQuery: "No es una fecha ni una posición válida del feed",
  },
});

export const feed = new Hono();

type FeedSeries = { id: string; number: number; name: string; game: string | null; gameId: string | null };

const instant = z.iso.datetime().transform((text) => new Date(text));

const feedQuery = z
  .object({ from: instant.optional(), to: instant.optional(), before: feedCursor.optional(), through: feedCursor.optional() })
  .refine((query) => !(query.before && query.through));

async function reportingSeries(reader: Viewer): Promise<FeedSeries[]> {
  const rows = await db
    .selectDistinct({ id: series.id, number: series.number, name: series.name, game: game.name, gameId: series.gameId })
    .from(series)
    .leftJoin(game, eq(game.id, series.gameId))
    .leftJoin(seriesEvent, eq(seriesEvent.seriesId, series.id))
    .where(and(seriesShown(reader), or(eq(series.ingestion, "automatic"), eq(seriesEvent.seriesId, series.id))))
    .orderBy(desc(series.number));
  return rows;
}

export const eventColumns = {
  id: seriesEvent.id,
  seriesId: seriesEvent.seriesId,
  userId: seriesEvent.userId,
  kind: seriesEvent.kind,
  at: seriesEvent.at,
  data: seriesEvent.data,
  uncountedBy: seriesEvent.uncountedBy,
  uncountedAt: seriesEvent.uncountedAt,
};

const feedColumns = { ...eventColumns, battle: showdownBattle.logKey };

type EventRow = { id: string; seriesId: string; userId: string; kind: string; at: Date; data: unknown; uncountedBy: string | null; uncountedAt: Date | null; battle?: string | null };

export function parsed(row: EventRow): StoredEvent | null {
  const event = feedEvent.safeParse({ kind: row.kind, data: row.data });
  const uncounted = row.uncountedAt ? { by: row.uncountedBy, at: row.uncountedAt } : null;
  return event.success ? { id: row.id, seriesId: row.seriesId, userId: row.userId, at: row.at, event: event.data, uncounted, battle: row.battle ?? null } : null;
}

async function eventsOf(seriesIds: string[]): Promise<StoredEvent[]> {
  if (seriesIds.length === 0) return [];
  const rows = await db
    .select(feedColumns)
    .from(seriesEvent)
    .leftJoin(showdownBattle, eq(showdownBattle.eventId, seriesEvent.id))
    .where(and(inArray(seriesEvent.seriesId, seriesIds), inArray(seriesEvent.kind, FEED_KINDS)));
  return rows.map(parsed).filter((event) => event !== null);
}

type Taken = { milestone: string; at: Date };

async function takenOf(seriesIds: string[]): Promise<Map<string, Taken[]>> {
  if (seriesIds.length === 0) return new Map();
  const rows = await db
    .select({ seriesId: save.seriesId, userId: save.userId, milestone: milestone.name, at: snapshot.takenAt })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(inArray(save.seriesId, seriesIds));
  const taken = new Map<string, Taken[]>();
  for (const row of rows) {
    const key = `${row.seriesId}.${row.userId}`;
    taken.set(key, [...(taken.get(key) ?? []), { milestone: row.milestone, at: row.at }]);
  }
  for (const list of taken.values()) list.sort((a, b) => a.at.getTime() - b.at.getTime());
  return taken;
}

function teamOf(event: StoredEvent): (number | null)[] {
  const { kind, data } = event.event;
  if ((kind === "gym" || kind === "blackout") && data.fight) return data.fight.team.map((mon) => mon.personalId ?? null);
  if (kind === "gym" || kind === "credits") return data.team.map((_, i) => data.teamIds?.[i] ?? null);
  if (kind === "blackout" || kind === "wipe") return data.party.map((_, i) => data.partyIds?.[i] ?? null);
  return [];
}

const MON_KINDS = new Set(["capture", "death", "shiny", "revive", "giftPokemon", "evolution", "hatch", "choice", "trade", "received"]);

function personalIdOf(event: StoredEvent): number | null {
  const { kind, data } = event.event;
  return kind === "capture" || kind === "death" || kind === "shiny" || kind === "revive" || kind === "giftPokemon" || kind === "evolution" || kind === "hatch" || kind === "choice" || kind === "trade" || kind === "received" ? (data.personalId ?? null) : null;
}

type HeldReaction = { eventId: string; userId: string; glyph: Reaction; reactedAt: Date };

function reactionsOf(post: GroupedPost, byEvent: Map<string, HeldReaction[]>): HeldReaction[] {
  const latest = new Map<string, HeldReaction>();
  for (const event of post.events)
    for (const held of byEvent.get(event.id) ?? []) {
      const kept = latest.get(held.userId);
      if (!kept || kept.reactedAt < held.reactedAt) latest.set(held.userId, held);
    }
  return [...latest.values()].sort((a, b) => b.reactedAt.getTime() - a.reactedAt.getTime());
}

const PING_MS = 25_000;

feed.get("/stream", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  c.header("cache-control", "private, no-store, no-transform");
  c.header("x-accel-buffering", "no");
  return streamSSE(c, async (stream) => {
    let pending: Marks | null = await liveMarks();
    let sent: Marks | null = null;
    let wake: (() => void) | null = null;
    let ended = false;
    const stop = onLiveChange((marks) => {
      if (marks) pending = marks;
      else ended = true;
      wake?.();
    });
    stream.onAbort(() => wake?.());
    try {
      while (!stream.aborted && !ended) {
        if (pending !== null) {
          const marks: Marks = pending;
          pending = null;
          if (marks.feed !== sent?.feed) await stream.writeSSE({ event: "mark", data: marks.feed });
          if (marks.progress !== sent?.progress) await stream.writeSSE({ event: "progress", data: marks.progress });
          sent = marks;
          continue;
        }
        await stream.write(": ping\n\n");
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, PING_MS);
          wake = () => {
            clearTimeout(timer);
            resolve();
          };
        });
        wake = null;
      }
    } finally {
      stop();
    }
  });
});

feed.get("/", async (c) => {
  c.header("cache-control", "private, no-store");
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const query = feedQuery.safeParse({ from: c.req.query("from"), to: c.req.query("to"), before: c.req.query("before"), through: c.req.query("through") });
  if (!query.success) return c.json({ error: t(c).badQuery }, 400);
  const { from, to, before, through } = query.data;
  const reporting = await reportingSeries(reader);
  const wanted = Number(c.req.query("series"));
  const player = c.req.query("player") ?? null;
  const picked = reporting.filter((row) => !Number.isInteger(wanted) || wanted <= 0 || row.number === wanted);
  const seriesById = new Map(reporting.map((row) => [row.id, row]));
  const events = await eventsOf(picked.map((row) => row.id));
  const taken = await takenOf(picked.map((row) => row.id));
  const pcOf = (event: StoredEvent, pid = personalIdOf(event)): PcLink => ({
    milestone: taken.get(`${event.seriesId}.${event.userId}`)?.find((one) => one.at >= event.at)?.milestone ?? null,
    pid,
  });
  const memberRows = picked.length
    ? await db
        .selectDistinct({ id: user.id, name: user.name })
        .from(seriesPlayer)
        .innerJoin(user, eq(user.id, seriesPlayer.userId))
        .where(
          inArray(
            seriesPlayer.seriesId,
            picked.map((row) => row.id),
          ),
        )
    : [];
  const authorIds = [...new Set(events.map((event) => event.userId))].filter((id) => !memberRows.some((row) => row.id === id));
  const authorRows = authorIds.length ? await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, authorIds)) : [];
  const names = new Map([...memberRows, ...authorRows].map((row) => [row.id, row.name]));
  const paired = new Map<string, StoredEvent>();
  const traded = tradedShinies(events);
  for (const shiny of events) {
    if (shiny.event.kind !== "shiny" || shiny.event.data.hatched || traded.has(shiny.id)) continue;
    const species = shiny.event.data.species;
    let best: { gap: number; event: StoredEvent } | null = null;
    for (const event of events) {
      if (event.userId !== shiny.userId || event.seriesId !== shiny.seriesId) continue;
      const kept = ((event.event.kind === "capture" || event.event.kind === "received") && event.event.data.species === species) || (event.event.kind === "giftPokemon" && event.event.data.shiny && event.event.data.species === species);
      const gap = Math.abs(event.at.getTime() - shiny.at.getTime());
      if (kept && gap <= SHINY_MATCH_MS && (!best || gap < best.gap) && ![...paired.values()].includes(event)) best = { gap, event };
    }
    if (best) paired.set(shiny.id, best.event);
  }
  const absorbed = new Set([...paired.values()].map((event) => event.id));
  const all = postsOf(events.filter((event) => !absorbed.has(event.id)));
  const last = new Map<string, Date>();
  for (const post of all) if (!post.correction && !last.has(post.userId)) last.set(post.userId, post.at);
  const kept = all.filter((post) => (!player || post.userId === player) && (!from || post.at >= from) && (!to || post.at < to));
  const sessions = sessionsOf(kept);
  const start = before ? sessions.findIndex((session) => olderThan(session.posts[0]!, before)) : 0;
  const end = through ? sessions.findIndex((session) => olderThan(session.posts[0]!, through)) : start === -1 ? -1 : start + FEED_PAGE;
  const page = start === -1 ? [] : sessions.slice(start, end === -1 ? sessions.length : end);
  const more = start !== -1 && end !== -1 && end < sessions.length;
  const sessionOf = new Map(page.flatMap((session) => session.posts.map((post) => [post.key, session.key] as const)));
  const posts = page.flatMap((session) => session.posts);
  const shownEvents = posts.flatMap((post) => post.events.map((event) => event.id));
  const reacted = [...new Set(shownEvents)];
  const reactionRows = reacted.length
    ? await db
        .select({ eventId: feedReaction.eventId, userId: feedReaction.userId, glyph: feedReaction.glyph, reactedAt: feedReaction.reactedAt })
        .from(feedReaction)
        .where(inArray(feedReaction.eventId, reacted))
    : [];
  const fights = posts.flatMap((post) => (post.correction ? [] : post.events.map((event) => event.id)));
  const replays = new Map(fights.length ? (await db.select({ eventId: showdownBattle.eventId, id: showdownBattle.id, players: showdownBattle.players, foes: showdownBattle.foes }).from(showdownBattle).where(inArray(showdownBattle.eventId, fights))).map((row) => [row.eventId, row]) : []);
  const byEvent = new Map<string, HeldReaction[]>();
  for (const row of reactionRows) byEvent.set(row.eventId, [...(byEvent.get(row.eventId) ?? []), row]);
  const correctors = posts.flatMap((post) => (post.correction?.by ? [post.correction.by] : []));
  const actionIds = posts.flatMap((post) => post.events.flatMap((event) => [event, paired.get(event.id)].flatMap((one) => (one ? (actionOf(one.event) ?? []) : []))));
  const actorRows = actionIds.length ? await db.select({ id: gameAction.id, by: gameAction.queuedBy, gift: gameAction.gift, reason: gameAction.reason }).from(gameAction).where(inArray(gameAction.id, actionIds)) : [];
  const actors = new Map(actorRows.flatMap((row) => (row.by ? [[row.id, row.by] as const] : [])));
  const reasons = new Map(actorRows.flatMap((row) => (row.reason ? [[row.id, row.reason] as const] : [])));
  const items = new Map(actorRows.flatMap((row) => (row.gift?.kind === "giftItem" ? [[row.id, row.gift.item] as const] : [])));
  const reactorIds = [...new Set([...reactionRows.map((row) => row.userId), ...correctors, ...actors.values()])].filter((id) => !names.has(id));
  if (reactorIds.length) for (const row of await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, reactorIds))) names.set(row.id, row.name);
  const nameOf = (id: string) => names.get(id) ?? "?";
  const monOf = (shiny: StoredEvent): FeedPost["mon"] => {
    const held = paired.get(shiny.id);
    if (!held) return null;
    if (held.event.kind === "capture") return { nickname: held.event.data.nickname, level: held.event.data.level, pc: held.event.data.pc };
    if (held.event.kind === "giftPokemon" || held.event.kind === "received") return { nickname: held.event.data.nickname, level: held.event.data.level, pc: null };
    return null;
  };

  const rivalOf = (fight: { players: string[] | null; foes: Foe[] | null } | undefined): FeedPost["rival"] => {
    if (!fight?.foes?.length) return null;
    const name = fight.players?.[1] ?? WILD_SIDE;
    return { name: name === WILD_SIDE ? null : name, team: fight.foes };
  };

  const reply: FeedPost[] = posts.map((post) => {
    const [first, ...rest] = post.events.toReversed();
    const held = post.correction ? [] : reactionsOf(post, byEvent);
    const counts = new Map<Reaction, number>();
    for (const one of held) counts.set(one.glyph, (counts.get(one.glyph) ?? 0) + 1);
    const home = seriesById.get(post.seriesId);
    const kept = paired.get(first.id);
    const action = actionOf(first.event) ?? (kept ? actionOf(kept.event) : null);
    return {
      key: post.key,
      session: sessionOf.get(post.key) ?? post.key,
      series: { number: home?.number ?? 0, name: home?.name ?? "", game: home?.game ?? null, gameId: home?.gameId ?? null },
      player: { id: post.userId, name: nameOf(post.userId) },
      at: post.at.toISOString(),
      event: first.event,
      also: rest.flatMap((event) => (event.event.kind === "capture" ? [{ ...event.event.data, link: pcOf(event) }] : [])),
      evolutions: post.events.flatMap((event) => (event.event.kind === "evolution" ? [{ ...event.event.data, link: pcOf(event, personalIdOf(event)) }] : [])),
      fallen: first.event.kind === "death" ? post.events.flatMap((event) => (event.event.kind === "death" ? [{ ...event.event.data, link: pcOf(event), uncounted: event.uncounted !== null }] : [])) : [],
      team: teamOf(first).map((pid) => pcOf(first, pid)),
      link: MON_KINDS.has(first.event.kind) ? pcOf(first, personalIdOf(first) ?? (kept ? personalIdOf(kept) : null)) : null,
      mon: monOf(first),
      replay: replayUrl(replays.get(first.id)?.id ?? null),
      rival: rivalOf(replays.get(first.id)),
      nth: post.nth,
      reactions: REACTIONS.filter((glyph) => counts.has(glyph))
        .map((glyph) => ({ glyph, count: counts.get(glyph) ?? 0, names: held.filter((one) => one.glyph === glyph).map((one) => (one.userId === reader.id ? null : nameOf(one.userId))) }))
        .sort((a, b) => b.count - a.count),
      mine: held.find((one) => one.userId === reader.id)?.glyph ?? null,
      uncounted: first.event.kind === "death" && first.uncounted !== null,
      correction: post.correction ? { by: post.correction.by ? nameOf(post.correction.by) : "?" } : null,
      admin: action === null ? null : nameOf(actors.get(action) ?? ""),
      reason: (action !== null && reasons.get(action)) || null,
      item: givenItem(action === null ? undefined : items.get(action), first.event),
    };
  });
  const newestEvent = events.reduce<StoredEvent | null>((held, event) => (!held || event.at > held.at ? event : held), null);
  const raceSeries = (newestEvent && picked.find((row) => row.id === newestEvent.seriesId)) || picked[0] || null;
  const raceIds = raceSeries
    ? (await db.select({ id: seriesPlayer.userId }).from(seriesPlayer).where(eq(seriesPlayer.seriesId, raceSeries.id))).map((row) => row.id)
    : [];
  const raceEvents = events.filter((event) => event.seriesId === raceSeries?.id);
  const laneIds = [...new Set([...raceIds, ...raceEvents.map((event) => event.userId)])];
  const missing = laneIds.filter((id) => !names.has(id));
  if (missing.length) for (const row of await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, missing))) names.set(row.id, row.name);
  const lanes = laneIds.map((id) => {
    const mine = raceEvents.filter((event) => event.userId === id);
    const badges = mine.flatMap((event) => (event.event.kind === "gym" ? [event.event.data.badge] : []));
    return {
      player: { id, name: nameOf(id) },
      badge: badges.length ? Math.max(...badges) : null,
      deaths: mine.filter(countedDeath).length,
      caught: mine.filter((event) => event.event.kind === "capture").length,
    };
  });
  const tallies = reporting.length
    ? await db
        .select({ seriesId: seriesEvent.seriesId, events: count() })
        .from(seriesEvent)
        .where(
          and(
            inArray(
              seriesEvent.seriesId,
              reporting.map((row) => row.id),
            ),
            inArray(seriesEvent.kind, FEED_KINDS),
          ),
        )
        .groupBy(seriesEvent.seriesId)
    : [];
  const beats = picked.length
    ? await db
        .select({ userId: seriesEvent.userId, at: seriesEvent.at })
        .from(seriesEvent)
        .where(
          and(
            inArray(
              seriesEvent.seriesId,
              picked.map((row) => row.id),
            ),
            gte(seriesEvent.at, new Date(Date.now() - 7 * 86_400_000)),
          ),
        )
        .orderBy(seriesEvent.userId, seriesEvent.at)
    : [];
  const played: { userId: string; start: Date; end: Date }[] = [];
  for (const beat of beats) {
    const open = played.at(-1);
    if (open && open.userId === beat.userId && beat.at.getTime() - open.end.getTime() <= SESSION_GAP_MS) open.end = beat.at;
    else played.push({ userId: beat.userId, start: beat.at, end: beat.at });
  }
  const unnamed = [...new Set([...events, ...beats].map((event) => event.userId))].filter((id) => !names.has(id));
  if (unnamed.length) for (const row of await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, unnamed))) names.set(row.id, row.name);
  lanes.sort((a, b) => (b.badge ?? 0) - (a.badge ?? 0) || a.deaths - b.deaths || a.player.name.localeCompare(b.player.name));
  const answer: FeedReply = {
    series: reporting.map((row) => ({ number: row.number, name: row.name, game: row.game, gameId: row.gameId, events: tallies.find((tally) => tally.seriesId === row.id)?.events ?? 0 })),
    players: [...names.entries()]
      .filter(([id]) => memberRows.some((row) => row.id === id) || authorIds.includes(id))
      .map(([id, name]) => ({ id, name, last: last.get(id)?.toISOString() ?? null }))
      .sort((a, b) => (b.last ?? "").localeCompare(a.last ?? "") || a.name.localeCompare(b.name)),
    posts: reply,
    more,
    board: {
      fallen: events.filter((event) => countedDeath(event) && (!player || event.userId === player)).length,
      played: played.map((session) => ({ player: { id: session.userId, name: nameOf(session.userId) }, start: session.start.toISOString(), end: session.end.toISOString() })),
      deaths: events
        .filter((event) => countedDeath(event) && (!player || event.userId === player))
        .sort((x, y) => y.at.getTime() - x.at.getTime())
        .slice(0, 6)
        .flatMap((event) => (event.event.kind === "death" ? [{ key: event.id, player: { id: event.userId, name: nameOf(event.userId) }, series: seriesById.get(event.seriesId)?.number ?? 0, species: event.event.data.species, nickname: event.event.data.nickname, level: event.event.data.level, map: event.event.data.map, at: event.at.toISOString(), link: pcOf(event) }] : [])),
    },
    race: raceSeries ? { series: { number: raceSeries.number, name: raceSeries.name, game: raceSeries.game, gameId: raceSeries.gameId }, lanes } : null,
  };
  return c.json(answer);
});

feed.put("/posts/:key/reaction", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const input = await body(c.req.raw, reactionInput);
  if (!input) return c.json({ error: t(c).notReaction }, 400);
  const key = c.req.param("key");
  const [target] = await db.select({ seriesId: seriesEvent.seriesId, userId: seriesEvent.userId }).from(seriesEvent).where(eq(seriesEvent.id, key));
  const reporting = await reportingSeries(reader);
  if (!target || !reporting.some((row) => row.id === target.seriesId)) return c.json({ error: t(c).noPost }, 404);
  const rows = await db
    .select(feedColumns)
    .from(seriesEvent)
    .leftJoin(showdownBattle, eq(showdownBattle.eventId, seriesEvent.id))
    .where(and(eq(seriesEvent.seriesId, target.seriesId), eq(seriesEvent.userId, target.userId), inArray(seriesEvent.kind, FEED_KINDS)));
  const post = postsOf(rows.map(parsed).filter((event) => event !== null)).find((one) => one.key === key);
  if (!post) return c.json({ error: t(c).noPost }, 404);
  const ids = post.events.map((event) => event.id);
  write((tx) => {
    tx.delete(feedReaction)
      .where(and(eq(feedReaction.userId, reader.id), inArray(feedReaction.eventId, ids)))
      .run();
    if (input.glyph) tx.insert(feedReaction).values({ eventId: key, userId: reader.id, glyph: input.glyph }).run();
  });
  return c.json({ ok: true });
});

