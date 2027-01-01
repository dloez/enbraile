import { fightReplay, sharedReplay } from "../../shared/fight-replay.js";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { actionOf, TOURNAMENT_PC_KIND, seriesEventOf, type SeriesEventOf, TRAINER_KIND } from "../../shared/feed.js";
import type { ReleaseManifest } from "../../shared/games.js";
import { epilogueOf, suggestMilestone } from "../../shared/save-upload.js";
import type { MilestoneMark } from "../../shared/series.js";
import {
  GAME_NATURES,
  MILESTONE_EVENT_KINDS,
  snapshotOfState,
  SYNC_FUTURE_MS,
  SYNC_GEN,
  SYNC_KEY_HEADER,
  SYNC_MILESTONE_MOST_BYTES,
  SYNC_MOST_BYTES,
  SYNC_SIGNATURE_HEADER,
  type SyncAction,
  type SyncActions,
  type SyncAnswer,
  type SyncMilestoneAnswer,
  type SyncState,
  type SyncSubmit,
  type SyncSubmitAnswer,
  type SyncUpload,
  syncMilestone,
  syncSubmit,
  syncUpload,
  TEAM_CHANGE_EVENT,
  TEAM_CHANGE_KINDS,
  teamChangeData,
  UNAPPLIED_KIND,
  unappliedData,
  withItemIds,
} from "../../shared/sync.js";
import { settingsFileOf } from "../../shared/series-settings.js";
import { keepFight, shareFight } from "./battle-replays.js";
import { db, type Reader, write } from "./db.js";
import { says } from "./i18n.js";
import { updateFor } from "./player-keys.js";
import { type GameSave, keepGameMilestone, submitTournamentPc } from "./ingest.js";
import { game, gameAction, playerKey, playerState, save, series, seriesEvent, seriesSettings, snapshot, team, showdownBattle } from "./schema.js";
import { standing } from "./team-changes.js";
import { followLivePc } from "./teams.js";
import { lastReset } from "./restart.js";
import { milestonesOf } from "./series-data.js";
import { heldOf } from "./settings.js";

const t = says({
  en: {
    unsigned: "This request is not signed with a held key",
    tooBig: "This upload is too big",
    notOpen: "This series takes no uploads from the game",
    badUpload: "This upload is not one the site reads",
    noSettings: "This series holds no settings",
    noRelease: "This series' game holds no package release",
    releaseChanged: "The release changed since this manifest was fetched",
  },
  es: {
    unsigned: "Esta petición no está firmada con una clave vigente",
    tooBig: "Esta subida es demasiado grande",
    notOpen: "Esta serie no acepta subidas del juego",
    badUpload: "El sitio no puede leer esta subida",
    noSettings: "Esta serie no tiene ajustes",
    noRelease: "El juego de esta serie no tiene release del paquete",
    releaseChanged: "La release ha cambiado desde que se pidió este manifiesto",
  },
});

export const SYNC_PATH = /^\/api\/series\/[^/]+\/sync$/;

export const SYNC_MILESTONE_PATH = /^\/api\/series\/[^/]+\/sync\/milestone$/;

export const SYNC_SUBMIT_PATH = /^\/api\/series\/[^/]+\/sync\/submit$/;

export const SYNC_SETTINGS_PATH = /^\/api\/series\/[^/]+\/sync\/settings$/;

export const SYNC_ACTIONS_PATH = /^\/api\/series\/[^/]+\/sync\/actions$/;

export const SYNC_RELEASE_PATH = /^\/api\/series\/[^/]+\/sync\/release(?:\/[0-9a-f]{64})?$/;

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
    .select({ id: gameAction.id, kind: gameAction.kind, personalId: gameAction.personalId, gift: gameAction.gift, change: gameAction.change })
    .from(gameAction)
    .leftJoin(team, eq(team.id, gameAction.teamId))
    .where(and(eq(gameAction.seriesId, seriesId), eq(gameAction.userId, userId), isNull(gameAction.outcome), standing()))
    .orderBy(gameAction.queuedAt)
    .all();
}

const natureOf = (id: string) => GAME_NATURES.find((nature) => nature.toLowerCase() === id);

