import { and, eq, isNotNull, or } from "drizzle-orm";
import { EXPORT_REFUSALS, type ExportReport, readExport, type Sheet, type Snapshot } from "../../shared/snapshot.js";
import { db, type Tx, write } from "./db.js";
import { ExportError, itemFromShowdown, type TmRolls, type World } from "./export/export.js";
import { exportZipSlot } from "./export/save-zip.js";
import { deleteObject, putObject, readObject } from "./files.js";
import { cupStarted, giveCupTeams } from "./cup.js";
import { roundPcMilestone } from "./milestones.js";
import { giveRoundTeams, roundPcClosed, roundTeamsOn } from "./rounds.js";
import { enter } from "./save-gate.js";
import { milestone, save, snapshot } from "./schema.js";
import { moveTeams, standInAt, takeStandIn, teamsOn } from "./teams.js";

export type RawSave = {
  seriesId: string;
  userId: string;
  milestoneId: string;
  fileKey: string;
  fileName: string;
  slot: string | null;
  uploadedBy: string | null;
};

export type Ingested = {
  pokemon: number;
  fainted: number;
  replaced: boolean;
  rolled: number | null;
  sideFile: string | null;
  missing: ExportReport | null;
};

export function isExportKey(key: string): boolean {
  return key.endsWith(".json");
}

export function parseExport(file: Uint8Array): { sheet: Sheet; report: ExportReport } {
  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(file));
  } catch {
    throw new ExportError({ en: "This file is not JSON", es: "Este archivo no es JSON" });
  }
  const read = readExport(data, itemFromShowdown);
  if ("refused" in read) throw new ExportError({ en: EXPORT_REFUSALS.en[read.refused], es: EXPORT_REFUSALS.es[read.refused] });
  return read;
}

function fromExport(sheet: Sheet): Snapshot {
  return {
    ...sheet,
    fainted: [],
    bag: [],
    trainer: { name: null, id: null, publicId: null, money: null, badges: [] },
    playTime: null,
    lives: null,
    pokedex: { seen: null, owned: null },
    records: { trainerBattlesWon: null, trainerBattlesLost: null, wildBattlesWon: null, wildBattlesLost: null, blackouts: null },
    hallOfFame: null,
    usedEncounters: [],
    saveSlot: null,
    randomlockeVersion: null,
    notices: [],
  };
}

type Read = { data: Snapshot; world: World | null; tmRolls: TmRolls | null; rolledKey: string | null; rolled: number | null; sideFile: string | null; missing: ExportReport | null };

async function read(raw: RawSave, file: Uint8Array): Promise<Read> {
  if (isExportKey(raw.fileKey)) {
    const { sheet, report } = parseExport(file);
    return { data: fromExport(sheet), world: null, tmRolls: null, rolledKey: null, rolled: null, sideFile: null, missing: report };
  }
  if (!raw.slot) throw new ExportError({ en: "Pick a slot of the zip", es: "Elige una partida del zip" });
  const exported = exportZipSlot(file, raw.slot, await keptRolls(raw.fileKey, raw.slot));
  const rolledKey = `${savePrefix(raw.seriesId, raw.userId)}${crypto.randomUUID()}-rolled.zip`;
  await putObject(rolledKey, exported.rolledZip);
  return { data: exported.snapshot, world: exported.world, tmRolls: exported.tmRolls, rolledKey, rolled: exported.rolled, sideFile: exported.sideFile, missing: null };
}

export function savePrefix(seriesId: string, userId?: string): string {
  return userId ? `saves/${seriesId}/${userId}/` : `saves/${seriesId}/`;
}

export async function saveFor(seriesId: string, userId: string): Promise<string> {
  await db.insert(save).values({ id: crypto.randomUUID(), seriesId, userId }).onConflictDoNothing({ target: [save.seriesId, save.userId] });
  const [row] = await db
    .select({ id: save.id })
    .from(save)
    .where(and(eq(save.seriesId, seriesId), eq(save.userId, userId)));
  if (!row) throw new Error("The save could not be stored");
  return row.id;
}

