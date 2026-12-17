import * as z from "zod";
import { gameItem } from "./items.js";

export const TOURNAMENT_PC_KIND = "tournamentPc";

export const UNFINISHED_KIND = "unfinished";

export const RESET_KIND = "reset";

export const CREDITS_KIND = "credits";

const SAVED_KINDS = ["capture", "death", "shiny", "gym", "mega", "blackout", "wipe", "revive", "giftItem", "giftPokemon", TOURNAMENT_PC_KIND, RESET_KIND] as const;

export const FEED_KINDS = [...SAVED_KINDS, CREDITS_KIND, UNFINISHED_KIND] as const;

export type FeedKind = (typeof FEED_KINDS)[number];

export const TRAINER_KIND = "trainer";

export const RUN_KINDS = [TRAINER_KIND, "arma", "league", CREDITS_KIND] as const;

export const EVENT_KINDS = [...SAVED_KINDS, ...RUN_KINDS, UNFINISHED_KIND] as const;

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

export const blackoutData = z.object({ where: text, party: z.array(text).max(6), league: z.literal(true).optional() });

export const wipeData = z.object({ map: text, party: z.array(text).max(6) });

const action = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);

export const reviveData = z.object({ action, species: text, nickname: text, level: z.int().min(1).max(100) });

export const giftItemData = z.object({ action, item: text, name: text, count: z.int().min(1).max(99) });

export const giftPokemonData = z.object({ action, species: text, nickname: text, level: z.int().min(1).max(100), shiny: z.boolean(), pc: z.boolean() });

export const tournamentPcData = z.object({ living: z.int().min(0) });

export const resetData = z.object({});

export const BATTLE_ENDINGS = ["won", "lost", "fled", "caught", "drawn", "aborted"] as const;

export type BattleEnding = (typeof BATTLE_ENDINGS)[number];

export const unfinishedData = z.object({
  map: text,
  battle: z.enum(["wild", "trainer"]),
  foes: z.array(text).min(1).max(2),
  ended: z.enum(BATTLE_ENDINGS).optional(),
  party: z.array(z.object({ species: text, nickname: text, level: z.int().min(1).max(100), hp: z.int().min(0), most: z.int().min(1) })).max(6),
});

const gameFeedEvent = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("capture"), data: captureData }),
  z.object({ kind: z.literal("death"), data: deathData }),
  z.object({ kind: z.literal("shiny"), data: shinyData }),
  z.object({ kind: z.literal("gym"), data: gymData }),
  z.object({ kind: z.literal("mega"), data: megaData }),
  z.object({ kind: z.literal("blackout"), data: blackoutData }),
  z.object({ kind: z.literal("wipe"), data: wipeData }),
  z.object({ kind: z.literal("revive"), data: reviveData }),
  z.object({ kind: z.literal("giftItem"), data: giftItemData }),
  z.object({ kind: z.literal("giftPokemon"), data: giftPokemonData }),
]);

export const creditsData = z.object({ team: z.array(text).max(6) });

export const feedEvent = z.discriminatedUnion("kind", [
  ...gameFeedEvent.options,
  z.object({ kind: z.literal(CREDITS_KIND), data: creditsData }),
  z.object({ kind: z.literal(TOURNAMENT_PC_KIND), data: tournamentPcData }),
  z.object({ kind: z.literal(RESET_KIND), data: resetData }),
  z.object({ kind: z.literal(UNFINISHED_KIND), data: unfinishedData.omit({ party: true }) }),
]);

export type FeedEvent = z.infer<typeof feedEvent>;

export const trainerData = z.object({ type: z.string().regex(/^[A-Za-z0-9_]{1,40}$/), name: text, party: z.int().min(0), map: text, mapId: z.int().min(1).optional(), eventId: z.int().min(1).optional() });

export const armaData = z.object({ team: z.array(text).max(6) });

export const leagueData = z.object({ fight: z.int().min(1).max(8), block: z.union([z.literal(1), z.literal(2)]), won: z.boolean(), map: text });

export const seriesEventOf = z.discriminatedUnion("kind", [
  ...gameFeedEvent.options,
  z.object({ kind: z.literal(TRAINER_KIND), data: trainerData }),
  z.object({ kind: z.literal("arma"), data: armaData }),
  z.object({ kind: z.literal("league"), data: leagueData }),
  z.object({ kind: z.literal(CREDITS_KIND), data: creditsData }),
  z.object({ kind: z.literal(UNFINISHED_KIND), data: unfinishedData }),
]);

export function actionOf(event: SeriesEventOf | FeedEvent): string | null {
  return event.kind === "revive" || event.kind === "giftItem" || event.kind === "giftPokemon" ? event.data.action : null;
}

export type SeriesEventOf = z.infer<typeof seriesEventOf>;

export type TournamentPcData = z.infer<typeof tournamentPcData>;

export type ResetData = z.infer<typeof resetData>;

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
  uncounted: z.boolean(),
  correction: z.object({ by: z.string() }).nullable(),
  admin: z.string().nullable(),
  item: gameItem.nullable(),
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

export type Uncounted = { by: string | null; at: Date };

export type StoredEvent = { id: string; seriesId: string; userId: string; at: Date; event: FeedEvent; uncounted: Uncounted | null };

export type GroupedPost = { key: string; seriesId: string; userId: string; at: Date; events: StoredEvent[]; nth: number | null; correction: { by: string | null } | null };

export const CORRECTION_SUFFIX = ":uncounted";

export function countedDeath(event: StoredEvent): boolean {
  return event.event.kind === "death" && event.uncounted === null;
}

export function deathCounts(events: readonly StoredEvent[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const event of events) if (countedDeath(event)) counts.set(event.userId, (counts.get(event.userId) ?? 0) + 1);
  return counts;
}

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
      const numbered = kind === "shiny" || kind === "blackout" || kind === TOURNAMENT_PC_KIND || countedDeath(event);
      const nth = numbered ? (counts[kind] = (counts[kind] ?? 0) + 1) : null;
      const post: GroupedPost = { key: event.id, seriesId: event.seriesId, userId: event.userId, at: event.at, events: [event], nth, correction: null };
      posts.push(post);
      if (kind === "death" && event.uncounted)
        posts.push({ key: `${event.id}${CORRECTION_SUFFIX}`, seriesId: event.seriesId, userId: event.userId, at: event.uncounted.at, events: [event], nth: null, correction: { by: event.uncounted.by } });
      open = kind === "capture" ? post : null;
    }
  }
  return posts.sort((a, b) => b.at.getTime() - a.at.getTime() || (a.key < b.key ? 1 : a.key > b.key ? -1 : 0));
}

export const adminDeaths = z.object({
  series: z.object({ id: z.string(), number: z.int(), name: z.string() }),
  player: feedPlayer,
  counted: z.int(),
  deaths: z.array(
    z.object({
      id: z.string(),
      at: z.string(),
      data: deathData,
      uncounted: z.object({ by: z.string(), at: z.string() }).nullable(),
    }),
  ),
});

export type AdminDeaths = z.infer<typeof adminDeaths>;