function sentAction({ id, personalId, gift, change }: ReturnType<typeof waitingActions>[number]): SyncAction[] {
  if (gift?.kind === "giftItem") return [{ id, kind: gift.kind, item: gift.item.item, count: gift.count, ...(gift.move ? { move: gift.move } : {}) }];
  if (gift?.kind === "giftEgg") return [{ id, kind: gift.kind }];
  if (gift) return [{ ...gift, id, species: gift.species.id, form: gift.form.form, ability: gift.ability?.id ?? null, moves: gift.moves.map((move) => move.id) }];
  if (personalId === null) return [];
  if (change?.kind === "changeAbility") return [{ id, kind: change.kind, personalId, ability: change.ability, setas: change.setas }];
  if (change) {
    const nature = natureOf(change.nature);
    return nature ? [{ id, kind: change.kind, personalId, nature }] : [];
  }
  return [{ id, kind: "revive", personalId }];
}

async function heldKey(keyId: string) {
  if (!keyId) return null;
  const [key] = await db
    .select({ secret: playerKey.secret, seriesId: playerKey.seriesId, userId: playerKey.userId, number: series.number, ingestion: series.ingestion, state: series.state, minimum: series.minPackageVersion })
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

async function rawBody(request: Request, most = SYNC_MOST_BYTES): Promise<Uint8Array | null> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > most) return null;
  const raw = new Uint8Array(await request.arrayBuffer());
  return raw.length > most ? null : raw;
}

function parsedJson(raw: Uint8Array): unknown {
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
  } catch {
    return undefined;
  }
}

async function stateWithItemIds(state: SyncState): Promise<SyncState> {
  const { available, dexFor } = await import("../../shared/dex.js");
  const items = dexFor(SYNC_GEN).items;
  return withItemIds(state, (item) => {
    const found = items.get(item);
    return available(found) ? found.id : null;
  });
}

const CHECKPOINT_TRAINER = "CINTIA";

const CHECKPOINT_MILESTONE = "Cámaras de Reflexión";

export function milestoneOfEvent(milestones: readonly { name: string; mark: MilestoneMark }[], event: SeriesEventOf): string | null {
  if (event.kind === "gym") return suggestMilestone(milestones, { badges: event.data.badge, hallOfFame: null });
  if (event.kind === "arma") return milestones.find((m) => m.mark === "league")?.name ?? null;
  if (event.kind === TRAINER_KIND && event.data.type === CHECKPOINT_TRAINER) return milestones.find((m) => m.name === CHECKPOINT_MILESTONE)?.name ?? null;
  return null;
}

type HeldKey = NonNullable<Awaited<ReturnType<typeof heldKey>>>;

const dropped = (key: HeldKey, what: string, at: Date, reset: Date) =>
  console.warn(`sync: dropped ${what} of player ${key.userId} in series ${key.number}, dated ${at.toISOString()}, before their reset of ${reset.toISOString()}`);

function sharedOf(key: HeldKey, data: unknown): string | null {
  const id = sharedReplay(data);
  return id === null ? null : storedEventId(key.seriesId, key.userId, id);
}

async function fightsOf(rows: { row: { id: string }; replay: string | null; replayOf: string | null }[]): Promise<Map<string, typeof showdownBattle.$inferInsert>> {
  const wanted = [...new Set(rows.flatMap(({ row, replay, replayOf }) => (replay !== null ? [row.id] : replayOf !== null ? [replayOf] : [])))];
  if (!wanted.length) return new Map();
  const fights = new Map<string, typeof showdownBattle.$inferInsert>();
  for (const held of await db.select().from(showdownBattle).where(inArray(showdownBattle.eventId, wanted))) if (held.eventId !== null) fights.set(held.eventId, held);
  for (const { row, replay } of rows) if (replay !== null && !fights.has(row.id)) fights.set(row.id, await keepFight(row.id, replay));
  for (const { row, replay, replayOf } of rows) {
    const shared = replay === null && replayOf !== null ? fights.get(replayOf) : undefined;
    if (shared) fights.set(row.id, shareFight(row.id, shared));
  }
  return fights;
}

