import * as z from "zod";
import { MOVE_SLOTS } from "./team.js";
import { tagList } from "./tags.js";

const id = z.string().min(1);

export const SET_NAME_MAX = 40;

export const SET_NOTES_MAX = 500;

export const setName = z.string().trim().min(1).max(SET_NAME_MAX);

export const setNotes = z.string().trim().max(SET_NOTES_MAX);

export const setBuild = z.object({
  item: id.nullable(),
  ability: id.nullable(),
  nature: id.nullable(),
  moves: z.array(id.nullable()).length(MOVE_SLOTS),
});

export const newSetInput = setBuild.extend({ series: z.int().positive(), species: id, name: setName, notes: setNotes.default(""), tags: tagList.nullable().default(null) });

export const setInput = setBuild.partial().extend({ name: setName.optional(), notes: setNotes.optional(), tags: tagList.nullable().optional() });

export const setTeam = z.object({ id: z.string(), name: z.string() });

export const savedSet = setBuild.extend({
  id: z.string(),
  series: z.int(),
  species: id,
  name: z.string(),
  notes: z.string(),
  tags: z.array(z.string()).nullable(),
  teams: z.array(setTeam),
  updatedAt: z.string(),
});

export const savedSets = z.array(savedSet);

export const setMade = z.object({ id: z.string() });

export type SetBuild = z.infer<typeof setBuild>;

export type SavedSet = z.infer<typeof savedSet>;

export type SetTeam = z.infer<typeof setTeam>;

export function sameBuild(a: SetBuild, b: SetBuild): boolean {
  return a.item === b.item && a.ability === b.ability && a.nature === b.nature && a.moves.every((move, at) => move === b.moves[at]);
}

export function setsIn(slots: readonly ({ set?: string } | null)[]): Set<string> {
  return new Set(slots.flatMap((member) => (member?.set ? [member.set] : [])));
}
