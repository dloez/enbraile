import { createHmac, timingSafeEqual } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { feedEvent } from "../../shared/feed.js";
import { SYNC_FUTURE_MS, SYNC_GEN, SYNC_KEY_HEADER, SYNC_MOST_BYTES, SYNC_SIGNATURE_HEADER, type SyncActions, type SyncAnswer, syncUpload, UNAPPLIED_KIND, unappliedData, withItemIds } from "../../shared/sync.js";
import { settingsFileOf } from "../../shared/series-settings.js";
import { db, type Reader, write } from "./db.js";
import { says } from "./i18n.js";
import { gameAction, playerKey, playerState, series, seriesEvent, seriesSettings } from "./schema.js";
import { heldOf } from "./settings.js";

const t = says({
  en: {
    unsigned: "This request is not signed with a held key",
    tooBig: "This upload is too big",
    notOpen: "This series takes no uploads from the game",
    badUpload: "This upload is not one the site reads",
    noSettings: "This series holds no settings",
  },
  es: {
    unsigned: "Esta petición no está firmada con una clave vigente",
    tooBig: "Esta subida es demasiado grande",
    notOpen: "Esta serie no acepta subidas del juego",
    badUpload: "El sitio no puede leer esta subida",
    noSettings: "Esta serie no tiene ajustes",
  },
});

export const SYNC_PATH = /^\/api\/series\/[^/]+\/sync$/;

export const SYNC_SETTINGS_PATH = /^\/api\/series\/[^/]+\/sync\/settings$/;

export const SYNC_ACTIONS_PATH = /^\/api\/series\/[^/]+\/sync\/actions$/;

function storedEventId(seriesId: string, userId: string, id: string): string {
  return `${seriesId}.${userId}.${id}`;
}

function signedBy(secret: string, raw: Uint8Array, signature: string): boolean {
  if (!/^[0-9a-f]{64}$/i.test(signature)) return false;
  const want = createHmac("sha256", secret).update(raw).digest();
  return timingSafeEqual(want, Buffer.from(signature, "hex"));
}

function signatureOf(secret: string, text: string): string {
  return createHmac("sha256", secret).update(text, "utf8").digest("hex");
}

export function waitingActions(tx: Reader, seriesId: string, userId: string) {
  return tx
    .select({ id: gameAction.id, kind: gameAction.kind, personalId: gameAction.personalId })
    .from(gameAction)
    .where(and(eq(gameAction.seriesId, seriesId), eq(gameAction.userId, userId), isNull(gameAction.outcome)))
    .orderBy(gameAction.queuedAt)
    .all();
}

async function heldKey(keyId: string) {
  if (!keyId) return null;
  const [key] = await db
    .select({ secret: playerKey.secret, seriesId: playerKey.seriesId, userId: playerKey.userId, number: series.number, ingestion: series.ingestion, state: series.state })
    .from(playerKey)
    .innerJoin(series, eq(series.id, playerKey.seriesId))
    .where(and(eq(playerKey.id, keyId), isNull(playerKey.revokedAt)));
  return key ?? null;
}

function oldSettingsOf(running: number, current: number | null, answered: number | null, since: Date | null, now: Date): Date | null {
  if (current === null || running >= current) return null;
  if (answered !== null && running < answered) return since ?? now;
  return since;
}

function heldAt(seconds: number, now: number): Date {
  return new Date(Math.min(seconds * 1000, now + SYNC_FUTURE_MS));
}

async function rawBody(request: Request): Promise<Uint8Array | null> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > SYNC_MOST_BYTES) return null;
  const raw = new Uint8Array(await request.arrayBuffer());
  return raw.length > SYNC_MOST_BYTES ? null : raw;
}

export const sync = new Hono();