async function keptRolls(fileKey: string, slot: string) {
  const [row] = await db
    .select({ tmRolls: snapshot.tmRolls })
    .from(snapshot)
    .where(and(eq(snapshot.fileKey, fileKey), eq(snapshot.slot, slot), isNotNull(snapshot.tmRolls)))
    .limit(1);
  return row?.tmRolls ?? null;
}

export async function stillUsed(key: string): Promise<boolean> {
  const [row] = await db
    .select({ id: snapshot.id })
    .from(snapshot)
    .where(or(eq(snapshot.fileKey, key), eq(snapshot.rolledKey, key)))
    .limit(1);
  return row !== undefined;
}

export async function dropIfUnused(key: string | null | undefined) {
  if (key && !(await stillUsed(key))) await deleteObject(key).catch(() => undefined);
}

const CUP_KEEPS_PC = {
  en: "The cup has started with this player's latest PC, so nothing can take its place",
  es: "La copa ha empezado con el último PC de este jugador, así que nada puede ocupar su lugar",
};

type Kept = {
  fileKey: string;
  fileName: string;
  fileSize: number;
  slot: string | null;
  data: Snapshot;
  world: World | null;
  tmRolls: TmRolls | null;
  rolledKey: string | null;
  missing: ExportReport | null;
  uploadedBy: string | null;
  takenAt: Date;
};

const valuesOf = (kept: Kept) => ({ ...kept, pokemon: kept.data.pokemon.length, fainted: kept.data.fainted.length, movedBy: null, movedAt: null, standIn: false });

function keep({ seriesId, userId }: { seriesId: string; userId: string }, milestoneId: string, saveId: string, kept: Kept, replace: boolean) {
  const values = valuesOf(kept);
  return write((tx) => {
    if (cupStarted(tx, seriesId) && standInAt(tx, saveId, milestoneId)) {
      if (replace) throw new ExportError(CUP_KEEPS_PC);
      return { stored: false, existing: undefined };
    }
    const stood = takeStandIn(tx, saveId, milestoneId);
    const existing = tx
      .select({ fileKey: snapshot.fileKey, rolledKey: snapshot.rolledKey })
      .from(snapshot)
      .where(and(eq(snapshot.saveId, saveId), eq(snapshot.milestoneId, milestoneId)))
      .get();
    if (existing && !replace) return { stored: false, existing };
    const id = crypto.randomUUID();
    tx.insert(snapshot)
      .values({ id, saveId, milestoneId, ...values })
      .onConflictDoUpdate({ target: [snapshot.saveId, snapshot.milestoneId], set: values })
      .run();
    if (stood) moveTeams(tx, stood.resting, stood.from, { id, data: kept.data });
    enter(tx, seriesId, userId, "save");
    return { stored: true, existing };
  });
}

function giveTeams(seriesId: string) {
  write((tx) => {
    giveRoundTeams(tx, seriesId);
    giveCupTeams(tx, seriesId);
  });
}

export async function ingest(raw: RawSave): Promise<Ingested> {
  const file = await readObject(raw.fileKey);
  const { data, world, tmRolls, rolledKey, rolled, sideFile, missing } = await read(raw, file);
  const saveId = await saveFor(raw.seriesId, raw.userId);
  const kept: Kept = {
    fileKey: raw.fileKey,
    fileName: raw.fileName,
    fileSize: file.length,
    slot: isExportKey(raw.fileKey) ? null : raw.slot,
    data,
    world,
    tmRolls,
    rolledKey,
    missing,
    uploadedBy: raw.uploadedBy,
    takenAt: new Date(),
  };
  let previous: { fileKey: string; rolledKey: string | null } | undefined;
  try {
    previous = keep(raw, raw.milestoneId, saveId, kept, true).existing;
  } catch (error) {
    if (rolledKey) await deleteObject(rolledKey).catch(() => undefined);
    throw error;
  }
  giveTeams(raw.seriesId);
  if (previous && previous.fileKey !== raw.fileKey) await dropIfUnused(previous.fileKey);
  await dropIfUnused(previous?.rolledKey);
  return {
    pokemon: data.pokemon.length,
    fainted: data.fainted.length,
    replaced: previous !== undefined,
    rolled,
    sideFile,
    missing,
  };
}

