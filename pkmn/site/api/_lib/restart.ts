import { and, asc, desc, eq, isNull, ne } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { TOURNAMENT_PC_KIND, RESET_KIND, type ResetData } from "../../shared/feed.js";
import type { RestartDone, RestartPage } from "../../shared/restart.js";
import { giveTournamentTeams } from "./tournament.js";
import { db, type Reader, write } from "./db.js";
import { says } from "./i18n.js";
import { dropIfUnused } from "./ingest.js";
import { giveRoundTeams } from "./rounds.js";
import { gameAction, milestone, playerState, save, series, seriesEvent, snapshot } from "./schema.js";
import { findShown, plays, viewer } from "./series-data.js";
import { copySuffix, freezeLivePc, standsOn, startOver } from "./teams.js";

const t = says({
  en: {
    signIn: "Sign in first",
    noSeries: "No such series",
    notPlayer: "You don't play this series",
    notOffered: "Progress can be reset only in a running series the game syncs",
    tournamentPc: "You have already submitted your PC for the tournament: your run is over",
  },
  es: {
    signIn: "Inicia sesión primero",
    noSeries: "Esa serie no existe",
    notPlayer: "No juegas esta serie",
    notOffered: "Solo se puede reiniciar el progreso en una serie en curso que el juego sincroniza",
    tournamentPc: "Ya has enviado tu PC para el torneo: tu partida ha terminado",
  },
});

const CLOSED_REASON = "progress reset";

const ofPlayer = (seriesId: string, userId: string) => and(eq(seriesEvent.seriesId, seriesId), eq(seriesEvent.userId, userId));

export function lastReset(tx: Reader, seriesId: string, userId: string): Date | null {
  return (
    tx
      .select({ at: seriesEvent.at })
      .from(seriesEvent)
      .where(and(ofPlayer(seriesId, userId), eq(seriesEvent.kind, RESET_KIND)))
      .orderBy(desc(seriesEvent.at))
      .limit(1)
      .get()?.at ?? null
  );
}

const submitted = (tx: Reader, seriesId: string, userId: string) =>
  tx
    .select({ id: seriesEvent.id })
    .from(seriesEvent)
    .where(and(ofPlayer(seriesId, userId), eq(seriesEvent.kind, TOURNAMENT_PC_KIND)))
    .limit(1)
    .get() !== undefined;

function snapshotsOf(tx: Reader, seriesId: string, userId: string) {
  return tx
    .select({ id: snapshot.id, milestone: milestone.name, fileKey: snapshot.fileKey, rolledKey: snapshot.rolledKey })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, seriesId), eq(save.userId, userId)))
    .orderBy(asc(milestone.position))
    .all()
    .map((row) => ({ ...row, stands: standsOn(tx, row.id, true) !== null }));
}

async function target(c: Context) {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findShown(c.req.param("number") ?? "", reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  if (!(await plays(row.id, reader.id))) return c.json({ error: t(c).notPlayer }, 404);
  return { seriesId: row.id, userId: reader.id };
}

function offered(tx: Reader, seriesId: string): boolean {
  const row = tx.select({ state: series.state, ingestion: series.ingestion }).from(series).where(eq(series.id, seriesId)).get();
  return row?.state === "running" && row.ingestion === "automatic";
}

type Refusal = "notOffered" | "tournamentPc";

type Reset = { at: Date; kept: string[]; keys: (string | null)[] };

function resetProgress(seriesId: string, userId: string, suffix: string): Reset | Refusal {
  return write((tx): Reset | Refusal => {
    if (!offered(tx, seriesId)) return "notOffered";
    if (submitted(tx, seriesId, userId)) return "tournamentPc";
    const at = new Date();
    const held = snapshotsOf(tx, seriesId, userId);
    const dropped = held.filter((one) => !one.stands);
    for (const { id } of dropped) {
      startOver(tx, seriesId, id, suffix, null);
      tx.delete(snapshot).where(eq(snapshot.id, id)).run();
    }
    freezeLivePc(tx, seriesId, userId);
    giveRoundTeams(tx, seriesId);
    giveTournamentTeams(tx, seriesId);
    tx.update(save)
      .set({ progressId: null, progressSetBy: null, progressSetAt: null, hatchedSet: null, hatchedSetBy: null, hatchedSetAt: null, hatchedImported: false })
      .where(and(eq(save.seriesId, seriesId), eq(save.userId, userId)))
      .run();
    tx.delete(seriesEvent)
      .where(and(ofPlayer(seriesId, userId), ne(seriesEvent.kind, RESET_KIND)))
      .run();
    tx.delete(playerState)
      .where(and(eq(playerState.seriesId, seriesId), eq(playerState.userId, userId)))
      .run();
    tx.update(gameAction)
      .set({ outcome: "unapplied", closedAt: at, failure: CLOSED_REASON })
      .where(and(eq(gameAction.seriesId, seriesId), eq(gameAction.userId, userId), isNull(gameAction.outcome)))
      .run();
    tx.insert(seriesEvent)
      .values({ id: `${seriesId}.${userId}.${RESET_KIND}-${crypto.randomUUID()}`, seriesId, userId, kind: RESET_KIND, at, data: {} satisfies ResetData })
      .run();
    return { at, kept: held.filter((one) => one.stands).map((one) => one.milestone), keys: dropped.flatMap((one) => [one.fileKey, one.rolledKey]) };
  });
}

export const restarts = new Hono();

restarts.get("/:number/restart", async (c) => {
  c.header("cache-control", "private, no-store");
  const found = await target(c);
  if (found instanceof Response) return found;
  const { seriesId, userId } = found;
  const page: RestartPage = {
    offered: offered(db, seriesId),
    tournamentPc: submitted(db, seriesId, userId),
    kept: snapshotsOf(db, seriesId, userId).flatMap((one) => (one.stands ? [one.milestone] : [])),
    last: lastReset(db, seriesId, userId)?.toISOString() ?? null,
  };
  return c.json(page);
});

restarts.post("/:number/restart", async (c) => {
  const found = await target(c);
  if (found instanceof Response) return found;
  const done = resetProgress(found.seriesId, found.userId, copySuffix(c));
  if (typeof done === "string") return c.json({ error: t(c)[done] }, 409);
  for (const key of done.keys) await dropIfUnused(key);
  return c.json({ kept: done.kept, at: done.at.toISOString() } satisfies RestartDone);
});
