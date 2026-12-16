import { and, eq, sql } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { hatchedInput } from "../../shared/league.js";
import { faintedInput, livesInput, moveInput, progressInput } from "../../shared/series.js";
import { requireAdmin } from "./admin.js";
import { body } from "./body.js";
import { db, violates, write } from "./db.js";
import { cupStarted, giveCupTeams } from "./cup.js";
import { dropEmptyRoundPcs } from "./milestones.js";
import { giveRoundTeams } from "./rounds.js";
import { takenSnapshot } from "./snapshot-parts.js";
import { copySuffix, moveTeams, standsOn, standInAt, startOver, takeStandIn } from "./teams.js";
import { dropIfUnused, saveFor } from "./ingest.js";
import { milestone, save, snapshot } from "./schema.js";
import { findShown, plays, viewer } from "./series-data.js";
import { says } from "./i18n.js";

const t = says({
  en: {
    occupied: (name: string) => `${name} has a snapshot; delete it first`,
    adminsOnly: "Admins only",
    noSeries: "No such series",
    draftNoSnaps: "A draft has no snapshots",
    notPlayer: "Not a player of this series",
    pickMilestone: "Pick a milestone",
    noMilestone: "No such milestone",
    gameSubmits: "Only the player's game puts a PC there",
    count: "A count from 0 to 999",
    livesCount: "A count from 0 to 99",
    livesOff: "This snapshot's save has the lives clause off",
    noSnapAtMilestone: "No snapshot at this milestone",
    alreadyThere: "The snapshot is already there",
    underWay: "A league team built on this snapshot is on a match with a game, a ban or a six in",
    played: "A league team built on this snapshot is on a match with a result",
    cupKeepsPc: "The cup has started with this player's latest PC, so nothing can take its place",
  },
  es: {
    occupied: (name: string) => `${name} ya tiene una captura; bórrala antes`,
    adminsOnly: "Solo para administradores",
    noSeries: "Esa serie no existe",
    draftNoSnaps: "Un borrador no tiene capturas",
    notPlayer: "No es jugador de esta serie",
    pickMilestone: "Elige un hito",
    noMilestone: "Ese hito no existe",
    gameSubmits: "Solo el juego del jugador pone ahí un PC",
    count: "Un número de 0 a 999",
    livesCount: "Un número de 0 a 99",
    livesOff: "La partida de esta captura no tiene la regla de vidas",
    noSnapAtMilestone: "No hay captura en este hito",
    alreadyThere: "La captura ya está ahí",
    underWay: "Un equipo de liga hecho con esta captura está en un combate que ya tiene una partida, un veto o una elección",
    played: "Un equipo de liga hecho con esta captura está en un combate con resultado",
    cupKeepsPc: "La copa ha empezado con el último PC de este jugador, así que nada puede ocupar su lugar",
  },
});

type Target = { seriesId: string; playerId: string; adminId: string };

async function target(c: Context): Promise<Target | Response> {
  const reader = await viewer(c.req.raw);
  if (!reader?.admin) return c.json({ error: t(c).adminsOnly }, 403);
  const row = await findShown(c.req.param("number") ?? "", reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  if (row.state === "draft") return c.json({ error: t(c).draftNoSnaps }, 400);
  const playerId = c.req.param("player") ?? "";
  if (!(await plays(row.id, playerId))) return c.json({ error: t(c).notPlayer }, 404);
  return { seriesId: row.id, playerId, adminId: reader.id };
}

async function milestoneNamed(seriesId: string, name: string) {
  const [found] = await db
    .select({ id: milestone.id, roundGymId: milestone.roundGymId })
    .from(milestone)
    .where(and(eq(milestone.seriesId, seriesId), eq(milestone.name, name)));
  return found;
}

async function snapshotAt(found: Target, name: string) {
  const [row] = await db
    .select({ id: snapshot.id, saveId: snapshot.saveId, milestoneId: snapshot.milestoneId, fileKey: snapshot.fileKey, rolledKey: snapshot.rolledKey, livesOn: sql<boolean>`json_type(${snapshot.data}, '$.lives') = 'object'`.mapWith(Boolean) })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, found.seriesId), eq(save.userId, found.playerId), eq(milestone.name, name), takenSnapshot()));
  return row;
}

