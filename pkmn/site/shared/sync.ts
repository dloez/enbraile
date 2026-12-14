import * as z from "zod";
import { faintedSchema, sheetSchema, type Snapshot } from "./snapshot.js";

export const SYNC_KEY_HEADER = "x-z-key";

export const SYNC_SIGNATURE_HEADER = "x-z-signature";

export const SYNC_MOST_BYTES = 4 * 1024 * 1024;

export const SYNC_MOST_EVENTS = 500;

export const SYNC_FUTURE_MS = 5 * 60 * 1000;

export const SYNC_GEN = 7;

export const syncEventId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);

export const syncEvent = z.object({
  id: syncEventId,
  kind: z.string().min(1).max(32),
  at: z.int().positive(),
  data: z.unknown(),
});

export const syncState = sheetSchema.extend({
  party: z.int().min(0).max(6),
  fainted: z.array(faintedSchema),
  trainer: z.object({
    name: z.string().nullable(),
    id: z.int().nullable(),
    money: z.int().nullable(),
    badges: z.array(z.boolean()),
  }),
  playTime: z.number().nullable(),
  counters: z.record(z.string(), z.int()),
  wild: z.array(z.object({ map: z.int(), species: z.array(z.string().min(1)) })),
});

export const syncUpload = z.object({
  at: z.int().positive(),
  events: z.array(syncEvent).max(SYNC_MOST_EVENTS),
  state: syncState,
});

export const syncAnswer = z.object({
  last: syncEventId.nullable(),
  refused: z.array(syncEventId),
  settings: z.int().positive().nullable(),
});

export function withItemIds(state: SyncState, showdownItem: (item: string) => string | null): SyncState {
  return { ...state, items: state.items.map((entry) => ({ ...entry, showdown: entry.showdown ?? showdownItem(entry.item) })) };
}

export function snapshotOfState(state: SyncState): Snapshot {
  const pockets = new Map<number, Snapshot["bag"][number]["items"]>();
  for (const entry of state.items) {
    if (entry.pocket === null || entry.pocket < 1 || entry.pocket > 8) continue;
    pockets.set(entry.pocket, [...(pockets.get(entry.pocket) ?? []), { item: entry.item, showdown: entry.showdown, quantity: entry.quantity }]);
  }
  return {
    pokemon: state.pokemon,
    items: state.items,
    tms: state.tms,
    fainted: state.fainted,
    bag: [...pockets.entries()].sort(([a], [b]) => a - b).map(([pocket, items]) => ({ pocket, items })),
    trainer: { name: state.trainer.name, id: null, publicId: state.trainer.id, money: state.trainer.money, badges: state.trainer.badges },
    playTime: state.playTime,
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

export type SyncEvent = z.infer<typeof syncEvent>;

export type SyncState = z.infer<typeof syncState>;

export type SyncUpload = z.infer<typeof syncUpload>;

export type SyncAnswer = z.infer<typeof syncAnswer>;
