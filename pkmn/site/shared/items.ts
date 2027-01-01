import * as z from "zod";
import { zBuild } from "./games.js";
import { lang as readerLang, type Lang } from "./i18n.js";
import type { SheetItem } from "./snapshot.js";

export const MINI_SETA = "TINYMUSHROOM";

const MINT = /^([a-z]+)mint$/;

export function mintNature(item: string): string | null {
  return MINT.exec(item.toLowerCase())?.[1] ?? null;
}

export const FIGHT_POCKETS: readonly number[] = [1, 5];

export const MEGA_STONE_POCKET = 6;

export const Z_FIGHT_POCKETS: readonly number[] = [...FIGHT_POCKETS, MEGA_STONE_POCKET];

export function fightPocketsOf(baseBuild: string | null): readonly number[] {
  return zBuild(baseBuild) ? Z_FIGHT_POCKETS : FIGHT_POCKETS;
}

export const Z_TYPE_DISCS: Readonly<Record<string, string>> = { BUG: "TM21", DARK: "TM12", DRAGON: "TM02", ELECTRIC: "TM24", FAIRY: "TM68", FIGHTING: "TM08", FIRE: "TM11", FLYING: "TM23", GHOST: "TM30", GRASS: "TM22", GROUND: "TM78", ICE: "TM01", NORMAL: "TM17", POISON: "TM36", PSYCHIC: "TM03", ROCK: "TM10", STEEL: "TM56", WATER: "TM09" };

export const BERRY_POCKET = 5;

export const itemIcons = z.object({
  version: z.string(),
  width: z.int(),
  height: z.int(),
  at: z.record(z.string(), z.tuple([z.int(), z.int(), z.int(), z.int()])),
  showdown: z.record(z.string(), z.string()),
});

export type ItemIcons = z.infer<typeof itemIcons>;

export const GAME_ITEM = /^[A-Z][A-Za-z0-9_]{0,39}$/;

export const gameItem = z.object({
  item: z.string().regex(GAME_ITEM),
  name: z.string(),
  nameEn: z.string().optional(),
  pocket: z.int(),
  move: z.string().optional(),
  moveName: z.string().optional(),
  moveNameEn: z.string().optional(),
});

export type GameItem = z.infer<typeof gameItem>;

export function gameItemLabel(entry: GameItem, lang: Lang = readerLang): string {
  const name = lang === "en" ? (entry.nameEn ?? entry.name) : entry.name;
  const move = lang === "en" ? (entry.moveNameEn ?? entry.moveName) : entry.moveName;
  return move ? `${name} · ${move}` : name;
}

export function gameItemSearch(entry: GameItem): string {
  return [gameItemLabel(entry, "es"), gameItemLabel(entry, "en"), entry.item, entry.move ?? ""].join(" ");
}

export type FightItem = { item: string; game: string; pocket: number; quantity: number };

export function fightItems(items: readonly SheetItem[], pockets: readonly number[]): FightItem[] {
  const merged = new Map<string, FightItem>();
  for (const entry of items) {
    if (entry.showdown === null || entry.pocket === null || !pockets.includes(entry.pocket) || entry.item === MINI_SETA) continue;
    const known = merged.get(entry.showdown);
    if (known) known.quantity += entry.quantity;
    else merged.set(entry.showdown, { item: entry.showdown, game: entry.item, pocket: entry.pocket, quantity: entry.quantity });
  }
  return [...merged.values()];
}

export function setasOf(items: readonly SheetItem[]): number {
  return items.filter((entry) => entry.item === MINI_SETA).reduce((sum, entry) => sum + entry.quantity, 0);
}