async function record(key: HeldKey, upload: SyncUpload): Promise<SyncAnswer> {
  const now = Date.now();
  const refused: string[] = [];
  const unapplied: { id: string; action: string; reason: string; at: Date }[] = [];
  const changed: { action: string; at: Date }[] = [];
  const rows = upload.events.flatMap((event) => {
    if (event.kind === TEAM_CHANGE_EVENT) {
      const read = teamChangeData.safeParse(event.data);
      if (read.success) changed.push({ action: read.data.action, at: heldAt(event.at, now) });
      else refused.push(event.id);
      return [];
    }
    if (event.kind === UNAPPLIED_KIND) {
      const read = unappliedData.safeParse(event.data);
      if (read.success) unapplied.push({ id: event.id, action: read.data.action, reason: read.data.reason, at: heldAt(event.at, now) });
      else refused.push(event.id);
      return [];
    }
    const read = seriesEventOf.safeParse({ kind: event.kind, data: event.data });
    if (!read.success) {
      refused.push(event.id);
      return [];
    }
    return [
      {
        sent: event.id,
        row: { id: storedEventId(key.seriesId, key.userId, event.id), seriesId: key.seriesId, userId: key.userId, kind: read.data.kind, at: heldAt(event.at, now), data: read.data.data },
        action: actionOf(read.data),
        replay: fightReplay(event.data),
        replayOf: sharedOf(key, event.data),
      },
    ];
  });
  const fights = await fightsOf(rows);
  const state = await stateWithItemIds(upload.state);
  const stateAt = heldAt(upload.at, now);
  const sentLast = upload.events.at(-1)?.id ?? null;
  const running = upload.settings;
  const answer = write((tx) => {
    const ofPlayer = (action: string) => and(eq(gameAction.id, action), eq(gameAction.seriesId, key.seriesId), eq(gameAction.userId, key.userId));
    const reset = lastReset(tx, key.seriesId, key.userId);
    const old = (what: string, at: Date) => {
      if (reset === null || at >= reset) return false;
      dropped(key, what, at, reset);
      return true;
    };
    for (const { sent, row, action } of rows) {
      if (old(`event ${sent}`, row.at)) continue;
      if (action !== null) {
        const held = tx.select({ kind: gameAction.kind, outcome: gameAction.outcome, eventId: gameAction.eventId }).from(gameAction).where(ofPlayer(action)).get();
        if (!held || held.kind !== row.kind || (held.outcome !== null && !(held.outcome === "applied" && held.eventId === row.id))) {
          refused.push(sent);
          continue;
        }
        if (held.outcome === null) tx.update(gameAction).set({ outcome: "applied", closedAt: row.at, eventId: row.id }).where(ofPlayer(action)).run();
      }
      tx.insert(seriesEvent).values(row).onConflictDoNothing({ target: seriesEvent.id }).run();
      const fight = fights.get(row.id);
      if (fight) tx.insert(showdownBattle).values(fight).onConflictDoNothing().run();
    }
    for (const one of changed)
      tx.update(gameAction)
        .set({ outcome: "applied", closedAt: one.at })
        .where(and(ofPlayer(one.action), inArray(gameAction.kind, [...TEAM_CHANGE_KINDS]), isNull(gameAction.outcome)))
        .run();
    for (const one of unapplied)
      tx.update(gameAction)
        .set({ outcome: "unapplied", closedAt: one.at, failure: one.reason })
        .where(and(ofPlayer(one.action), isNull(gameAction.outcome)))
        .run();
    const current =
      tx.select({ version: seriesSettings.version }).from(seriesSettings).where(eq(seriesSettings.seriesId, key.seriesId)).orderBy(desc(seriesSettings.version)).limit(1).get()?.version ?? null;
    const held = tx
      .select({ state: playerState.state, stateAt: playerState.stateAt, lastEvent: playerState.lastEvent, answeredVersion: playerState.answeredVersion, oldSettingsAt: playerState.oldSettingsAt })
      .from(playerState)
      .where(and(eq(playerState.seriesId, key.seriesId), eq(playerState.userId, key.userId)))
      .get();
    const lastEvent = sentLast ?? held?.lastEvent ?? null;
    const oldState = old("a state", stateAt);
    const newer = !held || stateAt.getTime() >= held.stateAt.getTime();
    const oldSettingsAt = oldSettingsOf(running, current, held?.answeredVersion ?? null, held?.oldSettingsAt ?? null, new Date(now));
    const versions = { packageVersion: upload.package, settingsVersion: running, answeredVersion: current, oldSettingsAt };
    if (!oldState)
      tx.insert(playerState)
        .values({ seriesId: key.seriesId, userId: key.userId, state, stateAt, lastEvent, syncedAt: new Date(now), ...versions })
        .onConflictDoUpdate({
          target: [playerState.seriesId, playerState.userId],
          set: newer ? { state, stateAt, lastEvent, syncedAt: new Date(now), ...versions } : { lastEvent, syncedAt: new Date(now), ...versions },
        })
        .run();
    if (!oldState && newer && held) followLivePc(tx, key.seriesId, key.userId, held.state, state);
    const actions = waitingActions(tx, key.seriesId, key.userId).map((row) => row.id);
    const submitted =
      tx
        .select({ id: seriesEvent.id })
        .from(seriesEvent)
        .where(and(eq(seriesEvent.seriesId, key.seriesId), eq(seriesEvent.userId, key.userId), eq(seriesEvent.kind, TOURNAMENT_PC_KIND)))
        .limit(1)
        .get() !== undefined;
    return { last: lastEvent, refused, settings: current, actions, outdated: null, finished: false, submitted } satisfies SyncAnswer;
  });
  if (refused.length) console.warn(`sync: refused events ${refused.join(", ")} of player ${key.userId} in series ${key.number}`);
  return answer;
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
  if (key.state === "finished") return c.json({ last: null, refused: [], settings: null, actions: [], outdated: null, finished: true, submitted: false } satisfies SyncAnswer);
  const upload = syncUpload.safeParse(parsedJson(raw));
  if (!upload.success) return c.json({ error: t(c).badUpload }, 400);
  if (key.minimum !== null && upload.data.package < key.minimum) {
    console.warn(`sync: refused an upload of package v${upload.data.package}, below v${key.minimum}, of player ${key.userId} in series ${key.number}`);
    return c.json({ last: null, refused: [], settings: null, actions: [], outdated: key.minimum, finished: false, submitted: false } satisfies SyncAnswer);
  }
  return c.json(await record(key, upload.data));
});

