import { inflateSync } from "node:zlib";
import { eq } from "drizzle-orm";
import { type GameLevels, gameLevels, GYMS } from "../../shared/series-settings.js";
import { db } from "./db.js";
import { isInt, MarshalReader } from "./export/marshal.js";
import { objectSize } from "./files.js";
import { game } from "./schema.js";
import { gameFiles, storedEntries, storedFiles } from "./stored-zip.js";

const SCRIPTS = "Data/Scripts.rxdata";
const TRAINERS = "Data/trainers.dat";
const TRAINER_TYPES = "Data/trainertypes.dat";
const GYM_CONSTANT = /^\s*(LEVELGYM|SWITCHGYM)(\d+)\s*=\s*(\d+)/gm;
const LARGEST_SCRIPT = 16 * 1024 * 1024;

const binary = (bytes: Uint8Array) => Buffer.from(bytes).toString("latin1");

function rowsOf(value: unknown): unknown[][] {
  return Array.isArray(value) ? value.filter((row) => Array.isArray(row)) : [];
}

function officialOf(scripts: Uint8Array): (number | undefined)[] {
  const levels = new Map<number, number>();
  const switches = new Map<number, number>();
  for (const [, , packed] of rowsOf(new MarshalReader(scripts, binary).load())) {
    if (typeof packed !== "string" || packed === "") continue;
    const source = inflateSync(Buffer.from(packed, "latin1"), { maxOutputLength: LARGEST_SCRIPT }).toString("latin1");
    for (const [, kind, gym, value] of source.matchAll(GYM_CONSTANT)) (kind === "LEVELGYM" ? levels : switches).set(Number(gym), Number(value));
  }
  const gyms = [...switches.keys()].sort((a, b) => a - b);
  return Array.from({ length: GYMS }, (_, badges) => {
    const ahead = new Set(gyms.filter((gym) => gym > badges).map((gym) => switches.get(gym)));
    const reached = gyms.filter((gym) => gym <= badges && !ahead.has(switches.get(gym)));
    return levels.get(reached.at(-1) ?? 0);
  });
}

function leadersOf(types: Uint8Array, trainers: Uint8Array): (number | undefined)[] {
  const ids = new Map(rowsOf(new MarshalReader(types).load()).map((row) => [row[1], row[0]]));
  const teams = rowsOf(new MarshalReader(trainers).load());
  return Array.from({ length: GYMS }, (_, index) => {
    const type = ids.get(`LIDER${index + 1}`);
    const levels = teams.filter((team) => type !== undefined && team[0] === type).flatMap((team) => rowsOf(team[3]).map((member) => member[1]).filter(isInt));
    return levels.length ? Math.max(...levels) : undefined;
  });
}

async function readGameLevels(fileKey: string): Promise<GameLevels | null> {
  const size = await objectSize(fileKey);
  if (size === undefined) throw new Error("The game zip is not in the file store");
  const wanted = gameFiles(await storedEntries(fileKey, size)).filter(({ path }) => [SCRIPTS, TRAINERS, TRAINER_TYPES].includes(path));
  const read = await storedFiles(
    fileKey,
    size,
    wanted.map(({ entry }) => entry),
  );
  const [scripts, trainers, types] = [SCRIPTS, TRAINERS, TRAINER_TYPES].map((path) => {
    const held = wanted.find((file) => file.path === path);
    return held && read.get(held.entry);
  });
  if (!scripts || !trainers || !types) return null;
  return gameLevels.safeParse({ official: officialOf(scripts), leader: leadersOf(types, trainers) }).data ?? null;
}

export async function refreshGameLevels(gameId: string, fileKey: string): Promise<void> {
  const levels = await readGameLevels(fileKey).catch(() => null);
  await db.update(game).set({ levels }).where(eq(game.id, gameId));
}