export const overrides = new Hono();

overrides.put("/:number/trainers/:player/progress", requireAdmin, async (c) => {
  const found = await target(c);
  if (found instanceof Response) return found;
  const input = await body(c.req.raw, progressInput);
  if (!input) return c.json({ error: t(c).pickMilestone }, 400);
  const chosen = await milestoneNamed(found.seriesId, input.milestone);
  if (!chosen || chosen.roundGymId !== null) return c.json({ error: t(c).noMilestone }, 400);
  const saveId = await saveFor(found.seriesId, found.playerId);
  await db.update(save).set({ progressId: chosen.id, progressSetBy: found.adminId, progressSetAt: new Date() }).where(eq(save.id, saveId));
  return c.json({});
});

overrides.delete("/:number/trainers/:player/progress", requireAdmin, async (c) => {
  const found = await target(c);
  if (found instanceof Response) return found;
  await db
    .update(save)
    .set({ progressId: null, progressSetBy: null, progressSetAt: null })
    .where(and(eq(save.seriesId, found.seriesId), eq(save.userId, found.playerId)));
  return c.json({});
});

overrides.put("/:number/trainers/:player/hatched", requireAdmin, async (c) => {
  const found = await target(c);
  if (found instanceof Response) return found;
  const input = await body(c.req.raw, hatchedInput);
  if (!input) return c.json({ error: t(c).count }, 400);
  const saveId = await saveFor(found.seriesId, found.playerId);
  await db.update(save).set({ hatchedSet: input.count, hatchedSetBy: found.adminId, hatchedSetAt: new Date(), hatchedImported: false }).where(eq(save.id, saveId));
  return c.json({});
});

overrides.delete("/:number/trainers/:player/hatched", requireAdmin, async (c) => {
  const found = await target(c);
  if (found instanceof Response) return found;
  await db
    .update(save)
    .set({ hatchedSet: null, hatchedSetBy: null, hatchedSetAt: null, hatchedImported: false })
    .where(and(eq(save.seriesId, found.seriesId), eq(save.userId, found.playerId)));
  return c.json({});
});

overrides.put("/:number/trainers/:player/snapshots/:milestone/fainted", requireAdmin, async (c) => {
  const found = await target(c);
  if (found instanceof Response) return found;
  const input = await body(c.req.raw, faintedInput);
  if (!input) return c.json({ error: t(c).count }, 400);
  const held = await snapshotAt(found, c.req.param("milestone"));
  if (!held) return c.json({ error: t(c).noSnapAtMilestone }, 404);
  await db.update(snapshot).set({ faintedSet: input.count, faintedSetBy: found.adminId, faintedSetAt: new Date() }).where(eq(snapshot.id, held.id));
  return c.json({});
});

overrides.delete("/:number/trainers/:player/snapshots/:milestone/fainted", requireAdmin, async (c) => {
  const found = await target(c);
  if (found instanceof Response) return found;
  const held = await snapshotAt(found, c.req.param("milestone"));
  if (!held) return c.json({ error: t(c).noSnapAtMilestone }, 404);
  await db.update(snapshot).set({ faintedSet: null, faintedSetBy: null, faintedSetAt: null }).where(eq(snapshot.id, held.id));
  return c.json({});
});

overrides.put("/:number/trainers/:player/snapshots/:milestone/lives", requireAdmin, async (c) => {
  const found = await target(c);
  if (found instanceof Response) return found;
  const input = await body(c.req.raw, livesInput);
  if (!input) return c.json({ error: t(c).livesCount }, 400);
  const held = await snapshotAt(found, c.req.param("milestone"));
  if (!held) return c.json({ error: t(c).noSnapAtMilestone }, 404);
  if (!held.livesOn) return c.json({ error: t(c).livesOff }, 409);
  await db.update(snapshot).set({ livesSet: input.count, livesSetBy: found.adminId, livesSetAt: new Date() }).where(eq(snapshot.id, held.id));
  return c.json({});
});

