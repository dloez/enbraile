import { desc, eq } from "drizzle-orm";
import { DEFAULT_SETTINGS } from "../../shared/series-settings.js";
import { megaBanned, type SeriesShowdown, seriesFormats, showdownBase, showdownClauses, showdownFormatName, type ShowdownFormatEntry } from "../../shared/showdown.js";
import type { MatchFormat } from "../../shared/league.js";
import { db } from "./db.js";
import { series, seriesSettings } from "./schema.js";

const RELOAD_TIMEOUT_MS = 10 * 1000;

export async function megaEvolutionOf(seriesId: string): Promise<boolean> {
  const [held] = await db
    .select({ settings: seriesSettings.settings })
    .from(seriesSettings)
    .where(eq(seriesSettings.seriesId, seriesId))
    .orderBy(desc(seriesSettings.version))
    .limit(1);
  return held?.settings.megaEvolution ?? DEFAULT_SETTINGS.megaEvolution;
}

export async function showdownFormats(): Promise<ShowdownFormatEntry[]> {
  const rows = await db.select({ id: series.id, number: series.number, showdown: series.showdown }).from(series).orderBy(desc(series.number));
  const formats: ShowdownFormatEntry[] = [];
  for (const row of rows) formats.push(...seriesFormats(row.number, row.showdown, await megaEvolutionOf(row.id)));
  return formats;
}

export async function matchFormatOf(row: { id: string; number: number; showdown: SeriesShowdown }): Promise<MatchFormat> {
  return {
    name: showdownFormatName(row.number, row.showdown, "closed"),
    base: showdownBase(row.showdown),
    clauses: showdownClauses(row.showdown),
    brought: row.showdown.brought,
    megaBanned: megaBanned(row.showdown, await megaEvolutionOf(row.id)),
  };
}

export type ReloadAnswer = { status: number; body: unknown };

export async function reloadShowdownFormats(): Promise<ReloadAnswer | null> {
  const base = process.env.SHOWDOWN_SERVER_URL?.replace(/\/+$/, "");
  const secret = process.env.SHOWDOWN_SECRET;
  if (!base || !secret) return null;
  try {
    const response = await fetch(`${base}/enbraile/formats/reload`, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(RELOAD_TIMEOUT_MS),
    });
    const body: unknown = await response.json().catch(() => null);
    if (body && typeof body === "object" && "dropped" in body && Array.isArray(body.dropped)) {
      for (const one of body.dropped as { name?: unknown; error?: unknown }[]) console.warn(`Showdown formats: the server dropped ${String(one.name)}: ${String(one.error)}`);
    }
    if (!response.ok) console.warn(`Showdown formats: the server answered ${response.status}${body && typeof body === "object" && "error" in body ? `, ${String(body.error)}` : ""}`);
    return { status: response.status, body };
  } catch (error) {
    console.warn(`Showdown formats: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}
