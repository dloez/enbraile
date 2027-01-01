import type { GameDex, GameEntry } from "../../shared/game-dex.js";
import type { GameItem } from "../../shared/items.js";
import type { BstWindow } from "../../shared/series-settings.js";
import { type ActionGift, type GiftDrawKind, LEVEL_MAX, type SyncState } from "../../shared/sync.js";
import { Z_DRAW_ITEMS, Z_DRAW_MONS, Z_DRAW_MOVES, Z_MACHINES } from "../../shared/z-draws.js";

const MACHINE = /^TM(\d{2,3})$/;

const MACHINE_POCKET = 4;

const WEAK_UNTIL = 3;

export const TAUGHT_PACKAGE = 21;

type Given = { item: string; move: string };

type DrawFrom = {
  items: readonly GameItem[];
  dex: GameDex | null;
  state: SyncState;
  package: number | null;
  windows: readonly BstWindow[];
  catchMax: number;
  given: readonly Given[];
  moveId: (move: GameEntry) => string;
};

type Gift<K extends ActionGift["kind"]> = Extract<ActionGift, { kind: K }>;

const pick = <T>(from: readonly T[]): T | undefined => from[Math.floor(Math.random() * from.length)];

const machineId = (number: number) => `TM${String(number).padStart(2, "0")}`;

export function taughtMachine(items: readonly GameItem[], item: string, move: GameEntry): GameItem | null {
  const number = Number(MACHINE.exec(item)?.[1]);
  if (!(number >= 1 && number <= Z_MACHINES) || machineId(number) !== item) return null;
  const listed = items.find((entry) => entry.item === item);
  return { item, name: listed?.name ?? `MT${number}`, nameEn: item, pocket: MACHINE_POCKET, move: move.id, moveName: move.name, ...(move.nameEn ? { moveNameEn: move.nameEn } : {}) };
}

export const badgesOf = (state: SyncState) => state.trainer.badges.filter(Boolean).length;

function drawMachine({ items, dex, state, given, moveId }: DrawFrom): Gift<"giftItem"> | null {
  const badges = badgesOf(state);
  const held = new Set([...state.tms.map((tm) => tm.item), ...given.map((one) => one.item)]);
  const known = new Set(state.tms.map((tm) => tm.move));
  const coming = new Set(given.map((one) => one.move));
  const open = new Set(Z_DRAW_MOVES.filter(([, strong, early]) => (badges < WEAK_UNTIL ? !strong : badges > WEAK_UNTIL ? !early : true)).map(([move]) => move));
  const move = pick((dex?.moves ?? []).filter((entry) => open.has(entry.id) && !coming.has(entry.id) && !known.has(moveId(entry))));
  const item = pick(Array.from({ length: Z_MACHINES }, (_, index) => machineId(index + 1)).filter((id) => !held.has(id)));
  const machine = move && item ? taughtMachine(items, item, move) : null;
  return machine && move ? { kind: "giftItem", item: machine, count: 1, move: move.id } : null;
}

function drawBall(from: DrawFrom): Gift<"giftItem"> | null {
  const drawable = new Set(Z_DRAW_ITEMS);
  const machines = from.items.filter((entry) => MACHINE.test(entry.item)).length;
  const items = from.items.filter((entry) => drawable.has(entry.item));
  const teaches = (from.package ?? 0) >= TAUGHT_PACKAGE && Math.random() * (items.length + machines) < machines;
  const machine = teaches ? drawMachine(from) : null;
  if (machine) return machine;
  const item = pick(items);
  return item ? { kind: "giftItem", item, count: 1 } : null;
}

function drawMon({ dex, state, windows, catchMax }: DrawFrom): Gift<"giftPokemon"> | null {
  const badges = badgesOf(state);
  const window = windows.toSorted((a, b) => a.badges - b.badges).findLast((one) => one.badges <= badges) ?? windows[0];
  if (!window) return null;
  const held = new Map((dex?.species ?? []).map((entry) => [entry.id, entry]));
  const open = Z_DRAW_MONS.flatMap(([id, number, total, last]) => {
    const species = held.get(id);
    const form = species?.forms.find((entry) => entry.form === number);
    return species && form && total >= window.min && total <= window.max && last <= catchMax ? [{ species, form }] : [];
  });
  const species = pick([...new Set(open.map((one) => one.species))]);
  const drawn = pick(open.filter((one) => one.species === species));
  if (!drawn) return null;
  const level = Math.min(LEVEL_MAX, Math.max(1, ...state.pokemon.slice(0, state.party).map((mon) => mon.level ?? 1)));
  return { kind: "giftPokemon", species: { id: drawn.species.id, name: drawn.species.name }, form: drawn.form, level, nature: null, ability: null, moves: [], shiny: null };
}

export function drawGift(kind: GiftDrawKind, from: DrawFrom): ActionGift | null {
  if (kind === "pokemon") return drawMon(from);
  return kind === "tm" ? drawMachine(from) : drawBall(from);
}
