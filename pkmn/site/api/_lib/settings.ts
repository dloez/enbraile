import { asc, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { type AdminSettings, capsInForce, changedKeys, type GameLevels, gymCapOf, type HeldSettings, type LevelCap, levelCapOf, orderedSettings, type SeriesItems, type SeriesSettings, settingsFileOf, settingsInput, settingsProblem, SETTING_TEXT } from "../../shared/series-settings.js";
import type { StrongLimit } from "../../shared/league.js";
import { requireAdmin } from "./admin.js";
import { body } from "./body.js";
import { db, type Reader, write } from "./db.js";
import { says } from "./i18n.js";
import { readerOf } from "./reader.js";
import type { GameItem } from "../../shared/items.js";
import { game, series, seriesSettings, user } from "./schema.js";
import { findShown, viewer } from "./series-data.js";
import { reloadShowdownFormats } from "./showdown-formats.js";

const t = says({
  en: {
    signIn: "Sign in first",
    noSeries: "No such series",
    noSettings: "This series holds no settings",
    badSettings: "Every setting needs a value inside its range",
  },
  es: {
    signIn: "Inicia sesión primero",
    noSeries: "Esa serie no existe",
    noSettings: "Esta serie no tiene ajustes",
    badSettings: "Cada ajuste necesita un valor dentro de su rango",
  },
});

export async function heldOf(seriesId: string): Promise<HeldSettings | null> {
  return heldIn(db, seriesId);
}

export function heldIn(tx: Reader, seriesId: string): HeldSettings | null {
  const row = tx
    .select({ version: seriesSettings.version, settings: seriesSettings.settings })
    .from(seriesSettings)
    .where(eq(seriesSettings.seriesId, seriesId))
    .orderBy(desc(seriesSettings.version))
    .limit(1)
    .get();
  return row ? { version: row.version, settings: orderedSettings(row.settings) } : null;
}

export function strongLimitOf(held: HeldSettings | null): StrongLimit | null {
  return held && { from: held.settings.strongFrom, upTo: held.settings.catchMax, most: held.settings.strongPerTeam };
}

export type CapAt = { badges: readonly boolean[] } | { gym: number };

export function capAt(gym: number | null, badges: readonly boolean[]): CapAt {
  return gym === null ? { badges } : { gym };
}

export async function capsOf(seriesIds: readonly string[]): Promise<(seriesId: string, at: CapAt) => LevelCap | null> {
  const caps = new Map<string, (number | null)[]>();
  for (const id of new Set(seriesIds)) {
    const held = await heldOf(id);
    if (held?.settings.learnableMoves !== "cap") continue;
    const [chosen] = await db.select({ levels: game.levels }).from(series).innerJoin(game, eq(game.id, series.gameId)).where(eq(series.id, id));
    caps.set(id, capsInForce(held.settings, chosen?.levels ?? null));
  }
  return (seriesId, at) => {
    const held = caps.get(seriesId);
    if (!held) return null;
    return "gym" in at ? gymCapOf(held, at.gym) : levelCapOf(held, at.badges);
  };
}

async function adminViewOf(seriesId: string): Promise<AdminSettings> {
  const rows = await db
    .select({ version: seriesSettings.version, settings: seriesSettings.settings, changedAt: seriesSettings.changedAt, changedBy: user.name })
    .from(seriesSettings)
    .leftJoin(user, eq(user.id, seriesSettings.changedBy))
    .where(eq(seriesSettings.seriesId, seriesId))
    .orderBy(asc(seriesSettings.version));
  const last = rows.at(-1);
  return {
    held: last ? { version: last.version, settings: orderedSettings(last.settings) } : null,
    history: rows
      .map((row, index) => ({
        version: row.version,
        changedAt: row.changedAt.toISOString(),
        changedBy: row.changedBy,
        keys: changedKeys(index === 0 ? null : rows[index - 1]!.settings, row.settings),
      }))
      .reverse(),
  };
}

export const adminSettingsRoutes = new Hono();

adminSettingsRoutes.use(requireAdmin);

adminSettingsRoutes.get("/:id/settings", async (c) => {
  const [row] = await db.select({ id: series.id }).from(series).where(eq(series.id, c.req.param("id")));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  return c.json(await adminViewOf(row.id));
});

adminSettingsRoutes.put("/:id/settings", async (c) => {
  const [row] = await db.select({ id: series.id }).from(series).where(eq(series.id, c.req.param("id")));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const input = await body(c.req.raw, settingsInput);
  if (!input) return c.json({ error: t(c).badSettings }, 400);
  const problem = settingsProblem(input.settings);
  if (problem) return c.json({ error: says(SETTING_TEXT)(c).problem(problem) }, 400);
  const reader = await readerOf(c.req.raw);
  const settings: SeriesSettings = orderedSettings(input.settings);
  const broughtChanged = write((tx) => {
    const last = tx
      .select({ version: seriesSettings.version, settings: seriesSettings.settings })
      .from(seriesSettings)
      .where(eq(seriesSettings.seriesId, row.id))
      .orderBy(desc(seriesSettings.version))
      .limit(1)
      .get();
    if (last && changedKeys(last.settings, settings).length === 0) return false;
    tx.insert(seriesSettings)
      .values({ seriesId: row.id, version: (last?.version ?? 0) + 1, settings, changedBy: reader?.id ?? null })
      .run();
    return last?.settings.tournamentBrought !== settings.tournamentBrought;
  });
  if (broughtChanged) await reloadShowdownFormats();
  return c.json(await adminViewOf(row.id));
});

adminSettingsRoutes.get("/:id/items", async (c) => {
  const [row] = await db.select({ gameId: series.gameId }).from(series).where(eq(series.id, c.req.param("id")));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const [chosen] = row.gameId ? await db.select({ items: game.items, levels: game.levels }).from(game).where(eq(game.id, row.gameId)) : [];
  const view: SeriesItems = { game: row.gameId, items: chosen?.items ?? [], levels: chosen?.levels ?? null };
  return c.json(view);
});

export function rewardItemsOf(items: GameItem[] | null | undefined, held: HeldSettings | null): Record<string, GameItem> {
  const bundles = held ? [...held.settings.gymRewards.map((reward) => reward.parts), ...held.settings.leagueRewards] : [];
  const wanted = new Set(bundles.flat().flatMap((part) => ("item" in part ? [part.item] : [])));
  return Object.fromEntries((items ?? []).filter((entry) => wanted.has(entry.item)).map((entry) => [entry.item, entry]));
}

export function levelCapsOf(levels: GameLevels | null | undefined, held: HeldSettings | null): (number | null)[] {
  return held ? capsInForce(held.settings, levels ?? null) : [];
}

export const settingsRoutes = new Hono();

settingsRoutes.get("/:number/settings", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const held = await heldOf(row.id);
  if (!held) return c.json({ error: t(c).noSettings }, 404);
  c.header("cache-control", "private, no-store");
  return c.json(settingsFileOf(held.version, held.settings));
});
