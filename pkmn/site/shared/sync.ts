import * as z from "zod";
import { deathData, UNFINISHED_KIND, unfinishedData } from "./feed.js";
import { gameDex, gameEntry, gameForm } from "./game-dex.js";
import { GAME_ITEM, gameItem } from "./items.js";
import { REWARD_COUNT_MAX } from "./series-settings.js";
import { faintedSchema, sheetSchema, type Snapshot } from "./snapshot.js";

export const SYNC_KEY_HEADER = "x-z-key";

export const SYNC_SIGNATURE_HEADER = "x-z-signature";

export const SYNC_MOST_BYTES = 4 * 1024 * 1024;

export const SYNC_MOST_EVENTS = 500;

export const SYNC_MILESTONE_MOST_BYTES = 8 * 1024 * 1024;

export const MILESTONE_EVENT_KINDS = ["gym", "arma", "trainer"] as const;

export const SYNC_FUTURE_MS = 5 * 60 * 1000;

export const SYNC_GEN = 7;

export const syncEventId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);

export const TEAM_CHANGE_KINDS = ["changeAbility", "changeNature"] as const;

export const GAME_ACTION_KINDS = ["revive", "giftItem", "giftPokemon", "giftEgg", ...TEAM_CHANGE_KINDS] as const;

export const TEAM_CHANGE_EVENT = "teamChange";

export const teamChangeData = z.object({ action: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/) });

export const GIFT_COUNT_MAX = REWARD_COUNT_MAX;

export const ACTION_REASON_MAX = 200;

const actionReason = z.string().trim().min(1).max(ACTION_REASON_MAX);

export const LEVEL_MAX = 100;

export const MOVES_MAX = 4;

export const GAME_NATURES = [
  "HARDY",
  "LONELY",
  "BRAVE",
  "ADAMANT",
  "NAUGHTY",
  "BOLD",
  "DOCILE",
  "RELAXED",
  "IMPISH",
  "LAX",
  "TIMID",
  "HASTY",
  "SERIOUS",
  "JOLLY",
  "NAIVE",
  "MODEST",
  "MILD",
  "QUIET",
  "BASHFUL",
  "RASH",
  "CALM",
  "GENTLE",
  "SASSY",
  "CAREFUL",
  "QUIRKY",
] as const;

export const GAME_ACTION_OUTCOMES = ["applied", "unapplied"] as const;

export const UNAPPLIED_KIND = "unapplied";

export const unappliedData = z.object({ action: syncEventId, reason: z.string().min(1).max(60) });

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
  used: z.array(z.int()),
  abilityChange: z.boolean().default(false),
  selfSwitches: z.array(z.string().regex(/^[1-9]\d*:[1-9]\d*:[A-Z]$/)).default([]),
  switches: z.array(z.int().min(1)).default([]),
  variables: z.record(z.string().regex(/^[1-9]\d*$/), z.number()).default({}),
  at: z.tuple([z.int().positive(), z.int().min(0), z.int().min(0)]).nullable().default(null),
  visited: z.array(z.int().positive()).default([]),
});

export const syncUpload = z.object({
  at: z.int().positive(),
  package: z.int().positive(),
  settings: z.int().min(0),
  events: z.array(syncEvent).max(SYNC_MOST_EVENTS),
  state: syncState,
});

export const syncAnswer = z.object({
  last: syncEventId.nullable(),
  refused: z.array(syncEventId),
  settings: z.int().positive().nullable(),
  actions: z.array(syncEventId),
  outdated: z.int().positive().nullable(),
  finished: z.boolean(),
  submitted: z.boolean(),
});

const savedGame = z.object({ file: z.string().regex(/^Game(?:_[0-9]{1,3})?\.rxdata$/), state: syncState, save: z.base64().min(1) });

export const syncMilestone = savedGame.extend({ event: syncEventId });

export const syncMilestoneAnswer = z.object({ milestone: z.string().nullable(), kept: z.boolean(), finished: z.boolean() });

export const syncSubmit = syncUpload.extend(savedGame.shape).strict();

export const syncSubmitAnswer = syncAnswer.extend({ milestone: z.string().nullable(), kept: z.boolean(), closed: z.boolean() });

const constant = z.string().regex(GAME_ITEM);

const itemWanted = { kind: z.literal("giftItem"), item: constant, count: z.int().min(1).max(GIFT_COUNT_MAX), move: constant.optional() };

const pokemonWanted = {
  kind: z.literal("giftPokemon"),
  species: constant,
  form: z.int().min(0),
  level: z.int().min(1).max(LEVEL_MAX),
  nature: z.enum(GAME_NATURES).nullable(),
  ability: constant.nullable(),
  moves: z.array(constant).max(MOVES_MAX),
  shiny: z.boolean().nullable(),
};

const eggWanted = { kind: z.literal("giftEgg") };

const reviveWanted = { kind: z.literal("revive"), personalId: z.int() };

const natureId = z.string().regex(/^[a-z]+$/);

export const teamChange = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("changeAbility"), ability: z.string().min(1), setas: z.int().min(0) }),
  z.object({ kind: z.literal("changeNature"), nature: natureId }),
]);

export const gameActionInput = z.discriminatedUnion("kind", [z.object({ ...reviveWanted, reason: actionReason }), z.object({ ...itemWanted, reason: actionReason }), z.object({ ...pokemonWanted, reason: actionReason }), z.object({ ...eggWanted, reason: actionReason })]);

