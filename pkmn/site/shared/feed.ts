import * as z from "zod";
import { gameItem } from "./items.js";

export const TOURNAMENT_PC_KIND = "tournamentPc";

export const UNFINISHED_KIND = "unfinished";

export const RESET_KIND = "reset";

export const CREDITS_KIND = "credits";

export const EVOLUTION_KIND = "evolution";

export const CHOICE_KIND = "choice";

export const HATCH_KIND = "hatch";

export const TRADE_KIND = "trade";

export const RECEIVED_KIND = "received";

const SAVED_KINDS = ["capture", "death", "shiny", "gym", "mega", EVOLUTION_KIND, HATCH_KIND, CHOICE_KIND, TRADE_KIND, RECEIVED_KIND, "blackout", "wipe", "revive", "giftItem", "giftPokemon", "giftEgg", TOURNAMENT_PC_KIND, RESET_KIND] as const;

export const FEED_KINDS = [...SAVED_KINDS, CREDITS_KIND, UNFINISHED_KIND] as const;

export type FeedKind = (typeof FEED_KINDS)[number];

export const TRAINER_KIND = "trainer";

export const RUN_KINDS = [TRAINER_KIND, "arma", "league", CREDITS_KIND] as const;

export const EVENT_KINDS = [...SAVED_KINDS, ...RUN_KINDS, UNFINISHED_KIND] as const;

export const REACTIONS = ["🔥", "👏", "😂", "😭", "💀", "✨"] as const;

export type Reaction = (typeof REACTIONS)[number];

export const GROUP_MS = 45 * 60 * 1000;
export const SHINY_MATCH_MS = 10 * 60 * 1000;

export const FEED_PAGE = 12;

export const SESSION_GAP_MS = 2 * 60 * 60 * 1000;

export const FEED_STREAM = "/feed/stream";

const text = z.string().trim().min(1).max(60);

const personalId = z.int().min(0).max(0xffffffff).optional();

const personalIds = z.array(z.int().min(0).max(0xffffffff)).max(6).optional();

export const captureData = z.object({ species: text, nickname: text, level: z.int().min(1).max(100), map: text, pc: z.int().min(1).nullable(), personalId });

export const deathData = z.object({ species: text, nickname: text, level: z.int().min(1).max(100), foe: text, map: text, personalId });

export const shinyData = z.object({ species: text, map: text, hatched: z.literal(true).optional(), another: z.literal(true).optional(), personalId });

const fightCount = z.int().min(0).max(10_000);

export const fighter = z.object({ species: text, nickname: text, personalId, turns: fightCount, kos: fightCount, fainted: z.boolean() });

export type Fighter = z.infer<typeof fighter>;

export const fight = z.object({ turns: fightCount, team: z.array(fighter).max(6) });

export type Fight = z.infer<typeof fight>;

export const foe = z.object({ species: z.string(), level: z.int(), shiny: z.boolean(), fainted: z.boolean(), finisher: z.boolean() });

export type Foe = z.infer<typeof foe>;

export const gymData = z.object({ badge: z.int().min(1).max(20), rewards: z.array(text).max(4), team: z.array(text).max(6), teamIds: personalIds, fight: fight.optional() });

export const megaData = z.object({ stone: text, species: text, owned: z.boolean(), map: text });

export const evolutionData = z.object({ species: text, from: text, nickname: text, level: z.int().min(1).max(100), map: text, personalId });

export const hatchData = z.object({ species: text, nickname: text, level: z.int().min(1).max(100), map: text, another: z.literal(true).optional(), personalId });

export const CHOICE_PLACES = ["starter", "prison"] as const;

export type ChoicePlace = (typeof CHOICE_PLACES)[number];

export const choiceData = z.object({
  place: z.enum(CHOICE_PLACES),
  options: z.array(text).min(2).max(3),
  chosen: z.int().min(0).max(2),
  nickname: text,
  level: z.int().min(1).max(100),
  map: text,
  personalId,
});

export const tradeData = z.object({
  species: text,
  nickname: text,
  level: z.int().min(1).max(100),
  shiny: z.literal(true).optional(),
  gave: z.object({ species: text, nickname: text, level: z.int().min(1).max(100), shiny: z.literal(true).optional() }),
  trader: text.optional(),
  map: text,
  personalId,
});

export const receivedData = z.object({
  species: text,
  nickname: text,
  level: z.int().min(1).max(100),
  shiny: z.literal(true).optional(),
  fossil: z.literal(true).optional(),
  map: text,
  personalId,
});

export type TradeData = z.infer<typeof tradeData>;

export const blackoutData = z.object({ where: text, party: z.array(text).max(6), partyIds: personalIds, league: z.literal(true).optional(), gym: z.int().min(1).max(20).optional(), fight: fight.optional() });

export const wipeData = z.object({ map: text, party: z.array(text).max(6), partyIds: personalIds });

const action = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);

export const reviveData = z.object({ action, species: text, nickname: text, level: z.int().min(1).max(100), personalId });

