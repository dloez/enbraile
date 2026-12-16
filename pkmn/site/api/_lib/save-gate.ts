import { and, asc, eq, exists, isNotNull, isNull, sql } from "drizzle-orm";
import { Hono } from "hono";
import { type AdminSaveGate, type SaveGatePage, saveGateReset } from "../../shared/save-gate.js";
import type { MidSeriesEntry } from "../../shared/series.js";
import { requireAdmin } from "./admin.js";
import { body } from "./body.js";
import { db, folded, type Tx, write } from "./db.js";
import { says } from "./i18n.js";
import { milestone, save, series, seriesPlayer, snapshot, user } from "./schema.js";
import { takenSnapshot } from "./snapshot-parts.js";
import { findListed, gatesOwed, milestonesOf, type Viewer, viewer } from "./series-data.js";

const t = says({
  en: {
    signIn: "Sign in first",
    noSeries: "No such series",
    noGate: "This series asks nobody for their save",
    notOwed: "You have nothing to answer before entering this series",
    notPlayer: "Not a player added to this series after it started",
  },
  es: {
    signIn: "Inicia sesión primero",
    noSeries: "Esa serie no existe",
    noGate: "Esta serie no pide la partida a nadie",
    notOwed: "No tienes nada que responder para entrar en esta serie",
    notPlayer: "No es un jugador añadido a esta serie después de empezar",
  },
});

export function enter(tx: Tx, seriesId: string, userId: string, how: MidSeriesEntry): boolean {
  const gated = tx
    .select({ one: sql`1` })
    .from(series)
    .where(and(eq(series.id, seriesId), eq(series.saveGate, true)));
  const entered = tx
    .update(seriesPlayer)
    .set({ enteredWith: how, enteredAt: new Date() })
    .where(and(eq(seriesPlayer.seriesId, seriesId), eq(seriesPlayer.userId, userId), isNotNull(seriesPlayer.addedAt), isNull(seriesPlayer.enteredAt), exists(gated)))
    .run();
  return entered.changes > 0;
}

async function owes(reader: Viewer, seriesId: string): Promise<boolean> {
  return (await gatesOwed(reader)).some((one) => one.gate === "save" && one.id === seriesId);
}

export const saveGate = new Hono();

saveGate.get("/:number/save-gate", async (c) => {
  c.header("cache-control", "private, no-store");
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findListed(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  if (!row.saveGate) return c.json({ error: t(c).noGate }, 404);
  const snapshots = await db
    .select({ milestone: milestone.name, pokemon: snapshot.pokemon })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, row.id), eq(save.userId, reader.id), takenSnapshot()));
  const page: SaveGatePage = {
    number: row.number,
    name: row.name,
    scene: row.scene,
    state: row.state,
    hidden: row.hidden,
    owed: await owes(reader, row.id),
    trainer: { id: reader.id, name: reader.name, snapshots },
    milestones: (await milestonesOf(row.id)).filter((one) => one.roundGymId === null).map((one) => one.name),
  };
  return c.json(page);
});

saveGate.post("/:number/save-gate", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findListed(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  if (!row.saveGate) return c.json({ error: t(c).noGate }, 404);
  if (!(await owes(reader, row.id)) || !write((tx) => enter(tx, row.id, reader.id, "fresh"))) return c.json({ error: t(c).notOwed }, 409);
  return c.json({});
});

export const adminSaveGate = new Hono();

adminSaveGate.use(requireAdmin);

async function adminViewOf(seriesId: string): Promise<AdminSaveGate> {
  const players = await db
    .select({ id: user.id, name: user.name, addedAt: seriesPlayer.addedAt, enteredWith: seriesPlayer.enteredWith, enteredAt: seriesPlayer.enteredAt })
    .from(seriesPlayer)
    .innerJoin(user, eq(user.id, seriesPlayer.userId))
    .where(and(eq(seriesPlayer.seriesId, seriesId), isNotNull(seriesPlayer.addedAt)))
    .orderBy(asc(folded(user.name)));
  return {
    players: players.map(({ id, name, addedAt, enteredWith, enteredAt }) => ({
      id,
      name,
      addedAt: addedAt!.toISOString(),
      entered: enteredWith && enteredAt ? { with: enteredWith, at: enteredAt.toISOString() } : null,
    })),
  };
}

adminSaveGate.get("/:id/save-gate", async (c) => {
  const [row] = await db.select({ id: series.id }).from(series).where(eq(series.id, c.req.param("id")));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  return c.json(await adminViewOf(row.id));
});

adminSaveGate.post("/:id/save-gate/reset", async (c) => {
  const [row] = await db.select({ id: series.id }).from(series).where(eq(series.id, c.req.param("id")));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const input = await body(c.req.raw, saveGateReset);
  const reset = input
    ? await db
        .update(seriesPlayer)
        .set({ enteredWith: null, enteredAt: null })
        .where(and(eq(seriesPlayer.seriesId, row.id), eq(seriesPlayer.userId, input.player), isNotNull(seriesPlayer.addedAt)))
        .returning({ id: seriesPlayer.userId })
    : [];
  if (reset.length === 0) return c.json({ error: t(c).notPlayer }, 404);
  return c.json(await adminViewOf(row.id));
});
