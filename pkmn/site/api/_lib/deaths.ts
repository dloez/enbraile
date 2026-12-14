import { and, eq, inArray } from "drizzle-orm";
import { type Context, Hono } from "hono";
import type { AdminDeaths } from "../../shared/feed.js";
import { requireAdmin } from "./admin.js";
import { db, write } from "./db.js";
import { eventColumns, parsed } from "./feed.js";
import { says } from "./i18n.js";
import { readerOf } from "./reader.js";
import { series, seriesEvent, user } from "./schema.js";

const t = says({
  en: {
    signIn: "Sign in first",
    noSeries: "No such series",
    noPlayer: "No such player",
    noDeath: "No such death of this player in this series",
  },
  es: {
    signIn: "Inicia sesión primero",
    noSeries: "Esa serie no existe",
    noPlayer: "Ese jugador no existe",
    noDeath: "Ese jugador no tiene esa muerte en esta serie",
  },
});

type Found = { series: AdminDeaths["series"]; player: AdminDeaths["player"] };

async function found(c: Context): Promise<Found | Response> {
  const [seriesRow] = await db.select({ id: series.id, number: series.number, name: series.name }).from(series).where(eq(series.id, c.req.param("id") ?? ""));
  if (!seriesRow) return c.json({ error: t(c).noSeries }, 404);
  const [playerRow] = await db.select({ id: user.id, name: user.name }).from(user).where(eq(user.id, c.req.param("player") ?? ""));
  if (!playerRow) return c.json({ error: t(c).noPlayer }, 404);
  return { series: seriesRow, player: playerRow };
}

async function listing(where: Found): Promise<AdminDeaths> {
  const rows = await db
    .select(eventColumns)
    .from(seriesEvent)
    .where(and(eq(seriesEvent.seriesId, where.series.id), eq(seriesEvent.userId, where.player.id), eq(seriesEvent.kind, "death")));
  const events = rows
    .map(parsed)
    .filter((event) => event !== null)
    .sort((a, b) => b.at.getTime() - a.at.getTime() || (a.id < b.id ? 1 : -1));
  const adminIds = [...new Set(events.flatMap((event) => (event.uncounted?.by ? [event.uncounted.by] : [])))];
  const admins = adminIds.length ? await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, adminIds)) : [];
  const names = new Map(admins.map((row) => [row.id, row.name]));
  const deaths = events.flatMap((event) =>
    event.event.kind === "death"
      ? [
          {
            id: event.id,
            at: event.at.toISOString(),
            data: event.event.data,
            uncounted: event.uncounted ? { by: (event.uncounted.by && names.get(event.uncounted.by)) || "?", at: event.uncounted.at.toISOString() } : null,
          },
        ]
      : [],
  );
  return { ...where, counted: deaths.filter((death) => death.uncounted === null).length, deaths };
}

async function mark(c: Context, uncounted: boolean): Promise<Response> {
  const where = await found(c);
  if (where instanceof Response) return where;
  const reader = await readerOf(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const eventId = c.req.param("event") ?? "";
  const changed = write((tx) =>
    tx
      .update(seriesEvent)
      .set(uncounted ? { uncountedBy: reader.id, uncountedAt: new Date() } : { uncountedBy: null, uncountedAt: null })
      .where(and(eq(seriesEvent.id, eventId), eq(seriesEvent.seriesId, where.series.id), eq(seriesEvent.userId, where.player.id), eq(seriesEvent.kind, "death")))
      .run(),
  );
  if (changed.changes === 0) return c.json({ error: t(c).noDeath }, 404);
  return c.json(await listing(where));
}

export const adminDeaths = new Hono();

adminDeaths.use(requireAdmin);

adminDeaths.get("/:id/players/:player/deaths", async (c) => {
  const where = await found(c);
  if (where instanceof Response) return where;
  return c.json(await listing(where));
});

adminDeaths.put("/:id/players/:player/deaths/:event/uncounted", (c) => mark(c, true));

adminDeaths.delete("/:id/players/:player/deaths/:event/uncounted", (c) => mark(c, false));
