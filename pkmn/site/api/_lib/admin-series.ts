import { and, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { Hono } from "hono";
import { zBuild } from "../../shared/games.js";
import { DEFAULT_SETTINGS } from "../../shared/series-settings.js";
import { CHECKLIST_TEXT, isRoundPcName, milestonesInput, newSeries, playersInput, rulesInput, seriesInput } from "../../shared/series.js";
import { requireAdmin } from "./admin.js";
import { body } from "./body.js";
import { db, violates, write } from "./db.js";
import { dropEmptyRoundPcs, listedMilestones, placeMilestones, roundPcMilestones } from "./milestones.js";
import { game, gameAction, leagueRound, milestone, save, series, seriesPlayer, seriesSettings, snapshot, user } from "./schema.js";
import { adminView, type FullSeriesRow } from "./series-data.js";
import { deleteHiddenSeries } from "./hidden-delete.js";
import { says } from "./i18n.js";
import { readerOf } from "./reader.js";
import { reloadShowdownFormats } from "./showdown-formats.js";

const FINISHED_REASON = "series finished";

const t = says({
  en: {
    seriesExists: (n: number) => `Series ${n} exists`,
    moveSnapshots: (names: string[]) => `Move or delete the snapshots at ${names.join(", ")} first`,
    roundsAt: (names: string[]) => `League rounds are played at ${names.join(", ")}`,
    missing: (labels: string[]) => `Missing: ${labels.join(", ")}`,
    seriesNeeds: "A series needs a number and a name",
    noSeries: "No such series",
    draftEdited: "Only a draft is edited in full",
    fillAll: "Fill in every field",
    sameMilestone: "Two milestones share a name",
    roundPcNamed: "The site makes the \"Jornada\" milestones itself: pick another name",
    oneLeague: "Only one milestone is the League",
    noGame: "No such game",
    allowlist: "Every player must be on the allowlist",
    rulesMarkdown: "Rules are Markdown text",
    runningPlayers: "Only a running series changes its players here",
    playersList: "Players are a list of ids",
    playerStays: "A player with a snapshot in this series stays in it",
    runningMilestones: "Only a running series changes its milestones here",
    oneMilestone: "A series keeps at least one named milestone",
    milestoneNotSeries: "A milestone is not this series'",
    draftStarts: "Only a draft starts",
    anotherRunning: "Another series is running",
    runningFinishes: "Only a running series finishes",
    draftDeleted: "Only a draft or a hidden test series is deleted",
  },
  es: {
    seriesExists: (n: number) => `La serie ${n} ya existe`,
    moveSnapshots: (names: string[]) => `Mueve o borra antes las capturas de ${names.join(", ")}`,
    roundsAt: (names: string[]) => `Se juegan rondas de la liga en ${names.join(", ")}`,
    missing: (labels: string[]) => `Falta: ${labels.join(", ")}`,
    seriesNeeds: "Una serie necesita un número y un nombre",
    noSeries: "Esa serie no existe",
    draftEdited: "Solo un borrador se edita por completo",
    fillAll: "Rellena todos los campos",
    sameMilestone: "Dos hitos comparten nombre",
    roundPcNamed: "Los hitos «Jornada» los crea la web: elige otro nombre",
    oneLeague: "Solo un hito es la Liga",
    noGame: "Ese juego no existe",
    allowlist: "Todos los jugadores deben estar en la lista de acceso",
    rulesMarkdown: "Las reglas son texto en Markdown",
    runningPlayers: "Solo una serie en curso cambia aquí sus jugadores",
    playersList: "Los jugadores son una lista de ids",
    playerStays: "Un jugador con una captura en esta serie se queda en ella",
    runningMilestones: "Solo una serie en curso cambia aquí sus hitos",
    oneMilestone: "Una serie conserva al menos un hito con nombre",
    milestoneNotSeries: "Un hito no es de esta serie",
    draftStarts: "Solo un borrador puede empezar",
    anotherRunning: "Ya hay otra serie en curso",
    runningFinishes: "Solo una serie en curso puede terminar",
    draftDeleted: "Solo se borra un borrador o una serie de prueba oculta",
  },
});

async function findSeries(id: string): Promise<FullSeriesRow | undefined> {
  const [row] = await db.select().from(series).where(eq(series.id, id));
  return row;
}

async function allAllowed(playerIds: string[]): Promise<boolean> {
  if (playerIds.length === 0) return true;
  const found = await db
    .select({ id: user.id })
    .from(user)
    .where(and(inArray(user.id, playerIds), eq(user.admin, false), eq(user.allowed, true)));
  return found.length === playerIds.length;
}

export const adminSeries = new Hono();

adminSeries.use(requireAdmin);

adminSeries.get("/", async (c) => {
  const rows = await db.select().from(series).orderBy(desc(series.number));
  return c.json(await Promise.all(rows.map((row) => adminView(row))));
});

adminSeries.post("/", async (c) => {
  const input = await body(c.req.raw, newSeries);
  if (!input) return c.json({ error: t(c).seriesNeeds }, 400);
  const [row] = await db
    .insert(series)
    .values({ id: crypto.randomUUID(), number: input.number, name: input.name })
    .onConflictDoNothing({ target: series.number })
    .returning();
  if (!row) return c.json({ error: t(c).seriesExists(input.number) }, 409);
  await reloadShowdownFormats();
  return c.json(await adminView(row), 201);
});

adminSeries.get("/:id", async (c) => {
  const row = await findSeries(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  return c.json(await adminView(row));
});

adminSeries.put("/:id", async (c) => {
  const row = await findSeries(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  if (row.state !== "draft") return c.json({ error: t(c).draftEdited }, 409);
  const sent = await body(c.req.raw, seriesInput);
  if (!sent) return c.json({ error: t(c).fillAll }, 400);
  const [chosen] = sent.gameId ? await db.select({ baseBuild: game.baseBuild }).from(game).where(eq(game.id, sent.gameId)) : [];
  if (sent.gameId && !chosen) return c.json({ error: t(c).noGame }, 400);
  const packaged = chosen !== undefined && zBuild(chosen.baseBuild);
  const input = sent;
  const names = input.milestones.map((m) => m.name.toLowerCase());
  if (new Set(names).size !== names.length) return c.json({ error: t(c).sameMilestone }, 400);
  if (names.some(isRoundPcName)) return c.json({ error: t(c).roundPcNamed }, 400);
  if (input.milestones.filter((m) => m.mark === "league").length > 1) return c.json({ error: t(c).oneLeague }, 400);
  const reader = await readerOf(c.req.raw);
  const playerIds = [...new Set(input.playerIds)];
  if (!(await allAllowed(playerIds))) return c.json({ error: t(c).allowlist }, 400);
  try {
    const updated = write((tx) => {
      const saved = tx
        .update(series)
        .set({
          number: input.number,
          name: input.name,
          gameId: input.gameId,
          scene: input.scene,
          showdown: input.showdown,
          battleLevel: input.battleLevel,
          ingestion: input.ingestion,
          siteSpends: input.siteSpends,
          rules: input.rules,
          rulesEs: input.rulesEs,
          hidden: input.hidden,
          examGate: input.examGate,
          saveGate: input.saveGate && input.ingestion === "manual",
        })
        .where(and(eq(series.id, row.id), eq(series.state, "draft")))
        .returning()
        .get();
      if (!saved) return undefined;
      tx.delete(seriesPlayer).where(eq(seriesPlayer.seriesId, row.id)).run();
      if (playerIds.length > 0) tx.insert(seriesPlayer).values(playerIds.map((userId) => ({ seriesId: row.id, userId }))).run();
      const held = packaged ? tx.select({ version: seriesSettings.version }).from(seriesSettings).where(eq(seriesSettings.seriesId, row.id)).limit(1).get() : undefined;
      if (!packaged) tx.delete(seriesSettings).where(eq(seriesSettings.seriesId, row.id)).run();
      else if (!held) tx.insert(seriesSettings).values({ seriesId: row.id, version: 1, settings: DEFAULT_SETTINGS, changedBy: reader?.id ?? null }).run();
      tx.delete(milestone).where(eq(milestone.seriesId, row.id)).run();
      if (input.milestones.length > 0) {
        tx.insert(milestone)
          .values(input.milestones.map((m, position) => ({ id: crypto.randomUUID(), seriesId: row.id, position, name: m.name, mark: m.mark })))
          .run();
      }
      return saved;
    });
    if (!updated) return c.json({ error: t(c).draftEdited }, 409);
    await reloadShowdownFormats();
    return c.json(await adminView(updated));
  } catch (error) {
    if (violates(error, "unique", "series.number")) return c.json({ error: t(c).seriesExists(input.number) }, 409);
    throw error;
  }
});

adminSeries.put("/:id/rules", async (c) => {
  const input = await body(c.req.raw, rulesInput);
  if (!input) return c.json({ error: t(c).rulesMarkdown }, 400);
  const [updated] = await db.update(series).set({ rules: input.rules, rulesEs: input.rulesEs }).where(eq(series.id, c.req.param("id"))).returning();
  if (!updated) return c.json({ error: t(c).noSeries }, 404);
  return c.json(await adminView(updated));
});

adminSeries.put("/:id/players", async (c) => {
  const row = await findSeries(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  if (row.state !== "running") return c.json({ error: t(c).runningPlayers }, 409);
  const input = await body(c.req.raw, playersInput);
  if (!input) return c.json({ error: t(c).playersList }, 400);
  const playerIds = [...new Set(input.playerIds)];
  const current = await db.select({ userId: seriesPlayer.userId }).from(seriesPlayer).where(eq(seriesPlayer.seriesId, row.id));
  const dropped = current.map((p) => p.userId).filter((userId) => !playerIds.includes(userId));
  const added = playerIds.filter((userId) => !current.some((p) => p.userId === userId));
  if (!(await allAllowed(added))) return c.json({ error: t(c).allowlist }, 400);
  if (dropped.length > 0) {
    const [played] = await db
      .select({ userId: save.userId })
      .from(save)
      .where(and(eq(save.seriesId, row.id), inArray(save.userId, dropped)))
      .limit(1);
    if (played) return c.json({ error: t(c).playerStays }, 409);
    await db.delete(seriesPlayer).where(and(eq(seriesPlayer.seriesId, row.id), inArray(seriesPlayer.userId, dropped)));
  }
  if (added.length > 0)
    await db
      .insert(seriesPlayer)
      .values(added.map((userId) => ({ seriesId: row.id, userId, addedAt: new Date() })))
      .onConflictDoNothing();
  return c.json(await adminView(row));
});

adminSeries.put("/:id/milestones", async (c) => {
  const row = await findSeries(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  if (row.state !== "running") return c.json({ error: t(c).runningMilestones }, 409);
  const sent = await body(c.req.raw, milestonesInput);
  if (!sent) return c.json({ error: t(c).oneMilestone }, 400);
  const input = sent;
  const names = input.milestones.map((m) => m.name.toLowerCase());
  if (new Set(names).size !== names.length) return c.json({ error: t(c).sameMilestone }, 400);
  if (names.some(isRoundPcName)) return c.json({ error: t(c).roundPcNamed }, 400);
  if (input.milestones.filter((m) => m.mark === "league").length > 1) return c.json({ error: t(c).oneLeague }, 400);
  const current = listedMilestones(db, row.id);
  const kept = input.milestones.flatMap((m) => (m.id ? [m.id] : []));
  if (new Set(kept).size !== kept.length || kept.some((id) => !current.some((m) => m.id === id))) {
    return c.json({ error: t(c).milestoneNotSeries }, 400);
  }
  const dropped = current.filter((m) => !kept.includes(m.id));
  if (dropped.length > 0) {
    const held = await db
      .selectDistinct({ milestoneId: snapshot.milestoneId })
      .from(snapshot)
      .where(inArray(snapshot.milestoneId, dropped.map((m) => m.id)));
    const blocked = dropped.filter((m) => held.some((h) => h.milestoneId === m.id)).map((m) => m.name);
    if (blocked.length > 0) return c.json({ error: t(c).moveSnapshots(blocked) }, 409);
  }
  const opened = await db.select({ milestoneId: leagueRound.milestoneId }).from(leagueRound).where(eq(leagueRound.seriesId, row.id));
  const submitted = await db
    .selectDistinct({ milestoneId: milestone.roundGymId, name: milestone.name })
    .from(milestone)
    .innerJoin(snapshot, eq(snapshot.milestoneId, milestone.id))
    .where(and(eq(milestone.seriesId, row.id), isNotNull(milestone.roundGymId)));
  const keepsRound = (id: string | null) => input.milestones.find((kept) => kept.id === id)?.mark === "round";
  const unrounded = current.filter((m) => opened.some((r) => r.milestoneId === m.id) && !keepsRound(m.id)).map((m) => m.name);
  if (unrounded.length > 0) return c.json({ error: t(c).roundsAt(unrounded) }, 409);
  const stranded = submitted.filter((one) => !keepsRound(one.milestoneId)).map((one) => one.name);
  if (stranded.length > 0) return c.json({ error: t(c).moveSnapshots(stranded) }, 409);
  write((tx) => {
    if (dropped.length > 0) tx.delete(milestone).where(inArray(milestone.id, dropped.map((m) => m.id))).run();
    dropEmptyRoundPcs(tx, row.id);
    placeMilestones(tx, row.id, input.milestones.map((m) => ({ id: m.id ?? crypto.randomUUID(), name: m.name, mark: m.mark })), roundPcMilestones(tx, row.id));
  });
  return c.json(await adminView(row));
});

adminSeries.post("/:id/start", async (c) => {
  const row = await findSeries(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  if (row.state !== "draft") return c.json({ error: t(c).draftStarts }, 409);
  const view = await adminView(row, says(CHECKLIST_TEXT)(c));
  const missing = view.checklist.filter((item) => !item.done);
  if (missing.length > 0) return c.json({ error: t(c).missing(missing.map((item) => item.label.toLowerCase())) }, 409);
  try {
    const started = write((tx) =>
      tx
        .update(series)
        .set({ state: "running", startedAt: new Date() })
        .where(and(eq(series.id, row.id), eq(series.state, "draft")))
        .returning()
        .get(),
    );
    if (!started) return c.json({ error: t(c).draftStarts }, 409);
    return c.json(await adminView(started));
  } catch (error) {
    if (violates(error, "unique", "series.state")) return c.json({ error: t(c).anotherRunning }, 409);
    throw error;
  }
});

adminSeries.post("/:id/finish", async (c) => {
  const finished = write((tx) => {
    const now = new Date();
    const done = tx
      .update(series)
      .set({ state: "finished", finishedAt: now })
      .where(and(eq(series.id, c.req.param("id")), eq(series.state, "running")))
      .returning()
      .get();
    if (done) tx.update(gameAction).set({ outcome: "unapplied", closedAt: now, reason: FINISHED_REASON }).where(and(eq(gameAction.seriesId, done.id), isNull(gameAction.outcome))).run();
    return done;
  });
  if (!finished) return c.json({ error: t(c).runningFinishes }, 409);
  return c.json(await adminView(finished));
});

adminSeries.delete("/:id", async (c) => {
  const row = await findSeries(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  if (row.hidden) {
    if (!(await deleteHiddenSeries(row.id))) return c.json({ error: t(c).draftDeleted }, 409);
    await reloadShowdownFormats();
    return c.json({});
  }
  const [deleted] = await db
    .delete(series)
    .where(and(eq(series.id, c.req.param("id")), eq(series.state, "draft")))
    .returning({ id: series.id });
  if (!deleted) return c.json({ error: t(c).draftDeleted }, 409);
  await reloadShowdownFormats();
  return c.json({});
});
