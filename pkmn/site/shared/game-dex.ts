import * as z from "zod";
import { lang as readerLang, type Lang } from "./i18n.js";
import { GAME_ITEM } from "./items.js";

export const gameEntry = z.object({ id: z.string().regex(GAME_ITEM), name: z.string(), nameEn: z.string().optional() });

export const gameForm = z.object({ form: z.int().min(0), name: z.string().nullable(), showdown: z.string().nullable() });

export const gameSpecies = z.object({ id: z.string().regex(GAME_ITEM), name: z.string(), forms: z.array(gameForm).min(1) });

export const gameDex = z.object({ species: z.array(gameSpecies), moves: z.array(gameEntry), abilities: z.array(gameEntry) });

export type GameEntry = z.infer<typeof gameEntry>;

export type GameForm = z.infer<typeof gameForm>;

export type GameSpecies = z.infer<typeof gameSpecies>;

export type GameDex = z.infer<typeof gameDex>;

export function gameEntryLabel(entry: GameEntry, lang: Lang = readerLang): string {
  return lang === "en" ? (entry.nameEn ?? entry.name) : entry.name;
}
