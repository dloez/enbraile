import { z } from "zod";

export const MAP_ITEM_KINDS = ["ball", "tm", "stone", "hidden", "berries"] as const;

export const MAP_OBJECT_KINDS = ["story", "trainer", "prodigy", "trade", "mission", "giftPokemon", "giftItem", "recipe", "materials", "money", "questItem", "door", "portal", "riddle", "encounter", "nest", "boss", "mart", "service"] as const;

export const MAP_SPOT_KINDS = [...MAP_ITEM_KINDS, ...MAP_OBJECT_KINDS] as const;

export const MAP_SERVICES = ["relearner", "abilities", "dayCare", "missions", "candies"] as const;

export const SELF_SWITCH = /^[1-9]\d*:[1-9]\d*:[A-Z]$/;

export const doneRule = z.union([
  z.object({ self: z.string().regex(SELF_SWITCH) }),
  z.object({ switch: z.int().min(1) }),
  z.object({ variable: z.int().min(1), value: z.number() }),
  z.object({ visited: z.int().min(1) }),
]);

export const askedSpecies = z.object({ id: z.string(), name: z.string() });

export const askedItem = z.object({ id: z.string(), name: z.string(), nameEn: z.string().optional(), count: z.int().min(1) });

export const spotAsks = z.object({
  any: z.boolean().optional(),
  species: z.array(askedSpecies).optional(),
  types: z.array(z.string()).optional(),
  items: z.array(askedItem).optional(),
  caught: z.int().min(1).optional(),
});

export const spotCondition = z.object({ switches: z.array(z.int().min(1)), variable: z.object({ id: z.int().min(1), value: z.number() }).nullable() });

export const spotBattle = z.object({ type: z.string(), name: z.string(), party: z.int().min(0) });

const spotFields = {
  kind: z.enum(MAP_SPOT_KINDS),
  x: z.int().min(0),
  y: z.int().min(0),
  event: z.int().optional(),
  label: z.string().optional(),
  asks: spotAsks.optional(),
  service: z.enum(MAP_SERVICES).optional(),
  free: z.boolean().optional(),
  amount: z.int().positive().optional(),
};

export const itemSpot = z.object({
  ...spotFields,
  done: doneRule.nullable().optional(),
  battles: z.array(spotBattle).optional(),
  opensAt: z.int().min(1).optional(),
  openedBy: z.array(spotCondition).optional(),
  gone: z.array(spotCondition).optional(),
  away: z.array(spotCondition).optional(),
});

export const itemMap = z.object({
  id: z.int().positive(),
  name: z.string(),
  area: z.string().nullable(),
  place: z.string(),
  order: z.int().min(0),
  width: z.int().positive(),
  height: z.int().positive(),
  wild: z.boolean(),
  spots: z.array(itemSpot),
});

export const pageSpot = z.object({ ...spotFields, once: z.boolean().optional(), gym: z.int().min(1).optional() });

export const pageMap = itemMap.extend({ spots: z.array(pageSpot), gym: z.int().min(1).optional() });

export const usedMaps = z.array(z.int());

export const MAP_ART_TILE = 16;

export const mapArt = z.object({
  version: z.string(),
  tile: z.int().positive(),
  maps: z.array(z.int()),
});

export const mapTrainer = z.object({
  id: z.string(),
  name: z.string(),
  you: z.boolean(),
  badges: z.int().min(0).optional(),
  used: usedMaps,
  done: z.array(z.string()).optional(),
  gone: z.array(z.string()).optional(),
  waiting: z.array(z.string()).optional(),
  reach: z.object({ maps: z.array(z.int()), cut: z.array(z.string()) }).optional(),
  stateAt: z.string().optional(),
  tradeable: z.array(z.string()).optional(),
  evolvable: z.record(z.string(), z.string()).optional(),
});

export const mapProgress = z.object({ trainers: z.array(mapTrainer) });

export const mapItemsPage = z.object({
  number: z.int(),
  name: z.string(),
  game: z.string(),
  maps: z.array(pageMap),
  trainers: z.array(mapTrainer),
  art: mapArt.nullable(),
});

export type MapItemKind = (typeof MAP_ITEM_KINDS)[number];

export type MapSpotKind = (typeof MAP_SPOT_KINDS)[number];

export type MapService = (typeof MAP_SERVICES)[number];

export type DoneRule = z.infer<typeof doneRule>;

export type AskedItem = z.infer<typeof askedItem>;

export type SpotAsks = z.infer<typeof spotAsks>;

export type SpotBattle = z.infer<typeof spotBattle>;

export type ItemSpot = z.infer<typeof itemSpot>;

export type ItemMap = z.infer<typeof itemMap>;

export type PageSpot = z.infer<typeof pageSpot>;

export type PageMap = z.infer<typeof pageMap>;

export type MapTrainer = z.infer<typeof mapTrainer>;

export type SpotCondition = z.infer<typeof spotCondition>;

export type MapArt = z.infer<typeof mapArt>;

export type MapItemsPage = z.infer<typeof mapItemsPage>;

export type MapProgress = z.infer<typeof mapProgress>;

export function isItemKind(kind: MapSpotKind): kind is MapItemKind {
  return (MAP_ITEM_KINDS as readonly string[]).includes(kind);
}

export function spotKey(map: number, event: number): string {
  return `${map}:${event}`;
}

export function spotCount(maps: readonly { spots: readonly { kind: MapSpotKind }[] }[]): number {
  return maps.reduce((sum, map) => sum + map.spots.filter((spot) => isItemKind(spot.kind)).length, 0);
}
