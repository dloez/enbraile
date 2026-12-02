import { createHash } from "node:crypto";
import { db } from "./db.ts";
import { musicLyrics } from "./music.ts";
import type { Track } from "./session.ts";
import { align, timerVersion, whenReady } from "./timer.ts";

export type LyricLine = { ms: number | null; text: string };
export type Lyrics = { synced: boolean; lines: LyricLine[]; source: string; byEar?: boolean; timing?: boolean };
type Timing = { times: string; aligner: number; matched: number; anchored: number };

type LrcLib = { trackName: string; artistName: string; duration: number; instrumental: boolean; plainLyrics: string | null; syncedLyrics: string | null };

const CACHE_SIZE = 300;
const DURATION_SLACK_S = 8;
const ALIGN_MAX_MS = 12 * 60_000;
const GOOD_MATCHED = 0.6;
const GOOD_ANCHORED = 0.6;
const cache = new Map<string, Promise<Lyrics | null>>();
const timing = new Set<string>();
const unheard = new Map<string, { track: Track; plain: Lyrics }>();
const watchers = new Set<(query: string, lyrics: Lyrics | null) => void>();

db.exec("CREATE TABLE IF NOT EXISTS lyric_timing (video_id TEXT NOT NULL, lyrics_hash TEXT NOT NULL, times TEXT NOT NULL, aligner INTEGER NOT NULL, matched REAL NOT NULL, anchored REAL NOT NULL, timed_at INTEGER NOT NULL, PRIMARY KEY (video_id, lyrics_hash))");
const readTiming = db.prepare("SELECT times, aligner, matched, anchored FROM lyric_timing WHERE video_id = ? AND lyrics_hash = ?");
const writeTiming = db.prepare("INSERT OR REPLACE INTO lyric_timing (video_id, lyrics_hash, times, aligner, matched, anchored, timed_at) VALUES (?, ?, ?, ?, ?, ?, ?)");

const NOISE = /\s*[([](?:official|lyric|lyrics|audio|video|visualizer|music video|hd|hq|4k|remaster(?:ed)?|feat\.?|ft\.?|featuring|con|with|prod\.?)\b[^)\]]*[)\]]/gi;

function cleanTitle(title: string, artist: string | null): string {
  const bare = title.replace(NOISE, "").trim();
  const dash = bare.split(/\s+[-–—]\s+/);
  if (dash.length === 2 && artist && dash[0]!.toLowerCase().includes(artist.toLowerCase().split(/[,&]/)[0]!.trim())) return dash[1]!.trim();
  return bare;
}

function firstArtist(track: Track): string | null {
  return track.artists?.[0]?.name ?? track.artist?.split(/\s*(?:,|&|\bfeat\.?|\bft\.?)\s*/i)[0]?.trim() ?? null;
}

function parseLrc(text: string): LyricLine[] {
  return text.split("\n").flatMap((line) => {
    const stamps = [...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    if (!stamps.length) return [];
    const words = line.replace(/\[[^\]]*\]/g, "").trim();
    return stamps.map((stamp) => ({ ms: Math.round((Number(stamp[1]) * 60 + Number(stamp[2])) * 1000), text: words }));
  }).sort((a, b) => a.ms! - b.ms!);
}

function plainLines(text: string): LyricLine[] {
  return text.replace(/\r/g, "").trim().split("\n").map((line) => ({ ms: null, text: line.trim() }));
}

function fromLrcLib(entry: LrcLib): Lyrics | null {
  if (entry.instrumental) return null;
  if (entry.syncedLyrics?.trim()) return { synced: true, lines: parseLrc(entry.syncedLyrics), source: "LRCLIB" };
  if (entry.plainLyrics?.trim()) return { synced: false, lines: plainLines(entry.plainLyrics), source: "LRCLIB" };
  return null;
}

