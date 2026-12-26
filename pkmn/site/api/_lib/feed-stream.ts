import { createHash } from "node:crypto";
import { count, max } from "drizzle-orm";
import { db } from "./db.js";
import { feedReaction, playerState, seriesEvent } from "./schema.js";

const TICK_MS = 1_000;

export type Marks = { feed: string; progress: string };

type Listener = (marks: Marks | null) => void;

const listeners = new Set<Listener>();
let held: Marks | null = null;
let ticker: ReturnType<typeof setInterval> | null = null;
let reading = false;
let ending = false;

function hashOf(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("base64url").slice(0, 16);
}

async function marksOf(): Promise<Marks> {
  const [events] = await db
    .select({ rows: count(), made: max(seriesEvent.createdAt), struck: count(seriesEvent.uncountedAt), lastStruck: max(seriesEvent.uncountedAt) })
    .from(seriesEvent);
  const [reactions] = await db.select({ rows: count(), last: max(feedReaction.reactedAt) }).from(feedReaction);
  const [states] = await db.select({ rows: count(), last: max(playerState.syncedAt) }).from(playerState);
  return { feed: hashOf([events, reactions]), progress: hashOf(states) };
}

async function tick() {
  if (reading) return;
  reading = true;
  try {
    const next = await marksOf();
    if (held && next.feed === held.feed && next.progress === held.progress) return;
    held = next;
    for (const listener of listeners) listener(next);
  } catch (caught) {
    console.error("feed stream", caught);
  } finally {
    reading = false;
  }
}

export async function liveMarks(): Promise<Marks> {
  if (ticker && held) return held;
  held = await marksOf();
  return held;
}

export function onLiveChange(listener: Listener): () => void {
  listeners.add(listener);
  if (ending) listener(null);
  ticker ??= setInterval(() => void tick(), TICK_MS);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0 || !ticker) return;
    clearInterval(ticker);
    ticker = null;
  };
}

export function endStreams() {
  ending = true;
  for (const listener of listeners) listener(null);
}
