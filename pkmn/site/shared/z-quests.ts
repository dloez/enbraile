import type { DoneRule, SpotAsks, SpotCondition } from "./map-items.js";

export type ZQuest = { map: number; event: number; done: DoneRule; asks?: SpotAsks; after?: SpotCondition; label?: string };

export const Z_QUESTS: readonly ZQuest[] = [
  { map: 49, event: 4, done: { switch: 126 } },
  { map: 93, event: 31, done: { switch: 601 } },
  { map: 98, event: 17, done: { switch: 271 } },
  { map: 100, event: 28, done: { switch: 237 } },
  { map: 116, event: 6, done: { switch: 263 } },
  { map: 118, event: 16, label: "Campana", after: { switches: [271], variable: null }, done: { switch: 272 } },
  { map: 150, event: 9, done: { switch: 328 }, asks: { items: [{ id: "LEMONADE", name: "LEMONADE", count: 1 }] } },
  { map: 153, event: 5, done: { switch: 341 } },
  { map: 228, event: 21, label: "La magia de los elfos", done: { switch: 438 } },
  { map: 228, event: 24, label: "Herrero", done: { switch: 438 } },
  {
    map: 228,
    event: 25,
    label: "Pote de alquimia",
    after: { switches: [435, 438, 439], variable: null },
    done: { switch: 440 },
    asks: { items: [{ id: "ITEMPRISION1", name: "ITEMPRISION1", count: 1 }, { id: "ITEMPRISION2", name: "ITEMPRISION2", count: 1 }] },
  },
  { map: 233, event: 47, done: { switch: 589 } },
  { map: 294, event: 3, done: { switch: 561 } },
  { map: 331, event: 5, done: { switch: 594 } },
  { map: 378, event: 13, done: { switch: 697 } },
];

export type ZPortal = { map: number; event: number; label: string; to: number; asks: SpotAsks };

export const Z_PORTALS: readonly ZPortal[] = [
  { map: 162, event: 43, label: "Criptas de Luminalia", to: 186, asks: { items: [{ id: "DUSKBALL", name: "DUSKBALL", count: 1 }] } },
];

export type ZDone = { map: number; events: readonly number[]; done: DoneRule };

export const Z_DONE: readonly ZDone[] = [
  { map: 146, events: [5, 11, 12, 13, 14, 15], done: { switch: 360 } },
  { map: 162, events: [18], done: { self: "162:18:C" } },
  { map: 177, events: [8], done: { self: "177:8:A" } },
  { map: 179, events: [4], done: { self: "179:4:A" } },
  { map: 381, events: [40], done: { switch: 758 } },
  { map: 395, events: [8], done: { self: "395:8:A" } },
  { map: 490, events: [2], done: { switch: 814 } },
  { map: 497, events: [2], done: { switch: 800 } },
];
