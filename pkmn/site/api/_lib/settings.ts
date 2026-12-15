import { asc, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { type AdminSettings, changedKeys, type HeldSettings, orderedSettings, type SeriesSettings, settingsFileOf, settingsInput } from "../../shared/series-settings.js";
import { movedRounds, settledMarks } from "../../shared/series.js";
import { requireAdmin } from "./admin.js";
import { body } from "./body.js";
import { db, write } from "./db.js";
import { says } from "./i18n.js";
import { readerOf } from "./reader.js";
import { leagueRound, milestone, series, seriesSettings, user } from "./schema.js";
import { findShown, viewer } from "./series-data.js";

const t = says({
  en: {
    signIn: "Sign in first",
    noSeries: "No such series",
    noSettings: "This series holds no settings",
    badSettings: "Every setting needs a value inside its range",
    roundsAt: (names: string[]) => `League rounds are played at ${names.join(", ")}: the round gyms keep them where they are`,
  },
  es: {
    signIn: "Inicia sesión primero",
    noSeries: "Esa serie no existe",
    noSettings: "Esta serie no tiene ajustes",
    badSettings: "Cada ajuste necesita un valor dentro de su rango",
    roundsAt: (names: string[]) => `Se juegan rondas de la liga en ${names.join(", ")}: los gimnasios de ronda las dejan donde están`,
  },
});

export async function heldOf(seriesId: string): Promise<HeldSettings | null> {
  const [row] = await db
    .select({ version: seriesSettings.version, settings: seriesSettings.settings })
    .from(seriesSettings)
    .where(eq(seriesSettings.seriesId, seriesId))
    .orderBy(desc(seriesSettings.version))
    .limit(1);
  return row ? { version: row.version, settings: orderedSettings(row.settings) } : null;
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
  const reader = await readerOf(c.req.raw);
  const settings: SeriesSettings = orderedSettings(input.settings);
  const refused = write((tx): string[] => {
    const last = tx
      .select({ version: seriesSettings.version, settings: seriesSettings.settings })
      .from(seriesSettings)
      .where(eq(seriesSettings.seriesId, row.id))
      .orderBy(desc(seriesSettings.version))
      .limit(1)
      .get();
    if (last && changedKeys(last.settings, settings).length === 0) return [];
    const before = tx
      .select({ id: milestone.id, name: milestone.name, mark: milestone.mark })
      .from(milestone)
      .where(eq(milestone.seriesId, row.id))
      .orderBy(asc(milestone.position))
      .all();
    const after = settledMarks(before, settings.roundGyms);
    const held = new Set(tx.select({ id: leagueRound.milestoneId }).from(leagueRound).where(eq(leagueRound.seriesId, row.id)).all().map((r) => r.id));
    const moved = movedRounds(before, after, held);
    if (moved.length > 0) return moved.map((m) => m.name);
    tx.insert(seriesSettings)
      .values({ seriesId: row.id, version: (last?.version ?? 0) + 1, settings, changedBy: reader?.id ?? null })
      .run();
    for (const [at, m] of after.entries()) if (m.mark !== before[at]!.mark) tx.update(milestone).set({ mark: m.mark }).where(eq(milestone.id, m.id)).run();
    return [];
  });
  if (refused.length > 0) return c.json({ error: t(c).roundsAt(refused) }, 409);
  return c.json(await adminViewOf(row.id));
});

export const settingsRoutes = new Hono();

settingsRoutes.get("/:number/settings", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number"), !!reader.admin);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const held = await heldOf(row.id);
  if (!held) return c.json({ error: t(c).noSettings }, 404);
  c.header("cache-control", "private, no-store");
  return c.json(settingsFileOf(held.version, held.settings));
});