sync.post("/:number/sync/milestone", async (c) => {
  const keyId = c.req.header(SYNC_KEY_HEADER) ?? "";
  const signature = c.req.header(SYNC_SIGNATURE_HEADER) ?? "";
  const raw = await rawBody(c.req.raw, SYNC_MILESTONE_MOST_BYTES);
  if (!raw) return c.json({ error: t(c).tooBig }, 413);
  const key = await heldKey(keyId);
  if (!key || String(key.number) !== c.req.param("number") || !signedBy(key.secret, raw, signature)) return c.json({ error: t(c).unsigned }, 401);
  if (key.ingestion !== "automatic" || key.state === "draft") return c.json({ error: t(c).notOpen }, 409);
  if (key.state === "finished") return c.json({ milestone: null, kept: false, finished: true } satisfies SyncMilestoneAnswer);
  const upload = syncMilestone.safeParse(parsedJson(raw));
  if (!upload.success) return c.json({ error: t(c).badUpload }, 400);
  const [stored] = await db
    .select({ kind: seriesEvent.kind, data: seriesEvent.data, at: seriesEvent.at })
    .from(seriesEvent)
    .where(and(eq(seriesEvent.id, storedEventId(key.seriesId, key.userId, upload.data.event)), inArray(seriesEvent.kind, MILESTONE_EVENT_KINDS)));
  const event = stored ? seriesEventOf.safeParse({ kind: stored.kind, data: stored.data }) : undefined;
  const milestones = await milestonesOf(key.seriesId);
  const name = stored && event?.success ? milestoneOfEvent(milestones, event.data) : null;
  const target = milestones.find((m) => m.name === name);
  if (!stored || !target) {
    console.warn(`sync: no milestone for event ${upload.data.event} of player ${key.userId} in series ${key.number}`);
    return c.json({ milestone: null, kept: false, finished: false } satisfies SyncMilestoneAnswer);
  }
  const [held] = await db
    .select({ id: snapshot.id })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .where(and(eq(save.seriesId, key.seriesId), eq(save.userId, key.userId), eq(snapshot.milestoneId, target.id)));
  if (held) return c.json({ milestone: target.name, kept: false, finished: false } satisfies SyncMilestoneAnswer);
  const kept = await keepGameMilestone(await gameSaveOf(key, upload.data, stored.at), target.id);
  return c.json({ milestone: target.name, kept, finished: false } satisfies SyncMilestoneAnswer);
});

const NOTHING_TAKEN = { last: null, refused: [], settings: null, actions: [], outdated: null, finished: false, submitted: false, milestone: null, kept: false, closed: false } satisfies SyncSubmitAnswer;

async function gameSaveOf(key: HeldKey, saved: Pick<SyncSubmit, "state" | "save" | "file">, takenAt: Date): Promise<GameSave> {
  return {
    seriesId: key.seriesId,
    userId: key.userId,
    data: snapshotOfState(await stateWithItemIds(saved.state)),
    save: new Uint8Array(Buffer.from(saved.save, "base64")),
    saveName: saved.file,
    takenAt,
  };
}

