import { eq } from "drizzle-orm";
import type { GameDex, GameEntry, GameForm, GameSpecies } from "../../shared/game-dex.js";
import { db } from "./db.js";
import { objectSize } from "./files.js";
import { englishMove } from "./item-icons.js";
import { game } from "./schema.js";
import { entryPath, storedEntries, storedFiles } from "./stored-zip.js";

const SPECIES_LIST = /(?:^|\/)PBS\/pokemon\.txt$/i;
const MOVE_LIST = /(?:^|\/)PBS\/moves\.txt$/i;
const ABILITY_LIST = /(?:^|\/)PBS\/abilities\.txt$/i;
const OFFICIAL_LIST = /(?:^|\/)z_official_data\.rb$/i;
const FORM_SPRITE = /(?:^|\/)Graphics\/Battlers\/(\d+)_(\d+)\.png$/i;
const SPECIES_NUMBER = /^﻿?\s*\[(\d+)\]\s*$/;
const SPECIES_FIELD = /^\s*(Name|InternalName|FormNames)\s*=\s*(.*?)\s*$/;
const LISTED = /^﻿?\s*\d+\s*,\s*([A-Za-z0-9_]+)\s*,([^,]*),/;
const ADDED_ABILITY = /^\s*\['([A-Z0-9]+)', \d+, '((?:[^'\\]|\\.)*)', /;
const OFFICIAL_FORM = /^\s*\['([A-Z0-9_]+)', (\d+), '([a-z0-9]*)', '((?:[^'\\]|\\.)*)'\],$/;

type Read = { number: number; id: string; name: string; forms: string[] };

function linesOf(bytes: Uint8Array | undefined): string[] {
  return bytes ? new TextDecoder().decode(bytes).split(/\r?\n/) : [];
}

function speciesIn(lines: string[]): Read[] {
  const found: Read[] = [];
  let open: Read | null = null;
  for (const line of lines) {
    const number = SPECIES_NUMBER.exec(line)?.[1];
    if (number) {
      open = { number: Number(number), id: "", name: "", forms: [] };
      found.push(open);
      continue;
    }
    const field = open && SPECIES_FIELD.exec(line);
    if (!open || !field) continue;
    if (field[1] === "Name") open.name = field[2]!;
    else if (field[1] === "InternalName") open.id = field[2]!;
    else open.forms = field[2]!.split(",").map((name) => name.trim());
  }
  return found.filter((species) => species.id);
}

function entriesIn(lines: string[]): GameEntry[] {
  return lines.flatMap((line) => {
    const found = LISTED.exec(line);
    return found ? [{ id: found[1]!, name: found[2]!.trim() || found[1]! }] : [];
  });
}

function sectionOf(lines: string[], name: string): string[] {
  const start = lines.indexOf(`  ${name} = [`);
  const end = start < 0 ? -1 : lines.indexOf("  ]", start);
  return end < 0 ? [] : lines.slice(start + 1, end);
}

function once(entries: GameEntry[]): GameEntry[] {
  return [...new Map(entries.map((entry) => [entry.id, entry])).values()];
}

function inEnglish(entry: GameEntry, nameEn: string | undefined): GameEntry {
  return nameEn ? { ...entry, nameEn } : entry;
}

export async function readGameDex(fileKey: string): Promise<GameDex | null> {
  const size = await objectSize(fileKey);
  if (size === undefined) throw new Error("The game zip is not in the file store");
  const entries = await storedEntries(fileKey, size);
  const held = (pattern: RegExp) => entries.find((entry) => pattern.test(entryPath(entry)));
  const [speciesList, moveList, abilityList, officialList] = [SPECIES_LIST, MOVE_LIST, ABILITY_LIST, OFFICIAL_LIST].map(held);
  const read = await storedFiles(
    fileKey,
    size,
    [speciesList, moveList, abilityList, officialList].filter((entry) => entry !== undefined),
  );
  const lines = (entry: (typeof entries)[number] | undefined) => linesOf(entry && read.get(entry));
  const drawn = new Map<number, number[]>();
  for (const entry of entries) {
    const found = FORM_SPRITE.exec(entryPath(entry));
    if (found) drawn.set(Number(found[1]), [...(drawn.get(Number(found[1])) ?? []), Number(found[2])]);
  }
  const official = lines(officialList);
  const known = new Map(
    sectionOf(official, "SHOWDOWN_SPECIES").flatMap((line) => {
      const found = OFFICIAL_FORM.exec(line);
      return found ? [[`${found[1]} ${found[2]}`, { showdown: found[3]!, suffix: found[4]! }] as const] : [];
    }),
  );
  const species: GameSpecies[] = speciesIn(lines(speciesList)).map(({ number, id, name, forms }) => {
    const numbers = [...new Set([0, ...forms.keys(), ...(drawn.get(number) ?? [])])].sort((a, b) => a - b);
    return {
      id,
      name: name || id,
      forms: numbers.map((form): GameForm => {
        const row = known.get(`${id} ${form}`);
        return { form, name: forms[form] || row?.suffix || null, showdown: row?.showdown || null };
      }),
    };
  });
  if (species.length === 0) return null;
  const added = sectionOf(official, "ADDED_ABILITIES").flatMap((line) => {
    const found = ADDED_ABILITY.exec(line);
    return found ? [{ id: found[1]!, name: found[2]!.replace(/\\(.)/g, "$1") }] : [];
  });
  const { dexFor } = await import("../../shared/dex.js");
  const abilityDex = dexFor(9).abilities;
  return {
    species,
    moves: once(entriesIn(lines(moveList))).map((entry) => inEnglish(entry, englishMove(entry.id, entry.name))),
    abilities: once([...entriesIn(lines(abilityList)), ...added]).map((entry) => {
      const ability = abilityDex.get(entry.id);
      return inEnglish(entry, ability.exists ? ability.name : undefined);
    }),
  };
}

export async function refreshGameDex(gameId: string, fileKey: string): Promise<void> {
  await db.update(game).set({ dex: await readGameDex(fileKey) }).where(eq(game.id, gameId));
}
