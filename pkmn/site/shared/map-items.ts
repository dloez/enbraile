import { z } from "zod";

export const MAP_ITEM_KINDS = ["ball", "tm", "stone", "hidden"] as const;

export const itemSpot = z.object({
  kind: z.enum(MAP_ITEM_KINDS),
  x: z.int().min(0),
  y: z.int().min(0),
});

export const itemMap = z.object({
  id: z.int().positive(),
  name: z.string(),
  area: z.string().nullable(),
  width: z.int().positive(),
  height: z.int().positive(),
  wild: z.boolean(),
  spots: z.array(itemSpot),
});

export const usedMaps = z.array(z.int());

export const mapTrainer = z.object({
  id: z.string(),
  name: z.string(),
  you: z.boolean(),
  used: usedMaps,
});

export const mapItemsPage = z.object({
  number: z.int(),
  name: z.string(),
  game: z.string(),
  maps: z.array(itemMap),
  trainers: z.array(mapTrainer),
});

export type MapItemKind = (typeof MAP_ITEM_KINDS)[number];

export type ItemSpot = z.infer<typeof itemSpot>;

export type ItemMap = z.infer<typeof itemMap>;

export type MapTrainer = z.infer<typeof mapTrainer>;

export type MapItemsPage = z.infer<typeof mapItemsPage>;

export function spotCount(maps: readonly ItemMap[]): number {
  return maps.reduce((sum, map) => sum + map.spots.length, 0);
}