async function lrclib(path: string): Promise<unknown> {
  const response = await fetch(`https://lrclib.net/api/${path}`, { headers: { "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(6_000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`lrclib ${response.status}`);
  return response.json();
}

async function fromLrcLibSearch(title: string, artist: string | null, durationS: number): Promise<Lyrics | null> {
  const query = new URLSearchParams({ track_name: title, ...(artist ? { artist_name: artist } : {}) });
  if (artist && durationS) {
    const exact = (await lrclib(`get?${new URLSearchParams({ ...Object.fromEntries(query), duration: String(durationS) })}`)) as LrcLib | null;
    const found = exact && fromLrcLib(exact);
    if (found?.synced) return found;
  }
  const hits = ((await lrclib(`search?${query}`)) as LrcLib[] | null) ?? [];
  const near = hits.filter((hit) => !durationS || Math.abs(hit.duration - durationS) <= DURATION_SLACK_S);
  const best = near.find((hit) => hit.syncedLyrics && !hit.instrumental) ?? near.find((hit) => hit.plainLyrics && !hit.instrumental);
  return best ? fromLrcLib(best) : null;
}

async function find(track: Track): Promise<[Lyrics | null, boolean]> {
  let failed = false;
  const artist = firstArtist(track);
  const title = cleanTitle(track.title, artist);
  const durationS = Math.round(track.durationMs / 1000);
  const synced = await fromLrcLibSearch(title, artist, durationS).catch((error: Error) => ((failed = true), console.error("lyrics lrclib", title, error.message), null));
  if (synced?.synced) return [synced, false];
  const videoId = (track.url ?? track.query).match(/[?&]v=([\w-]{11})/)?.[1];
  const plain = videoId ? await musicLyrics(videoId).catch((error: Error) => ((failed = true), console.error("lyrics music", videoId, error.message), null)) : null;
  return [plain ? { synced: false, lines: plainLines(plain.text), source: plain.source } : synced, failed];
}

export function watchLyrics(watcher: (query: string, lyrics: Lyrics | null) => void): () => void {
  watchers.add(watcher);
  return () => watchers.delete(watcher);
}

function settle(query: string, lyrics: Lyrics | null): void {
  cache.set(query, Promise.resolve(lyrics));
  for (const watcher of watchers) watcher(query, lyrics);
}

const good = (row: Timing) => row.matched >= GOOD_MATCHED && row.anchored >= GOOD_ANCHORED;

function timed(plain: Lyrics, row: Timing): Lyrics {
  const times = JSON.parse(row.times) as (number | null)[];
  return { synced: true, byEar: true, source: plain.source, lines: plain.lines.map((line, index) => ({ text: line.text, ms: line.text ? (times[index] ?? null) : null })) };
}

function timeByEar(track: Track, plain: Lyrics): Lyrics {
  const video = (track.url ?? track.query).match(/[?&]v=([\w-]{11})/)?.[1];
  if (!video || track.durationMs <= 0 || track.durationMs > ALIGN_MAX_MS) return plain;
  const texts = plain.lines.map((line) => line.text);
  const hash = createHash("sha1").update(texts.join("\n")).digest("hex");
  const row = readTiming.get(video, hash) as Timing | undefined;
  const current = timerVersion();
  const stale = !row || (current !== null && row.aligner < current);
  const answer = row && good(row) ? timed(plain, row) : plain;
  if (stale && current === null) unheard.set(track.query, { track, plain });
  if (!stale || current === null || timing.has(track.query)) return { ...answer, timing: timing.has(track.query) && !answer.synced };
  timing.add(track.query);
  const started = Date.now();
  align(video, texts).then(
    (result) => {
      const stored = { times: JSON.stringify(result.times), aligner: result.timer, matched: result.matched, anchored: result.anchored };
      writeTiming.run(video, hash, stored.times, stored.aligner, stored.matched, stored.anchored, Date.now());
      console.log("lyrics timed", video, Date.now() - started, "ms", JSON.stringify({ matched: result.matched, anchored: result.anchored, used: good(stored) }));
      timing.delete(track.query);
      settle(track.query, good(stored) ? timed(plain, stored) : plain);
    },
    (error: Error) => {
      console.error("lyrics timing", video, error.message);
      timing.delete(track.query);
      if (timerVersion() === null) unheard.set(track.query, { track, plain });
      settle(track.query, answer);
    },
  );
  return { ...answer, timing: !answer.synced };
}

whenReady(() => {
  for (const [query, { track, plain }] of unheard) {
    unheard.delete(query);
    cache.set(query, Promise.resolve(timeByEar(track, plain)));
  }
});

export function prepareLyrics(track: Track): void {
  lyricsOf(track).catch((error: Error) => console.error("lyrics", track.query, error.message));
}

export function lyricsOf(track: Track): Promise<Lyrics | null> {
  const waiting = unheard.get(track.query);
  if (waiting && timerVersion() !== null) {
    unheard.delete(track.query);
    const retried = Promise.resolve(timeByEar(waiting.track, waiting.plain));
    cache.set(track.query, retried);
    return retried;
  }
  const known = cache.get(track.query);
  if (known) return known;
  const pending = find(track).then(([lyrics, failed]) => {
    if (failed) cache.delete(track.query);
    return lyrics && !lyrics.synced ? timeByEar(track, lyrics) : lyrics;
  });
  cache.set(track.query, pending);
  if (cache.size > CACHE_SIZE) {
    const oldest = cache.keys().next().value!;
    cache.delete(oldest);
    unheard.delete(oldest);
  }
  return pending;
}