export type GameSave = {
  seriesId: string;
  userId: string;
  data: Snapshot;
  save: Uint8Array;
  saveName: string;
  takenAt: Date;
};

async function storedSave(raw: GameSave): Promise<{ saveId: string; kept: Kept }> {
  const saveId = await saveFor(raw.seriesId, raw.userId);
  const fileKey = `${savePrefix(raw.seriesId, raw.userId)}${crypto.randomUUID()}.rxdata`;
  await putObject(fileKey, raw.save, "application/octet-stream");
  return {
    saveId,
    kept: {
      fileKey,
      fileName: raw.saveName,
      fileSize: raw.save.length,
      slot: null,
      data: raw.data,
      world: null,
      tmRolls: null,
      rolledKey: null,
      missing: null,
      uploadedBy: raw.userId,
      takenAt: raw.takenAt,
    },
  };
}

export async function keepGameMilestone(raw: GameSave, milestoneId: string): Promise<boolean> {
  const { saveId, kept } = await storedSave(raw);
  let stored = false;
  try {
    stored = keep(raw, milestoneId, saveId, kept, false).stored;
  } finally {
    if (!stored) await deleteObject(kept.fileKey).catch(() => undefined);
  }
  if (stored) giveTeams(raw.seriesId);
  return stored;
}

export type SubmittedFor = { kind: "cup"; milestoneId: string } | { kind: "round"; gymId: string };

const heldAt = (tx: Tx, saveId: string, milestoneId: string) =>
  tx
    .select()
    .from(snapshot)
    .where(and(eq(snapshot.saveId, saveId), eq(snapshot.milestoneId, milestoneId)))
    .get();

const setByHand = ({ faintedSet, faintedSetBy, faintedSetAt, livesSet, livesSetBy, livesSetAt }: NonNullable<ReturnType<typeof heldAt>>) => ({
  faintedSet,
  faintedSetBy,
  faintedSetAt,
  livesSet,
  livesSetBy,
  livesSetAt,
});

export async function submitPc(raw: GameSave, target: SubmittedFor): Promise<string | null> {
  const { saveId, kept } = await storedSave(raw);
  type Done = { milestone: string; existing: ReturnType<typeof heldAt> };
  let done: Done | null = null;
  try {
    done = write((tx): Done | null => {
      if (target.kind === "cup" ? cupStarted(tx, raw.seriesId) : roundPcClosed(tx, target.gymId, raw.userId)) return null;
      const milestoneId = target.kind === "cup" ? target.milestoneId : roundPcMilestone(tx, raw.seriesId, target.gymId);
      const existing = heldAt(tx, saveId, milestoneId);
      const from = existing ?? (target.kind === "round" ? heldAt(tx, saveId, target.gymId) : undefined);
      const resting = existing ? teamsOn(tx, existing.id) : from && target.kind === "round" ? roundTeamsOn(tx, from.id, target.gymId) : [];
      if (existing) tx.delete(snapshot).where(eq(snapshot.id, existing.id)).run();
      const id = crypto.randomUUID();
      tx.insert(snapshot).values({ ...(existing ? setByHand(existing) : {}), id, saveId, milestoneId, ...valuesOf(kept) }).run();
      if (from) moveTeams(tx, resting, from, { id, data: kept.data });
      giveRoundTeams(tx, raw.seriesId);
      giveCupTeams(tx, raw.seriesId);
      const name = tx.select({ name: milestone.name }).from(milestone).where(eq(milestone.id, milestoneId)).get();
      return { milestone: name!.name, existing };
    });
  } finally {
    if (!done) await deleteObject(kept.fileKey).catch(() => undefined);
  }
  if (!done) return null;
  await dropIfUnused(done.existing?.fileKey);
  await dropIfUnused(done.existing?.rolledKey);
  return done.milestone;
}