sync.post("/:number/sync/submit", async (c) => {
  const keyId = c.req.header(SYNC_KEY_HEADER) ?? "";
  const signature = c.req.header(SYNC_SIGNATURE_HEADER) ?? "";
  const raw = await rawBody(c.req.raw, SYNC_MILESTONE_MOST_BYTES);
  if (!raw) return c.json({ error: t(c).tooBig }, 413);
  const key = await heldKey(keyId);
  if (!key || String(key.number) !== c.req.param("number") || !signedBy(key.secret, raw, signature)) return c.json({ error: t(c).unsigned }, 401);
  if (key.ingestion !== "automatic" || key.state === "draft") return c.json({ error: t(c).notOpen }, 409);
  if (key.state === "finished") return c.json({ ...NOTHING_TAKEN, finished: true } satisfies SyncSubmitAnswer);
  const upload = syncSubmit.safeParse(parsedJson(raw));
  if (!upload.success) return c.json({ error: t(c).badUpload }, 400);
  if (key.minimum !== null && upload.data.package < key.minimum) return c.json({ ...NOTHING_TAKEN, outdated: key.minimum } satisfies SyncSubmitAnswer);
  const at = heldAt(upload.data.at, Date.now());
  const reset = lastReset(db, key.seriesId, key.userId);
  const old = reset !== null && at < reset;
  if (old) dropped(key, "a submitted PC", at, reset);
  if (old) return c.json({ ...NOTHING_TAKEN, closed: true } satisfies SyncSubmitAnswer);
  const target = epilogueOf(await milestonesOf(key.seriesId));
  if (!target) {
    console.warn(`sync: series ${key.number} has no milestone after its league for the PC player ${key.userId} submitted`);
    return c.json(NOTHING_TAKEN);
  }
  const milestone = await submitTournamentPc(await gameSaveOf(key, upload.data, at), target.id);
  if (milestone === null) return c.json({ ...NOTHING_TAKEN, closed: true } satisfies SyncSubmitAnswer);
  return c.json({ ...(await record(key, upload.data)), milestone, kept: true, closed: false } satisfies SyncSubmitAnswer);
});

async function signedGet(c: Context, finished = false) {
  const key = await heldKey(c.req.header(SYNC_KEY_HEADER) ?? "");
  const signature = c.req.header(SYNC_SIGNATURE_HEADER) ?? "";
  if (!key || String(key.number) !== c.req.param("number") || !signedBy(key.secret, new TextEncoder().encode(c.req.path), signature)) return c.json({ error: t(c).unsigned }, 401);
  if (key.ingestion !== "automatic" || key.state === "draft" || (key.state === "finished" && !finished)) return c.json({ error: t(c).notOpen }, 409);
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
  const actions = waitingActions(db, key.seriesId, key.userId).flatMap(sentAction);
  return signedJson(c, key.secret, JSON.stringify({ actions } satisfies SyncActions));
});

async function playerUpdate(seriesId: string, userId: string) {
  const [row] = await db
    .select({ fileKey: game.fileKey, fileSize: game.fileSize, manifest: game.releaseManifest })
    .from(series)
    .innerJoin(game, eq(game.id, series.gameId))
    .where(eq(series.id, seriesId));
  if (!row?.fileKey || row.fileSize === null || !row.manifest) return null;
  const files = await updateFor(seriesId, { fileKey: row.fileKey, fileSize: row.fileSize }, row.manifest, userId);
  const manifest: ReleaseManifest = {
    build: row.manifest.build,
    packageVersion: row.manifest.packageVersion,
    commit: row.manifest.commit,
    files: files.map((file) => ({ path: file.path, sha256: createHash("sha256").update(file.data).digest("hex"), size: file.data.length })),
  };
  return { text: JSON.stringify(manifest), files };
}

sync.get("/:number/sync/release", async (c) => {
  const key = await signedGet(c, true);
  if (key instanceof Response) return key;
  const update = await playerUpdate(key.seriesId, key.userId);
  if (!update) return c.json({ error: t(c).noRelease }, 404);
  return signedJson(c, key.secret, update.text);
});

sync.get("/:number/sync/release/:manifest{[0-9a-f]{64}}", async (c) => {
  const key = await signedGet(c, true);
  if (key instanceof Response) return key;
  const update = await playerUpdate(key.seriesId, key.userId);
  if (!update) return c.json({ error: t(c).noRelease }, 404);
  if (createHash("sha256").update(update.text, "utf8").digest("hex") !== c.req.param("manifest")) return c.json({ error: t(c).releaseChanged }, 409);
  return c.body(Buffer.concat(update.files.map((file) => file.data)), 200, { "content-type": "application/octet-stream", "cache-control": "private, no-store" });
});
