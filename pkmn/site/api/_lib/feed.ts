import { and, desc, eq, inArray, or } from "drizzle-orm";
import { Hono } from "hono";
import { actionOf, countedDeath, deathCounts, FEED_KINDS, FEED_POSTS, feedEvent, type FeedEvent, type FeedPost, type FeedReply, type GroupedPost, postsOf, REACTIONS, type Reaction, reactionInput, type StoredEvent } from "../../shared/feed.js";
import { body } from "./body.js";
import { db, write } from "./db.js";
import { says } from "./i18n.js";
import { feedReaction, gameAction, series, seriesEvent, seriesPlayer, user } from "./schema.js";
import { seriesShown, type Viewer, viewer } from "./series-data.js";

const t = says({
  en: {
    signIn: "Sign in first",
    notReaction: "Not a reaction",
    noPost: "No such post",
  },
  es: {
    signIn: "Inicia sesión primero",
    notReaction: "No es una reacción",
    noPost: "Esa publicación no existe",
  },
});

export const feed = new Hono();

type FeedSeries = { id: string; number: number; name: string; hidden: boolean };

async function reportingSeries(reader: Viewer): Promise<FeedSeries[]> {
  const rows = await db
    .selectDistinct({ id: series.id, number: series.number, name: series.name, hidden: series.hidden })
    .from(series)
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

type EventRow = { id: string; seriesId: string; userId: string; kind: string; at: Date; data: unknown; uncountedBy: string | null; uncountedAt: Date | null };

export function parsed(row: EventRow): StoredEvent | null {
  const event = feedEvent.safeParse({ kind: row.kind, data: row.data });
  const uncounted = row.uncountedAt ? { by: row.uncountedBy, at: row.uncountedAt } : null;
  return event.success ? { id: row.id, seriesId: row.seriesId, userId: row.userId, at: row.at, event: event.data, uncounted } : null;
}

async function eventsOf(seriesIds: string[]): Promise<StoredEvent[]> {
  if (seriesIds.length === 0) return [];
  const rows = await db
    .select(eventColumns)
    .from(seriesEvent)
    .where(and(inArray(seriesEvent.seriesId, seriesIds), inArray(seriesEvent.kind, FEED_KINDS)));
  return rows.map(parsed).filter((event) => event !== null);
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

feed.get("/", async (c) => {
  c.header("cache-control", "private, no-store");
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const reporting = await reportingSeries(reader);
  const wanted = Number(c.req.query("series"));
  const player = c.req.query("player") ?? null;
  const picked = reporting.filter((row) => !Number.isInteger(wanted) || wanted <= 0 || row.number === wanted);
  const seriesById = new Map(reporting.map((row) => [row.id, row]));
  const events = await eventsOf(picked.map((row) => row.id));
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
  const all = postsOf(events);
  const last = new Map<string, Date>();
  for (const post of all) if (!post.correction && !last.has(post.userId)) last.set(post.userId, post.at);
  const posts = all.filter((post) => !player || post.userId === player).slice(0, FEED_POSTS);
  const shownEvents = posts.flatMap((post) => post.events.map((event) => event.id));
  const ownEvents = events.filter((event) => event.userId === reader.id).map((event) => event.id);
  const reacted = [...new Set([...shownEvents, ...ownEvents])];
  const reactionRows = reacted.length
    ? await db
        .select({ eventId: feedReaction.eventId, userId: feedReaction.userId, glyph: feedReaction.glyph, reactedAt: feedReaction.reactedAt })
        .from(feedReaction)
        .where(inArray(feedReaction.eventId, reacted))
    : [];
  const byEvent = new Map<string, HeldReaction[]>();
  for (const row of reactionRows) byEvent.set(row.eventId, [...(byEvent.get(row.eventId) ?? []), row]);
  const correctors = posts.flatMap((post) => (post.correction?.by ? [post.correction.by] : []));
  const taken = posts.flatMap((post) => post.events.flatMap((event) => actionOf(event.event) ?? []));
  const actorRows = taken.length ? await db.select({ id: gameAction.id, by: gameAction.queuedBy, gift: gameAction.gift }).from(gameAction).where(inArray(gameAction.id, taken)) : [];
  const actors = new Map(actorRows.flatMap((row) => (row.by ? [[row.id, row.by] as const] : [])));
  const items = new Map(actorRows.flatMap((row) => (row.gift?.kind === "giftItem" ? [[row.id, row.gift.item] as const] : [])));
  const reactorIds = [...new Set([...reactionRows.map((row) => row.userId), ...correctors, ...actors.values()])].filter((id) => !names.has(id));
  if (reactorIds.length) for (const row of await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, reactorIds))) names.set(row.id, row.name);
  const nameOf = (id: string) => names.get(id) ?? "?";
  const reply: FeedPost[] = posts.map((post) => {
    const [first, ...rest] = post.events.toReversed();
    const held = post.correction ? [] : reactionsOf(post, byEvent);
    const counts = new Map<Reaction, number>();
    for (const one of held) counts.set(one.glyph, (counts.get(one.glyph) ?? 0) + 1);
    const home = seriesById.get(post.seriesId);
    const action = actionOf(first.event);
    return {
      key: post.key,
      series: { number: home?.number ?? 0, name: home?.name ?? "" },
      player: { id: post.userId, name: nameOf(post.userId) },
      at: post.at.toISOString(),
      event: first.event,
      also: rest.flatMap((event) => (event.event.kind === "capture" ? [event.event.data] : [])),
      nth: post.nth,
      reactions: REACTIONS.filter((glyph) => counts.has(glyph))
        .map((glyph) => ({ glyph, count: counts.get(glyph) ?? 0 }))
        .sort((a, b) => b.count - a.count),
      mine: held.find((one) => one.userId === reader.id)?.glyph ?? null,
      by: held.filter((one) => one.userId !== reader.id).map((one) => nameOf(one.userId)),
      uncounted: first.event.kind === "death" && first.uncounted !== null,
      correction: post.correction ? { by: post.correction.by ? nameOf(post.correction.by) : "?" } : null,
      admin: action === null ? null : nameOf(actors.get(action) ?? ""),
      item: (action !== null && items.get(action)) || null,
    };
  });
  const own = events.filter((event) => event.userId === reader.id);
  const newest = own.toSorted((a, b) => b.at.getTime() - a.at.getTime())[0];
  const badges = own.flatMap((event) => (event.event.kind === "gym" && event.seriesId === newest?.seriesId ? [event.event.data.badge] : []));
  const ownPosts = all.filter((post) => post.userId === reader.id && !post.correction);
  const received = ownPosts.reduce((sum, post) => sum + reactionsOf(post, byEvent).length, 0);
  const deaths = deathCounts(events);
  const answer: FeedReply = {
    shown: reporting.some((row) => !row.hidden),
    series: reporting.map((row) => ({ number: row.number, name: row.name })),
    players: [...names.entries()]
      .filter(([id]) => memberRows.some((row) => row.id === id) || authorIds.includes(id))
      .map(([id, name]) => ({ id, name, last: last.get(id)?.toISOString() ?? null }))
      .sort((a, b) => (b.last ?? "").localeCompare(a.last ?? "") || a.name.localeCompare(b.name)),
    posts: reply,
    you: newest
      ? {
          series: seriesById.get(newest.seriesId)?.name ?? "",
          badge: badges.length ? Math.max(...badges) : null,
          caught: own.filter((event) => event.event.kind === "capture").length,
          deaths: own.filter(countedDeath).length,
          reactions: received,
        }
      : null,
    graves: [...deaths.entries()]
      .map(([id, count]) => ({ id, name: nameOf(id), deaths: count }))
      .sort((a, b) => b.deaths - a.deaths || a.name.localeCompare(b.name))
      .slice(0, 3),
    shinies: events
      .filter((event): event is StoredEvent & { event: Extract<FeedEvent, { kind: "shiny" }> } => event.event.kind === "shiny")
      .sort((a, b) => b.at.getTime() - a.at.getTime())
      .slice(0, 3)
      .map((event) => ({ player: { id: event.userId, name: nameOf(event.userId) }, species: event.event.data.species })),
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
    .select(eventColumns)
    .from(seriesEvent)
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