overrides.delete("/:number/trainers/:player/snapshots/:milestone/lives", requireAdmin, async (c) => {
  const found = await target(c);
  if (found instanceof Response) return found;
  const held = await snapshotAt(found, c.req.param("milestone"));
  if (!held) return c.json({ error: t(c).noSnapAtMilestone }, 404);
  await db.update(snapshot).set({ livesSet: null, livesSetBy: null, livesSetAt: null }).where(eq(snapshot.id, held.id));
  return c.json({});
});

overrides.post("/:number/trainers/:player/snapshots/:milestone/move", requireAdmin, async (c) => {
  const found = await target(c);
  if (found instanceof Response) return found;
  const input = await body(c.req.raw, moveInput);
  if (!input) return c.json({ error: t(c).pickMilestone }, 400);
  const held = await snapshotAt(found, c.req.param("milestone"));
  if (!held) return c.json({ error: t(c).noSnapAtMilestone }, 404);
  const chosen = await milestoneNamed(found.seriesId, input.milestone);
  if (!chosen) return c.json({ error: t(c).noMilestone }, 400);
  if (chosen.roundGymId !== null) return c.json({ error: t(c).gameSubmits }, 409);
  if (chosen.id === held.milestoneId) return c.json({ error: t(c).alreadyThere }, 400);
  const occupied = t(c).occupied(input.milestone);
  const [other] = await db
    .select({ id: snapshot.id })
    .from(snapshot)
    .where(and(eq(snapshot.saveId, held.saveId), eq(snapshot.milestoneId, chosen.id), takenSnapshot()));
  if (other) return c.json({ error: occupied }, 409);
  const suffix = copySuffix(c);
  try {
    const refused = write((tx) => {
      const stands = standsOn(tx, held.id, false);
      if (stands) return stands;
      if (cupStarted(tx, found.seriesId) && standInAt(tx, held.saveId, chosen.id)) return "cupKeepsPc" as const;
      const stood = takeStandIn(tx, held.saveId, chosen.id);
      tx.update(snapshot).set({ milestoneId: chosen.id, movedBy: found.adminId, movedAt: new Date() }).where(eq(snapshot.id, held.id)).run();
      startOver(tx, found.seriesId, held.id, suffix, chosen.id);
      if (stood) moveTeams(tx, stood.resting, stood.from, tx.select({ id: snapshot.id, data: snapshot.data }).from(snapshot).where(eq(snapshot.id, held.id)).get()!);
      dropEmptyRoundPcs(tx, found.seriesId);
      giveRoundTeams(tx, found.seriesId);
      giveCupTeams(tx, found.seriesId);
      return null;
    });
    if (refused) return c.json({ error: t(c)[refused] }, 409);
  } catch (error) {
    if (violates(error, "unique")) return c.json({ error: occupied }, 409);
    throw error;
  }
  return c.json({});
});

overrides.delete("/:number/trainers/:player/snapshots/:milestone", requireAdmin, async (c) => {
  const found = await target(c);
  if (found instanceof Response) return found;
  const held = await snapshotAt(found, c.req.param("milestone"));
  if (!held) return c.json({ error: t(c).noSnapAtMilestone }, 404);
  const suffix = copySuffix(c);
  const refused = write((tx) => {
    const stands = standsOn(tx, held.id, true);
    if (stands) return stands;
    startOver(tx, found.seriesId, held.id, suffix, null);
    tx.delete(snapshot).where(eq(snapshot.id, held.id)).run();
    dropEmptyRoundPcs(tx, found.seriesId);
    giveRoundTeams(tx, found.seriesId);
    giveCupTeams(tx, found.seriesId);
    return null;
  });
  if (refused) return c.json({ error: t(c)[refused] }, 409);
  await dropIfUnused(held.fileKey);
  await dropIfUnused(held.rolledKey);
  return c.json({});
});