export const giftItemData = z.object({ action, item: text, name: text, count: z.int().min(1).max(99) });

export const giftPokemonData = z.object({ action, species: text, nickname: text, level: z.int().min(1).max(100), shiny: z.boolean(), pc: z.boolean(), personalId });

export const giftEggData = z.object({ action });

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
  z.object({ kind: z.literal(EVOLUTION_KIND), data: evolutionData }),
  z.object({ kind: z.literal(HATCH_KIND), data: hatchData }),
  z.object({ kind: z.literal(CHOICE_KIND), data: choiceData }),
  z.object({ kind: z.literal(TRADE_KIND), data: tradeData }),
  z.object({ kind: z.literal(RECEIVED_KIND), data: receivedData }),
  z.object({ kind: z.literal("blackout"), data: blackoutData }),
  z.object({ kind: z.literal("wipe"), data: wipeData }),
  z.object({ kind: z.literal("revive"), data: reviveData }),
  z.object({ kind: z.literal("giftItem"), data: giftItemData }),
  z.object({ kind: z.literal("giftPokemon"), data: giftPokemonData }),
  z.object({ kind: z.literal("giftEgg"), data: giftEggData }),
]);

export const creditsData = z.object({ team: z.array(text).max(6), teamIds: personalIds });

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
  return event.kind === "revive" || event.kind === "giftItem" || event.kind === "giftPokemon" || event.kind === "giftEgg" ? event.data.action : null;
}

export type SeriesEventOf = z.infer<typeof seriesEventOf>;

export type TournamentPcData = z.infer<typeof tournamentPcData>;

export type ResetData = z.infer<typeof resetData>;

export type CaptureData = z.infer<typeof captureData>;

const feedSeries = z.object({ number: z.int(), name: z.string(), game: z.string().nullable(), gameId: z.string().nullable() });

const feedPlayer = z.object({ id: z.string(), name: z.string() });

export const pcLink = z.object({ milestone: z.string().nullable(), pid: z.int().nullable() });

export type PcLink = z.infer<typeof pcLink>;

export const feedPost = z.object({
  key: z.string(),
  session: z.string(),
  series: feedSeries,
  player: feedPlayer,
  at: z.string(),
  event: feedEvent,
  also: z.array(captureData.extend({ link: pcLink })),
  evolutions: z.array(evolutionData.extend({ link: pcLink })),
  fallen: z.array(deathData.extend({ link: pcLink, uncounted: z.boolean() })),
  link: pcLink.nullable(),
  team: z.array(pcLink),
  mon: z.object({ nickname: z.string(), level: z.int(), pc: z.int().nullable() }).nullable(),
  replay: z.string().nullable(),
  rival: z.object({ name: z.string().nullable(), team: z.array(foe) }).nullable(),
  nth: z.int().nullable(),
  reactions: z.array(z.object({ glyph: z.enum(REACTIONS), count: z.int(), names: z.array(z.string().nullable()) })),
  mine: z.enum(REACTIONS).nullable(),
  uncounted: z.boolean(),
  correction: z.object({ by: z.string() }).nullable(),
  admin: z.string().nullable(),
  reason: z.string().nullable(),
  item: gameItem.nullable(),
});

export type FeedPost = z.infer<typeof feedPost>;

export const feedReply = z.object({
  series: z.array(feedSeries.extend({ events: z.int() })),
  players: z.array(feedPlayer.extend({ last: z.string().nullable() })),
  posts: z.array(feedPost),
  more: z.boolean(),
  race: z
    .object({
      series: feedSeries,
      lanes: z.array(
        z.object({
          player: feedPlayer,
          badge: z.int().nullable(),
          deaths: z.int(),
          caught: z.int(),
        }),
      ),
    })
    .nullable(),
  board: z.object({
    fallen: z.int(),
    deaths: z.array(z.object({ key: z.string(), player: feedPlayer, series: z.int(), species: z.string(), nickname: z.string(), level: z.int(), map: z.string(), at: z.string(), link: pcLink })),
    played: z.array(z.object({ player: feedPlayer, start: z.string(), end: z.string() })),
  }),
});

export type FeedReply = z.infer<typeof feedReply>;

export type FeedCursor = { at: number; key: string };

const CURSOR = /^(\d{1,15})~(.{1,200})$/;

export const feedCursor = z
  .string()
  .regex(CURSOR)
  .transform((text): FeedCursor => {
    const [, at, key] = CURSOR.exec(text)!;
    return { at: Number(at), key: key! };
  });

export function cursorOf(post: { at: string | Date; key: string }): string {
  return `${new Date(post.at).getTime()}~${post.key}`;
}

export function olderThan(post: { at: Date; key: string }, cursor: FeedCursor): boolean {
  const at = post.at.getTime();
  return at < cursor.at || (at === cursor.at && post.key < cursor.key);
}

export const reactionInput = z.object({ glyph: z.enum(REACTIONS).nullable() });