sync.post("/:number/sync", async (c) => {
  const keyId = c.req.header(SYNC_KEY_HEADER) ?? "";
  const signature = c.req.header(SYNC_SIGNATURE_HEADER) ?? "";
  const raw = await rawBody(c.req.raw);
  if (!raw) return c.json({ error: t(c).tooBig }, 413);
  const key = await heldKey(keyId);
  if (!key || String(key.number) !== c.req.param("number") || !signedBy(key.secret, raw, signature)) return c.json({ error: t(c).unsigned }, 401);
  if (key.ingestion !== "automatic" || key.state === "draft") return c.json({ error: t(c).notOpen }, 409);
  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
  } catch {
    return c.json({ error: t(c).badUpload }, 400);
  }
  const upload = syncUpload.safeParse(data);
  if (!upload.success) return c.json({ error: t(c).badUpload }, 400);
  const now = Date.now();
  const refused: string[] = [];
  const unapplied: { id: string; action: string; reason: string; at: Date }[] = [];
  const rows = upload.data.events.flatMap((event) => {
    if (event.kind === UNAPPLIED_KIND) {
      const read = unappliedData.safeParse(event.data);
      if (read.success) unapplied.push({ id: event.id, action: read.data.action, reason: read.data.reason, at: heldAt(event.at, now) });
      else refused.push(event.id);
      return [];
    }
    const read = feedEvent.safeParse({ kind: event.kind, data: event.data });
    if (!read.success) {
      refused.push(event.id);
      return [];
    }
    return [
      {
        sent: event.id,
        row: { id: storedEventId(key.seriesId, key.userId, event.id), seriesId: key.seriesId, userId: key.userId, kind: read.data.kind, at: heldAt(event.at, now), data: read.data.data },
        action: read.data.kind === "revive" ? read.data.data.action : null,
      },
    ];
  });
  const { available, dexFor } = await import("../../shared/dex.js");
  const items = dexFor(SYNC_GEN).items;
  const state = withItemIds(upload.data.state, (item) => {
    const found = items.get(item);
    return available(found) ? found.id : null;
  });
  const stateAt = heldAt(upload.data.at, now);
  const sentLast = upload.data.events.at(-1)?.id ?? null;
  const running = upload.data.settings;
  const answer = write((tx) => {
    const ofPlayer = (action: string) => and(eq(gameAction.id, action), eq(gameAction.seriesId, key.seriesId), eq(gameAction.userId, key.userId));
    for (const { sent, row, action } of rows) {
      if (action !== null) {
        const held = tx.select({ outcome: gameAction.outcome, eventId: gameAction.eventId }).from(gameAction).where(ofPlayer(action)).get();
        if (!held || (held.outcome !== null && !(held.outcome === "applied" && held.eventId === row.id))) {
          refused.push(sent);
          continue;
        }
        if (held.outcome === null) tx.update(gameAction).set({ outcome: "applied", closedAt: row.at, eventId: row.id }).where(ofPlayer(action)).run();
      }
      tx.insert(seriesEvent).values(row).onConflictDoNothing({ target: seriesEvent.id }).run();
    }
    for (const one of unapplied)
      tx.update(gameAction)
        .set({ outcome: "unapplied", closedAt: one.at, reason: one.reason })
        .where(and(ofPlayer(one.action), isNull(gameAction.outcome)))
        .run();
    const current =
      tx.select({ version: seriesSettings.version }).from(seriesSettings).where(eq(seriesSettings.seriesId, key.seriesId)).orderBy(desc(seriesSettings.version)).limit(1).get()?.version ?? null;
    const held = tx
      .select({ stateAt: playerState.stateAt, lastEvent: playerState.lastEvent, answeredVersion: playerState.answeredVersion, oldSettingsAt: playerState.oldSettingsAt })
      .from(playerState)
      .where(and(eq(playerState.seriesId, key.seriesId), eq(playerState.userId, key.userId)))
      .get();
    const lastEvent = sentLast ?? held?.lastEvent ?? null;
    const newer = !held || stateAt.getTime() >= held.stateAt.getTime();
    const oldSettingsAt = oldSettingsOf(running, current, held?.answeredVersion ?? null, held?.oldSettingsAt ?? null, new Date(now));
    const versions = { settingsVersion: running, answeredVersion: current, oldSettingsAt };
    tx.insert(playerState)
      .values({ seriesId: key.seriesId, userId: key.userId, state, stateAt, lastEvent, syncedAt: new Date(now), ...versions })
      .onConflictDoUpdate({
        target: [playerState.seriesId, playerState.userId],
        set: newer ? { state, stateAt, lastEvent, syncedAt: new Date(now), ...versions } : { lastEvent, syncedAt: new Date(now), ...versions },
      })
      .run();
    const actions = waitingActions(tx, key.seriesId, key.userId).map((row) => row.id);
    return { last: lastEvent, refused, settings: current, actions } satisfies SyncAnswer;
  });
  if (refused.length) console.warn(`sync: refused events ${refused.join(", ")} of player ${key.userId} in series ${key.number}`);
  return c.json(answer);
});

async function signedGet(c: Context) {
  const key = await heldKey(c.req.header(SYNC_KEY_HEADER) ?? "");
  const signature = c.req.header(SYNC_SIGNATURE_HEADER) ?? "";
  if (!key || String(key.number) !== c.req.param("number") || !signedBy(key.secret, new TextEncoder().encode(c.req.path), signature)) return c.json({ error: t(c).unsigned }, 401);
  if (key.ingestion !== "automatic" || key.state === "draft") return c.json({ error: t(c).notOpen }, 409);
  return key;
}

function signedJson(c: Context, secret: string, text: string) {
  return c.body(text, 200, { "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store", [SYNC_SIGNATURE_HEADER]: signatureOf(secret, text) });
}

sync.get("/:number/sync/settings", async (c) => {
  const key = await signedGet(c);
  if (key instanceof Response) return key;
  const held = await heldOf(key.seriesId);
  if (!held) return c.json({ error: t(c).noSettings }, 404);
  return signedJson(c, key.secret, JSON.stringify(settingsFileOf(held.version, held.settings)));
});

sync.get("/:number/sync/actions", async (c) => {
  const key = await signedGet(c);
  if (key instanceof Response) return key;
  const actions = waitingActions(db, key.seriesId, key.userId);
  return signedJson(c, key.secret, JSON.stringify({ actions } satisfies SyncActions));
});

