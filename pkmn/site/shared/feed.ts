import * as z from "zod";

export const FEED_KINDS = ["capture", "death", "shiny", "gym", "mega", "blackout"] as const;

export type FeedKind = (typeof FEED_KINDS)[number];

export const REACTIONS = ["🔥", "👏", "😂", "😭", "💀", "✨"] as const;

export type Reaction = (typeof REACTIONS)[number];

export const CAPTURE_GROUP_MS = 45 * 60 * 1000;

export const FEED_POSTS = 200;

export const FEED_POLL_MS = 30_000;

const text = z.string().trim().min(1).max(60);

export const captureData = z.object({ species: text, nickname: text, level: z.int().min(1).max(100), map: text, pc: z.int().min(1).nullable() });

export const deathData = z.object({ species: text, nickname: text, level: z.int().min(1).max(100), foe: text, map: text });

export const shinyData = z.object({ species: text, map: text });

export const gymData = z.object({ badge: z.int().min(1).max(20), rewards: z.array(text).max(4), team: z.array(text).max(6) });

export const megaData = z.object({ stone: text, species: text, owned: z.boolean(), map: text });

export const blackoutData = z.object({ where: text, party: z.array(text).max(6) });

export const feedEvent = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("capture"), data: captureData }),
  z.object({ kind: z.literal("death"), data: deathData }),
  z.object({ kind: z.literal("shiny"), data: shinyData }),
  z.object({ kind: z.literal("gym"), data: gymData }),
  z.object({ kind: z.literal("mega"), data: megaData }),
  z.object({ kind: z.literal("blackout"), data: blackoutData }),
]);

export type FeedEvent = z.infer<typeof feedEvent>;

export type CaptureData = z.infer<typeof captureData>;

const feedSeries = z.object({ number: z.int(), name: z.string() });

const feedPlayer = z.object({ id: z.string(), name: z.string() });

export const feedPost = z.object({
  key: z.string(),
  series: feedSeries,
  player: feedPlayer,
  at: z.string(),
  event: feedEvent,
  also: z.array(captureData),
  nth: z.int().nullable(),
  reactions: z.array(z.object({ glyph: z.enum(REACTIONS), count: z.int() })),
  mine: z.enum(REACTIONS).nullable(),
  by: z.array(z.string()),
});

export type FeedPost = z.infer<typeof feedPost>;

export const feedReply = z.object({
  shown: z.boolean(),
  series: z.array(feedSeries),
  players: z.array(feedPlayer.extend({ last: z.string().nullable() })),
  posts: z.array(feedPost),
  you: z.object({ series: z.string(), badge: z.int().nullable(), caught: z.int(), deaths: z.int(), reactions: z.int() }).nullable(),
  graves: z.array(feedPlayer.extend({ deaths: z.int() })),
  shinies: z.array(z.object({ player: feedPlayer, species: z.string() })),
});

export type FeedReply = z.infer<typeof feedReply>;

export const reactionInput = z.object({ glyph: z.enum(REACTIONS).nullable() });

export type StoredEvent = { id: string; seriesId: string; userId: string; at: Date; event: FeedEvent };

export type GroupedPost = { key: string; seriesId: string; userId: string; at: Date; events: StoredEvent[]; nth: number | null };

function inOrder(a: StoredEvent, b: StoredEvent): number {
  return a.at.getTime() - b.at.getTime() || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function postsOf(events: readonly StoredEvent[]): GroupedPost[] {
  const runs = new Map<string, StoredEvent[]>();
  for (const event of events) {
    const run = `${event.seriesId} ${event.userId}`;
    runs.set(run, [...(runs.get(run) ?? []), event]);
  }
  const posts: GroupedPost[] = [];
  for (const run of runs.values()) {
    const counts: Partial<Record<FeedKind, number>> = {};
    let open: GroupedPost | null = null;
    for (const event of run.toSorted(inOrder)) {
      const kind = event.event.kind;
      const last = open?.events.at(-1);
      if (kind === "capture" && open && last && event.at.getTime() - last.at.getTime() <= CAPTURE_GROUP_MS) {
        open.events.push(event);
        open.at = event.at;
        continue;
      }
      const nth = kind === "death" || kind === "shiny" || kind === "blackout" ? (counts[kind] = (counts[kind] ?? 0) + 1) : null;
      const post: GroupedPost = { key: event.id, seriesId: event.seriesId, userId: event.userId, at: event.at, events: [event], nth };
      posts.push(post);
      open = kind === "capture" ? post : null;
    }
  }
  return posts.sort((a, b) => b.at.getTime() - a.at.getTime() || (a.key < b.key ? 1 : a.key > b.key ? -1 : 0));
}