export const syncAction = z.discriminatedUnion("kind", [
  z.object({ id: syncEventId, ...reviveWanted }),
  z.object({ id: syncEventId, ...itemWanted }),
  z.object({ id: syncEventId, ...pokemonWanted }),
  z.object({ id: syncEventId, ...eggWanted }),
  z.object({ id: syncEventId, kind: z.literal("changeAbility"), personalId: z.int(), ability: z.string(), setas: z.int().min(0) }),
  z.object({ id: syncEventId, kind: z.literal("changeNature"), personalId: z.int(), nature: z.enum(GAME_NATURES) }),
]);

export const syncActions = z.object({ actions: z.array(syncAction) });

export const actionPokemon = z.object({ species: z.string().nullable(), nickname: z.string().nullable(), level: z.int().nullable() });

export const actionGift = z.discriminatedUnion("kind", [
  z.object({ ...itemWanted, item: gameItem }),
  z.object({ ...pokemonWanted, species: gameEntry, form: gameForm, ability: gameEntry.nullable(), moves: z.array(gameEntry).max(MOVES_MAX) }),
  z.object(eggWanted),
]);

export const gameFlag = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("wipe"), since: z.string() }),
  z.object({ kind: z.literal("oldSettings"), since: z.string(), running: z.int(), current: z.int() }),
  z.object({ kind: z.literal("olderSave"), since: z.string(), events: z.int().positive(), deaths: z.array(deathData) }),
  z.object({ kind: z.literal("missingDeaths"), game: z.int(), site: z.int() }),
  z.object({ kind: z.literal(UNFINISHED_KIND), since: z.string(), id: z.string(), fight: unfinishedData }),
]);

export const adminGame = z.object({
  series: z.object({ id: z.string(), number: z.int(), name: z.string() }),
  player: z.object({ id: z.string(), name: z.string() }),
  current: z.int().nullable(),
  minimum: z.int().nullable(),
  game: z
    .object({
      syncedAt: z.string(),
      stateAt: z.string(),
      lastEvent: syncEventId.nullable(),
      package: z.int().nullable(),
      settings: z.int().nullable(),
      answered: z.int().nullable(),
      state: z.object({
        trainer: syncState.shape.trainer,
        playTime: z.number().nullable(),
        party: z.array(z.object({ species: z.string(), nickname: z.string().nullable(), level: z.int().nullable(), shiny: z.boolean() })),
        living: z.int(),
        fainted: z.int(),
        items: z.int(),
        counters: z.record(z.string(), z.int()),
      }),
    })
    .nullable(),
  flags: z.array(gameFlag),
  tournamentPc: z.object({ at: z.string().nullable() }).nullable(),
  reset: z.string().nullable(),
  fainted: z.array(actionPokemon.extend({ personalId: z.int().nullable(), waiting: z.boolean() })),
  actions: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(GAME_ACTION_KINDS),
      pokemon: actionPokemon.nullable(),
      gift: actionGift.nullable(),
      change: teamChange.nullable(),
      by: z.string(),
      at: z.string(),
      outcome: z.enum(GAME_ACTION_OUTCOMES).nullable(),
      closedAt: z.string().nullable(),
      reason: z.string().nullable(),
      failure: z.string().nullable(),
      notInPc: z.boolean(),
    }),
  ),
});

export const giftCatalogue = z.object({ game: z.string().nullable(), items: z.array(gameItem), dex: gameDex.nullable(), draws: z.boolean() });

export const GIFT_DRAW_KINDS = ["pokemon", "item", "tm"] as const;

export const giftDrawKind = z.enum(GIFT_DRAW_KINDS);

export const giftDraw = z.object({ gift: actionGift, badges: z.int().min(0) });

export function withItemIds(state: SyncState, showdownItem: (item: string) => string | null): SyncState {
  const read = <E extends { item: string; showdown: string | null }>(entry: E): E => ({ ...entry, showdown: entry.showdown ?? showdownItem(entry.item) });
  const withHeld = <P extends SyncState["pokemon"][number] | SyncState["fainted"][number]>(mon: P): P => (mon.heldItem ? { ...mon, heldItem: read(mon.heldItem) } : mon);
  const pokemon = state.pokemon.map(withHeld);
  const fainted = state.fainted.map(withHeld);
  const items = state.items.map(read);
  for (const { heldItem } of [...pokemon, ...fainted]) {
    if (!heldItem) continue;
    const known = items.find((entry) => entry.item === heldItem.item);
    if (known) known.quantity += 1;
    else items.push({ ...heldItem, quantity: 1 });
  }
  return { ...state, pokemon, fainted, items };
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
    abilityChange: state.abilityChange === true,
    saveSlot: null,
    randomlockeVersion: null,
    notices: [],
  };
}

export type SyncEvent = z.infer<typeof syncEvent>;

export type SyncState = z.infer<typeof syncState>;

export type SyncUpload = z.infer<typeof syncUpload>;

export type SyncAnswer = z.infer<typeof syncAnswer>;

export type SyncSubmit = z.infer<typeof syncSubmit>;

export type SyncSubmitAnswer = z.infer<typeof syncSubmitAnswer>;

export type SyncMilestoneAnswer = z.infer<typeof syncMilestoneAnswer>;

export type GameFlag = z.infer<typeof gameFlag>;

export type SyncAction = z.infer<typeof syncAction>;

export type TeamChange = z.infer<typeof teamChange>;

export type ChargedChange = TeamChange & { was: string | null; had?: true };

export type GameActionInput = z.infer<typeof gameActionInput>;

export type ActionGift = z.infer<typeof actionGift>;

export type GiftDrawKind = z.infer<typeof giftDrawKind>;

export type GiftDraw = z.infer<typeof giftDraw>;

export type GiftCatalogue = z.infer<typeof giftCatalogue>;

export type SyncActions = z.infer<typeof syncActions>;

export type ActionPokemon = z.infer<typeof actionPokemon>;

export type AdminGame = z.infer<typeof adminGame>;
