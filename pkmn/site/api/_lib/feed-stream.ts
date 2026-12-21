import { createHash } from "node:crypto";
import { count, max } from "drizzle-orm";
import { db } from "./db.js";
import { feedReaction, seriesEvent } from "./schema.js";

const TICK_MS = 2_000;

type Listener = (mark: string) => void;

const listeners = new Set<Listener>();
let held = "";
let ticker: ReturnType<typeof setInterval> | null = null;
let reading = false;

async function markOf(): Promise<string> {
  const [events] = await db
    .select({ rows: count(), made: max(seriesEvent.createdAt), struck: count(seriesEvent.uncountedAt), lastStruck: max(seriesEvent.uncountedAt) })
    .from(seriesEvent);
  const [reactions] = await db.select({ rows: count(), last: max(feedReaction.reactedAt) }).from(feedReaction);
  return createHash("sha256")
    .update(JSON.stringify([events, reactions]))
    .digest("base64url")
    .slice(0, 16);
}

async function tick() {
  if (reading) return;
  reading = true;
  try {
    const next = await markOf();
    if (next === held) return;
    held = next;
    for (const listener of listeners) listener(next);
  } catch (caught) {
    console.error("feed stream", caught);
  } finally {
    reading = false;
  }
}

export async function feedMark(): Promise<string> {
  if (ticker && held) return held;
  held = await markOf();
  return held;
}

export function onFeedChange(listener: Listener): () => void {
  listeners.add(listener);
  ticker ??= setInterval(() => void tick(), TICK_MS);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0 || !ticker) return;
    clearInterval(ticker);
    ticker = null;
  };
}
