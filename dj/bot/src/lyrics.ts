import { musicLyrics } from "./music.ts";
import type { Track } from "./session.ts";

export type LyricLine = { ms: number | null; text: string };
export type Lyrics = { synced: boolean; lines: LyricLine[]; source: string };

type LrcLib = { trackName: string; artistName: string; duration: number; instrumental: boolean; plainLyrics: string | null; syncedLyrics: string | null };

const CACHE_SIZE = 300;
const DURATION_SLACK_S = 8;
const cache = new Map<string, Promise<Lyrics | null>>();

const NOISE = /\s*[([](?:official|lyric|lyrics|audio|video|visualizer|music video|hd|hq|4k|remaster(?:ed)?)[^)\]]*[)\]]/gi;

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

export function lyricsOf(track: Track): Promise<Lyrics | null> {
  const known = cache.get(track.query);
  if (known) return known;
  const pending = find(track).then(([lyrics, failed]) => {
    if (failed) cache.delete(track.query);
    return lyrics;
  });
  cache.set(track.query, pending);
  if (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value!);
  return pending;
}