export type Uncounted = { by: string | null; at: Date };

export type StoredEvent = { id: string; seriesId: string; userId: string; at: Date; event: FeedEvent; uncounted: Uncounted | null; battle: string | null };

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

function joinBattle(post: GroupedPost, event: StoredEvent, nth: number | null): void {
  const lost = post.events.some((held) => held.event.kind === "blackout");
  if (lost) post.events.unshift(event);
  else post.events.push(event);
  if (!lost) post.nth = event.event.kind === "blackout" ? nth : (nth ?? post.nth);
  post.at = event.at;
}

function monKey(event: StoredEvent, personalId: number): string {
  return `${event.seriesId} ${event.userId} ${personalId}`;
}

export function tradedShinies(events: readonly StoredEvent[]): Map<string, string> {
  const trades = new Map(events.flatMap((event) => (event.event.kind === TRADE_KIND && event.event.data.personalId !== undefined ? [[monKey(event, event.event.data.personalId), event.id] as const] : [])));
  return new Map(
    events.flatMap((event) => {
      if (event.event.kind !== "shiny" || event.event.data.personalId === undefined) return [];
      const trade = trades.get(monKey(event, event.event.data.personalId));
      return trade === undefined ? [] : [[event.id, trade] as const];
    }),
  );
}

export function postsOf(events: readonly StoredEvent[]): GroupedPost[] {
  const runs = new Map<string, StoredEvent[]>();
  for (const event of events) {
    const run = `${event.seriesId} ${event.userId}`;
    runs.set(run, [...(runs.get(run) ?? []), event]);
  }
  const posts: GroupedPost[] = [];
  const traded = tradedShinies(events);
  const tradeShiny = new Map<string, number>();
  for (const run of runs.values()) {
    const counts: Partial<Record<FeedKind, number>> = {};
    const chosen = new Set(run.flatMap((event) => (event.event.kind === CHOICE_KIND && event.event.data.personalId !== undefined ? [event.event.data.personalId] : [])));
    const battles = new Map<string, GroupedPost>();
    let open: GroupedPost | undefined;
    for (const event of run.toSorted(inOrder)) {
      const kind = event.event.kind;
      if (kind === "capture" && event.event.data.personalId !== undefined && chosen.has(event.event.data.personalId)) continue;
      const trade = traded.get(event.id);
      if (trade !== undefined) {
        counts.shiny = (counts.shiny ?? 0) + 1;
        tradeShiny.set(trade, counts.shiny);
        continue;
      }
      const last: StoredEvent | undefined = open?.events.at(-1);
      if (open && last && last.event.kind === kind && event.at.getTime() - last.at.getTime() <= GROUP_MS) {
        open.events.push(event);
        open.at = event.at;
        continue;
      }
      const numbered = kind === "shiny" || kind === "blackout" || kind === TOURNAMENT_PC_KIND || countedDeath(event);
      const nth = numbered ? (counts[kind] = (counts[kind] ?? 0) + 1) : null;
      const battle = kind === "death" || kind === "blackout" ? event.battle : null;
      const fought = battle === null ? undefined : battles.get(battle);
      const post: GroupedPost = fought ?? { key: event.id, seriesId: event.seriesId, userId: event.userId, at: event.at, events: [event], nth, correction: null };
      if (fought) joinBattle(fought, event, nth);
      else posts.push(post);
      if (battle !== null) battles.set(battle, post);
      if (kind === "death" && event.uncounted)
        posts.push({ key: `${event.id}${CORRECTION_SUFFIX}`, seriesId: event.seriesId, userId: event.userId, at: event.uncounted.at, events: [event], nth: null, correction: { by: event.uncounted.by } });
      open = kind === "capture" || kind === EVOLUTION_KIND ? post : undefined;
    }
  }
  for (const post of posts) post.nth = tradeShiny.get(post.key) ?? post.nth;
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

export type FeedSession = { key: string; posts: GroupedPost[] };

export function sessionsOf(posts: readonly GroupedPost[]): FeedSession[] {
  const open = new Map<string, FeedSession>();
  const sessions: FeedSession[] = [];
  for (const post of posts.toReversed()) {
    const admin = post.correction !== null || post.events.some((event) => actionOf(event.event) !== null);
    const run = `${post.seriesId} ${post.userId}`;
    const held = admin ? undefined : open.get(run);
    const last = held?.posts.at(-1);
    if (held && last && post.at.getTime() - last.at.getTime() <= SESSION_GAP_MS) {
      held.posts.push(post);
      continue;
    }
    const session: FeedSession = { key: post.key, posts: [post] };
    sessions.push(session);
    if (!admin) open.set(run, session);
  }
  for (const session of sessions) session.posts.reverse();
  return sessions.sort((a, b) => b.posts[0]!.at.getTime() - a.posts[0]!.at.getTime() || (a.posts[0]!.key < b.posts[0]!.key ? 1 : -1));
}
