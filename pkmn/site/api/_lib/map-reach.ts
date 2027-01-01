import { isHash, isInt, MarshalReader, RubyObject } from "./export/marshal.js";
import { type Table, tableOf } from "./map-art.js";

export type ReachCondition = { switches?: number[]; variable?: [number, number]; self?: string };

export type ReachPage = { when: ReachCondition; blocks?: true; lens?: true; tool?: string };

export type ReachGate = "surf" | "waterfall" | { open: string[] } | { via: string; pages: number[]; items?: string[]; switches?: number[] } | { idle: string; pages: number[] };

export type ReachEdge = [number, number] | [number, number, ReachGate];

export type ReachAuto = { map: number; to: number; via: string; pages: number[] };

export type ReachGraph = {
  nodes: number[];
  grids: Record<string, { width: number; runs: number[] }>;
  events: Record<string, ReachPage[]>;
  edges: ReachEdge[];
  autos: ReachAuto[];
  spots: Record<string, number[]>;
  levers?: ReachLever[];
  scenes?: Record<string, ReachScene[]>;
  fly?: ReachFly;
};

export type ReachRaise = { id: number; to: number | null };

export type ReachScene = { via: string; pages: { when: ReachCondition; switches: number[]; raises: ReachRaise[] }[] };

export type ReachLever = { via: string; nodes: number[]; pages: Record<string, number[]> };

export type ReachFly = { outdoor: number[]; targets: { map: number; nodes: number[] }[] };

export type ReachState = {
  at?: [number, number, number] | null;
  visited?: number[];
  switches: number[];
  variables: Record<string, number>;
  selfSwitches: string[];
  badges: number;
  items: Record<string, number>;
};

export type Reached = { maps: number[]; cut: string[] };

export const TILESETS = "Data/Tilesets.rxdata";
export const TOWN_MAP = "Data/townmap.dat";
export const METADATA = "Data/metadata.dat";

const MAP_FILE = /^Data\/Map(\d{3,})\.rxdata$/i;
const LAYERS = [2, 1, 0];
const DIRECTIONS = [2, 4, 6, 8] as const;
const STEP: Record<number, [number, number]> = { 2: [0, 1], 4: [-1, 0], 6: [1, 0], 8: [0, -1] };
const LEDGE = 1;
const WATERFALL = 8;
const BRIDGE = 15;
const NEUTRAL = 13;
const PASSABLE_WATER = new Set([5, 6, 7, 9, 17]);
const SURF_BADGES = 5;
const SURF_ITEM = "SURFMONTURA";
const WATERFALL_BADGES = 8;
const FLY_ITEM = "POKERIDER";
const LENS_ITEM = "LENSOFTRUTH";
const LENS_HIDES = /#EOT.*HIDE/;
const LENS_SHOWS = /#EOT.*SHOW/;
const OUTDOOR = 1;
const TRANSFER = 201;
const SWITCHES = 121;
const VARIABLES = 122;
const SET = 0;
const ADD = 1;
const MOVE_ROUTE = 209;
const PLAYER = -1;
const THIS_EVENT = 0;
const CHANGES = new Set([121, 122, 123, 201]);
const AUTORUN = 3;
const PARALLEL = 4;
const COUNTER = 0x80;
const TOUCHED = new Set([0, 1, 2]);
const PUSHED = new Set([1, 2]);
const ACTION = 0;
const LEVER = "palancas";
const RECIPES_VARIABLE = "926";
const TOOL_RECIPES: Record<string, number> = { HACHAENDEBLE: 10, POLVOEXPLOSIVO: 3 };
const NEVER_STUCK = new Set(["16:14", "16:15", "136:9"]);
const CONDITION = 111;
const SCRIPT_CONDITION = 12;
const SWITCH_CONDITION = 0;
const ITEM_HELD = /\$PokemonBag\.pbQuantity\(\s*PBItems::(\w+)\s*\)\s*>\s*(\d+)/;
const THROUGH_ON = 37;
const ROUTE_STEPS: Record<number, [number, number]> = { 1: [0, 1], 2: [-1, 0], 3: [1, 0], 4: [0, -1], 5: [-1, 1], 6: [1, 1], 7: [-1, -1], 8: [1, -1] };
const JUMP = 14;
const WANDERS = new Set([9, 10, 11]);
const FORWARD = 12;
const BACKWARD = 13;
const ELSE = 411;
const CHARACTER_CONDITION = 6;
const SIZED = /size\((\d+),(\d+)\)/i;

type Command = { code: number; indent: number; params: unknown[] };

type Tileset = { passages: Uint16Array; priorities: Uint16Array; tags: Uint16Array };

type Push = { facing: number | null; steps: RubyObject[] };

type RawPage = {
  when: ReachCondition;
  blocks: boolean;
  lens?: boolean;
  tool?: string;
  trigger: number;
  transfers: { to: [number, number, number]; items: string[]; needs: number[] }[];
  moves: [number, number][];
  pushes: Push[];
  shoves: (number | null)[];
  items: string[];
  switches: number[];
  flips: number[];
  raises: ReachRaise[];
};

type RawEvent = { key: string; x: number; y: number; tiles: [number, number][]; pages: RawPage[] };

type Pending = { from: number[]; map: number; x: number; y: number; gate?: ReachGate };

function objectOf(value: unknown): RubyObject | null {
  return value instanceof RubyObject ? value : null;
}

function load(bytes: Uint8Array | undefined): unknown {
  if (!bytes) return null;
  try {
    return new MarshalReader(bytes).load();
  } catch {
    return null;
  }
}

function cellsOf(value: unknown): Uint16Array {
  return tableOf(value)?.cells ?? new Uint16Array(0);
}

function tilesetsOf(bytes: Uint8Array | undefined): Map<number, Tileset> {
  const out = new Map<number, Tileset>();
  const list = load(bytes);
  if (!Array.isArray(list)) return out;
  list.forEach((value, id) => {
    const held = objectOf(value);
    if (held) out.set(id, { passages: cellsOf(held.get("passages")), priorities: cellsOf(held.get("priorities")), tags: cellsOf(held.get("terrain_tags")) });
  });
  return out;
}

function conditionOf(page: RubyObject, map: number, event: number): ReachCondition {
  const held = objectOf(page.get("condition"));
  const on = (name: string) => held?.get(name) === true;
  const switches = [on("switch1_valid") ? held?.get("switch1_id") : null, on("switch2_valid") ? held?.get("switch2_id") : null].filter(isInt);
  const id = held?.get("variable_id");
  const value = held?.get("variable_value");
  const self = held?.get("self_switch_ch");
  return {
    ...(switches.length ? { switches } : {}),
    ...(on("variable_valid") && isInt(id) && isInt(value) ? { variable: [id, value] as [number, number] } : {}),
    ...(on("self_switch_valid") && typeof self === "string" ? { self: `${map}:${event}:${self}` } : {}),
  };
}

function shiftOf(steps: RubyObject[], facing: number | null): [number, number] | null {
  let dx = 0;
  let dy = 0;
  for (const step of steps) {
    const code = step.get("code");
    const params = step.get("parameters");
    const known = isInt(code) ? ROUTE_STEPS[code] : undefined;
    if (known) {
      dx += known[0];
      dy += known[1];
    } else if (code === JUMP && Array.isArray(params) && isInt(params[0]) && isInt(params[1])) {
      dx += params[0];
      dy += params[1];
    } else if (code === FORWARD || code === BACKWARD) {
      if (facing === null) return null;
      const sign = code === FORWARD ? 1 : -1;
      dx += STEP[facing]![0] * sign;
      dy += STEP[facing]![1] * sign;
    }
  }
  return dx || dy ? [dx, dy] : null;
}

function displaces(steps: RubyObject[]): boolean {
  return shiftOf(steps, DIRECTIONS[0]) !== null || steps.some((step) => WANDERS.has(step.get("code") as number));
}

function heldBy(commands: Command[], at: number): { always: boolean; facing: number | null } {
  const indent = commands[at]!.indent;
  if (indent === 0) return { always: true, facing: null };
  for (let before = at - 1; before >= 0; before -= 1) {
    const { code, indent: own, params } = commands[before]!;
    if (own !== indent - 1) continue;
    if (code === ELSE) break;
    if (code !== CONDITION) continue;
    const facing = params[0] === CHARACTER_CONDITION && params[1] === PLAYER && isInt(params[2]) ? params[2] : null;
    return { always: false, facing: indent === 1 ? facing : null };
  }
  return { always: false, facing: null };
}

function itemsAsked({ code, params }: Command): string[] {
  const found = code === CONDITION && params[0] === SCRIPT_CONDITION ? ITEM_HELD.exec(String(params[1] ?? "")) : null;
  return found ? Array.from({ length: Number(found[2]) + 1 }, () => found[1]!) : [];
}

function switchNeeded({ code, params }: Command, otherwise: boolean): number[] {
  const [kind, id, value] = params;
  return code === CONDITION && kind === SWITCH_CONDITION && isInt(id) && value === (otherwise ? 1 : 0) ? [id] : [];
}

function askedOver(commands: Command[], at: number): { items: string[]; needs: number[] } {
  const items: string[] = [];
  const needs: number[] = [];
  let level = commands[at]!.indent;
  let otherwise = false;
  for (let before = at - 1; before >= 0; before -= 1) {
    const command = commands[before]!;
    if (otherwise && command.indent === level && command.code === CONDITION) {
      needs.push(...switchNeeded(command, true));
      otherwise = false;
      continue;
    }
    if (command.indent >= level) continue;
    level = command.indent;
    otherwise = command.code === ELSE;
    items.push(...itemsAsked(command));
    needs.push(...switchNeeded(command, false));
  }
  return { items, needs };
}

function changesState(commands: Command[]): boolean {
  const flicked = new Map<number, number>();
  for (const { code, params } of commands) {
    const [from, to, value] = params;
    if (!CHANGES.has(code)) continue;
    if (code !== SWITCHES || !isInt(from) || !isInt(to)) return true;
    for (let id = from; id <= to; id += 1) {
      const on = flicked.get(id) ?? 0;
      if (value !== 0 && on === 0) return true;
      flicked.set(id, value === 0 ? on + 1 : 0);
    }
  }
  return [...flicked.values()].some((on) => on > 0);
}

function pageOf(value: unknown, map: number, event: number, tileBlocks: (tile: number) => boolean): RawPage | null {
  const page = objectOf(value);
  if (!page) return null;
  const list = page.get("list");
  const commands = (Array.isArray(list) ? list : []).flatMap((entry) => {
    const held = objectOf(entry);
    const code = held?.get("code");
    const indent = held?.get("indent");
    const params = held?.get("parameters");
    return held && isInt(code) ? [{ code, indent: isInt(indent) ? indent : 0, params: Array.isArray(params) ? params : [] }] : [];
  });
  const graphic = objectOf(page.get("graphic"));
  const name = graphic?.get("character_name");
  const sprite = typeof name === "string" ? name : "";
  const tile = graphic?.get("tile_id");
  const trigger = page.get("trigger");
  const fixed = page.get("move_type") === 0;
  const through = page.get("through") === true;
  const shown = (sprite !== "" && !NEVER_STUCK.has(`${map}:${event}`)) || (isInt(tile) && tile > 0 && tileBlocks(tile));
  const routesOf = (character: number) =>
    commands.flatMap((command, at) => {
      const route = command.code === MOVE_ROUTE && command.params[0] === character ? objectOf(command.params[1]) : null;
      const list = route?.get("list");
      return Array.isArray(list) ? [{ steps: list.flatMap((entry) => objectOf(entry) ?? []), ...heldBy(commands, at) }] : [];
    });
  const routes = routesOf(PLAYER);
  const shoves = routesOf(THIS_EVENT).flatMap(({ steps, always, facing }) => ((always || facing !== null) && shiftOf(steps, null) ? [facing] : []));
  const moves = routes.flatMap(({ steps }) => {
    const shift = steps.some((step) => step.get("code") === THROUGH_ON) ? shiftOf(steps, null) : null;
    return shift ? [shift] : [];
  });
  const items = commands.flatMap(itemsAsked);
  const tool = items.find((item) => item in TOOL_RECIPES);
  const pushing = isInt(trigger) && PUSHED.has(trigger) && !moves.length && !changesState(commands);
  const pushes = pushing ? routes.flatMap(({ steps, always, facing }) => ((always || facing !== null) && displaces(steps) ? [{ facing, steps }] : [])) : [];
  const transfers = commands.flatMap((command, at) => {
    const [mode, map, x, y] = command.params;
    return command.code === TRANSFER && mode === 0 && isInt(map) && isInt(x) && isInt(y) ? [{ to: [map, x, y] as [number, number, number], ...askedOver(commands, at) }] : [];
  });
  const switched = commands.flatMap((command) => {
    const [from, to, value] = command.params;
    if (command.code !== SWITCHES || !isInt(from) || !isInt(to)) return [];
    return Array.from({ length: Math.max(0, to - from + 1) }, (_, at) => ({ id: from + at, on: value === 0 }));
  });
  const switches = switched.flatMap(({ id, on }) => (on ? [id] : []));
  const flips = sprite === LEVER && trigger === ACTION ? [...new Set(switched.map(({ id }) => id))] : [];
  const raises = commands.flatMap((command): ReachRaise[] => {
    const [from, to, operation, kind, value] = command.params;
    if (command.code !== VARIABLES || !isInt(from) || !isInt(to)) return [];
    if (operation !== ADD && (operation !== SET || (kind === 0 && value === 0))) return [];
    const reached = operation === SET && kind === 0 && isInt(value) ? value : null;
    return Array.from({ length: Math.max(0, to - from + 1) }, (_, at) => ({ id: from + at, to: reached }));
  });
  return {
    when: conditionOf(page, map, event),
    blocks: (!through && fixed && shown) || pushes.some((push) => push.facing === null),
    ...(tool ? { tool } : {}),
    trigger: isInt(trigger) ? trigger : 0,
    transfers,
    moves,
    pushes,
    shoves,
    items,
    switches,
    flips,
    raises,
  };
}

class Builder {
  readonly nodes: number[] = [];
  readonly grids: Record<string, { width: number; runs: number[] }> = {};
  readonly events: Record<string, ReachPage[]> = {};
  readonly edges: ReachEdge[] = [];
  readonly autos: ReachAuto[] = [];
  readonly spots: Record<string, number[]> = {};
  readonly levers: ReachLever[] = [];
  readonly scenes: Record<string, ReachScene[]> = {};
  private readonly seen = new Set<string>();
  private readonly pending: Pending[] = [];
  private readonly autoPending: { map: number; x: number; y: number; via: string; pages: number[]; from: number }[] = [];
  private readonly lookup = new Map<number, { width: number; height: number; ids: Int32Array }>();

  edge(from: number, to: number, gate?: ReachGate) {
    if (from === to && gate === undefined) return;
    const key = `${from}>${to}>${JSON.stringify(gate ?? null)}`;
    if (this.seen.has(key)) return;
    this.seen.add(key);
    this.edges.push(gate === undefined ? [from, to] : [from, to, gate]);
  }

  map(id: number, map: RubyObject, tileset: Tileset, wanted: ReadonlySet<string>) {
    const data: Table | null = tableOf(map.get("data"));
    const width = map.get("width");
    const height = map.get("height");
    if (!data || !isInt(width) || !isInt(height) || width < 1 || height < 1) return;
    const { passages, priorities, tags } = tileset;
    const size = width * height;
    const at = (x: number, y: number, z: number) => data.cells[x + y * data.xs + z * data.xs * data.ys] ?? 0;
    const valid = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height;
    const passes = (x: number, y: number, d: number, bridges: boolean) => {
      const bit = (1 << (d / 2 - 1)) & 0x0f;
      for (const z of LAYERS) {
        const tile = at(x, y, z);
        if (!bridges && tags[tile] === BRIDGE) continue;
        const pass = passages[tile] ?? 0;
        if ((pass & bit) !== 0 || (pass & 0x0f) === 0x0f) return false;
        if (tags[tile] === BRIDGE || (priorities[tile] ?? 0) === 0) return true;
      }
      return true;
    };
    const passable = (x: number, y: number, d: number) => passes(x, y, d, false) || passes(x, y, d, true);
    const tag = (x: number, y: number) => {
      for (const z of LAYERS) {
        const value = tags[at(x, y, z)] ?? 0;
        if (value === BRIDGE) continue;
        if (value > 0 && value !== NEUTRAL) return value;
      }
      return 0;
    };
    const tileBlocks = (tile: number) => ((passages[tile] ?? 0) & 0x0f) !== 0 || (priorities[tile] ?? 0) !== 0;

    const raw: RawEvent[] = [];
    const list = map.get("events");
    if (isHash(list)) {
      for (const [key, value] of list) {
        const event = objectOf(value);
        const own = event?.get("id");
        const eventId = isInt(own) ? own : isInt(key) ? key : null;
        const x = event?.get("x");
        const y = event?.get("y");
        const pages = event?.get("pages");
        if (!event || eventId === null || !isInt(x) || !isInt(y) || !valid(x, y) || !Array.isArray(pages)) continue;
        const name = String(event.get("name") ?? "");
        const shows = LENS_SHOWS.test(name);
        const lens = LENS_HIDES.test(name);
        const read = pages.flatMap((page) => {
          const held = pageOf(page, id, eventId, tileBlocks);
          return held ? [{ ...held, ...(shows ? { blocks: false } : {}), lens: lens && held.blocks }] : [];
        });
        read.forEach((page, at) => {
          const clears = (later: RawPage) => (later.when.switches ?? []).some((id) => page.switches.includes(id));
          const after = page.shoves.length ? read.slice(at + 1).filter(clears) : [];
          if (!after.length) page.shoves = [];
          for (const later of after) later.blocks = false;
        });
        const sized = SIZED.exec(name);
        const wide = sized ? Math.max(1, Number(sized[1])) : 1;
        const high = sized ? Math.max(1, Number(sized[2])) : 1;
        const tiles: [number, number][] = [];
        for (let dy = 0; dy < high; dy += 1) for (let dx = 0; dx < wide; dx += 1) if (valid(x + dx, y - dy)) tiles.push([x + dx, y - dy]);
        raw.push({ key: `${id}:${eventId}`, x, y, tiles, pages: read });
      }
    }

    const gated = new Map<number, string[]>();
    for (const event of raw) {
      if (!event.pages.some((page) => page.blocks)) continue;
      for (const [tx, ty] of event.tiles) {
        const cell = tx + ty * width;
        gated.set(cell, [...(gated.get(cell) ?? []), event.key]);
      }
    }
    const turning = new Map<number, { key: string; facing: number; pages: number[] }[]>();
    for (const event of raw) {
      for (const facing of DIRECTIONS) {
        const pages = event.pages.flatMap((page, at) => (page.pushes.some((push) => push.facing === facing) ? [at] : []));
        if (!pages.length) continue;
        for (const [tx, ty] of event.tiles) {
          const cell = tx + ty * width;
          turning.set(cell, [...(turning.get(cell) ?? []), { key: event.key, facing, pages }]);
        }
      }
    }
    const apart = (cell: number) => gated.has(cell) || turning.has(cell);
    const water = new Uint8Array(size);
    const falls = new Uint8Array(size);
    const real = new Uint8Array(size);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const cell = x + y * width;
        const value = tag(x, y);
        water[cell] = PASSABLE_WATER.has(value) && !DIRECTIONS.some((d) => passable(x, y, d)) ? 1 : 0;
        falls[cell] = value === WATERFALL ? 1 : 0;
        real[cell] = water[cell] || falls[cell] || gated.has(cell) || DIRECTIONS.some((d) => passable(x, y, d)) ? 1 : 0;
      }
    }

    const parent = new Int32Array(size);
    for (let cell = 0; cell < size; cell += 1) parent[cell] = cell;
    const find = (cell: number): number => {
      let root = cell;
      while (parent[root] !== root) root = parent[root]!;
      while (parent[cell] !== root) {
        const next = parent[cell]!;
        parent[cell] = root;
        cell = next;
      }
      return root;
    };
    const walks = (x: number, y: number, d: number, nx: number, ny: number) => passable(x, y, d) && passable(nx, ny, 10 - d);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const cell = x + y * width;
        if (!real[cell] || apart(cell)) continue;
        for (const d of [2, 6]) {
          const [dx, dy] = STEP[d]!;
          const nx = x + dx;
          const ny = y + dy;
          if (!valid(nx, ny)) continue;
          const next = nx + ny * width;
          if (!real[next] || apart(next)) continue;
          const joined =
            (water[cell] && water[next]) || (falls[cell] && falls[next]) || (!water[cell] && !water[next] && !falls[cell] && !falls[next] && walks(x, y, d, nx, ny));
          if (joined) parent[find(cell)] = find(next);
        }
      }
    }

    const ids = new Int32Array(size).fill(-1);
    const roots = new Map<number, number>();
    for (let cell = 0; cell < size; cell += 1) {
      if (!real[cell]) continue;
      const root = find(cell);
      let node = roots.get(root);
      if (node === undefined) {
        node = this.nodes.length;
        this.nodes.push(id);
        roots.set(root, node);
      }
      ids[cell] = node;
    }
    const runs: number[] = [];
    for (let cell = 0; cell < size; cell += 1) {
      const value = ids[cell]!;
      if (runs.length && runs[runs.length - 2] === value) runs[runs.length - 1] += 1;
      else runs.push(value, 1);
    }
    this.grids[String(id)] = { width, runs };
    this.lookup.set(id, { width, height, ids });

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const cell = x + y * width;
        const from = ids[cell]!;
        if (from < 0) continue;
        for (const d of DIRECTIONS) {
          const [dx, dy] = STEP[d]!;
          const nx = x + dx;
          const ny = y + dy;
          if (!valid(nx, ny)) continue;
          const next = nx + ny * width;
          const to = ids[next]!;
          if (to >= 0 && to !== from) {
            const blockers = [...(gated.get(cell) ?? []), ...(gated.get(next) ?? [])];
            const land = !water[cell] && !water[next] && !falls[cell] && !falls[next];
            if (falls[cell] !== falls[next]) this.edge(from, to, "waterfall");
            else if (water[cell] !== water[next]) {
              if (!blockers.length) this.edge(from, to, "surf");
            } else if ((land && walks(x, y, d, nx, ny)) || water[cell] || falls[cell]) {
              const turn = turning.get(next)?.find((held) => held.facing === d);
              this.edge(from, to, blockers.length ? { open: blockers } : turn ? { idle: turn.key, pages: turn.pages } : undefined);
            }
          }
          if (tag(nx, ny) === LEDGE && !water[cell] && walks(x, y, d, nx, ny)) {
            const lx = x + dx * 2;
            const ly = y + dy * 2;
            if (!valid(lx, ly)) continue;
            const landing = ids[lx + ly * width]!;
            if (landing >= 0 && !water[lx + ly * width]) {
              const blockers = [...(gated.get(next) ?? []), ...(gated.get(lx + ly * width) ?? [])];
              this.edge(from, landing, blockers.length ? { open: blockers } : undefined);
            }
          }
        }
      }
    }

    const around = (tiles: [number, number][]) => {
      const found = new Set<number>();
      for (const [x, y] of tiles) {
        const own = ids[x + y * width]!;
        if (own >= 0) found.add(own);
        for (const d of DIRECTIONS) {
          const [dx, dy] = STEP[d]!;
          if (!valid(x + dx, y + dy)) continue;
          const near = ids[x + dx + (y + dy) * width]!;
          if (near >= 0) found.add(near);
        }
      }
      return [...found];
    };
    const counter = (x: number, y: number) => LAYERS.some((z) => ((passages[at(x, y, z)] ?? 0) & COUNTER) !== 0);
    const acrossCounter = (tiles: [number, number][]) => {
      const found: number[] = [];
      for (const [x, y] of tiles) {
        for (const d of DIRECTIONS) {
          const [dx, dy] = STEP[d]!;
          if (!valid(x + dx * 2, y + dy * 2) || !counter(x + dx, y + dy)) continue;
          const beyond = ids[x + dx * 2 + (y + dy * 2) * width]!;
          if (beyond >= 0) found.push(beyond);
        }
      }
      return found;
    };
    const scenes = raw.flatMap((event) => {
      const pages = event.pages.map(({ when, trigger, switches, raises }) => (trigger === ACTION ? { when, switches: [], raises: [] } : { when, switches, raises }));
      return pages.some((page) => page.switches.length || page.raises.length) ? [{ via: event.key, pages }] : [];
    });
    if (scenes.length) this.scenes[String(id)] = scenes;
    for (const event of raw) {
      if (event.pages.some((page) => page.blocks || page.transfers.length || page.flips.length)) {
        this.events[event.key] = event.pages.map((page) => ({
          when: page.when,
          ...(page.blocks ? { blocks: true as const } : {}),
          ...(page.lens ? { lens: true as const } : {}),
          ...(page.blocks && page.tool ? { tool: page.tool } : {}),
        }));
      }
      if (wanted.has(event.key)) this.spots[event.key] = [...new Set([...around(event.tiles), ...acrossCounter(event.tiles)])];
      const flips = event.pages.flatMap((page, index) => (page.flips.length ? [[String(index), page.flips] as const] : []));
      if (flips.length) this.levers.push({ via: event.key, nodes: around(event.tiles), pages: Object.fromEntries(flips) });
      const targets = new Map<string, { auto: boolean; to: [number, number, number]; items: string[]; needs: number[]; pages: number[] }>();
      event.pages.forEach((page, index) => {
        const auto = page.trigger === AUTORUN || page.trigger === PARALLEL;
        if (!TOUCHED.has(page.trigger) && !auto) return;
        for (const { to, items, needs } of page.transfers) {
          const key = `${auto}:${to.join(",")}:${items.join(",")}:${needs.join(",")}`;
          targets.set(key, { auto, to, items, needs, pages: [...(targets.get(key)?.pages ?? []), index] });
        }
      });
      event.pages.forEach((page, index) => {
        if (!TOUCHED.has(page.trigger) || !page.moves.length) return;
        if (!this.events[event.key]) this.events[event.key] = event.pages.map((held) => ({ when: held.when, ...(held.blocks ? { blocks: true as const } : {}) }));
        const gate: ReachGate = { via: event.key, pages: [index], ...(page.items.length ? { items: page.items } : {}) };
        const starts: [number, number][] = [];
        for (const [tx, ty] of event.tiles) {
          if (PUSHED.has(page.trigger)) starts.push([tx, ty]);
          if (page.trigger === ACTION || page.blocks) {
            for (const d of DIRECTIONS) {
              const [sx, sy] = STEP[d]!;
              starts.push([tx + sx, ty + sy]);
            }
          }
        }
        {
          for (const [nx, ny] of starts) {
            if (!valid(nx, ny)) continue;
            const from = ids[nx + ny * width]!;
            if (from < 0) continue;
            for (const [mx, my] of page.moves) {
              const lx = nx + mx;
              const ly = ny + my;
              if (!valid(lx, ly)) continue;
              const to = ids[lx + ly * width]!;
              if (to >= 0 && to !== from) this.edge(from, to, gate);
            }
          }
        }
      });
      event.pages.forEach((page, index) => {
        if (!TOUCHED.has(page.trigger) || !page.shoves.length) return;
        const gate: ReachGate = { via: event.key, pages: [index] };
        for (const [tx, ty] of event.tiles) {
          const rock = ids[tx + ty * width]!;
          if (rock < 0) continue;
          for (const d of DIRECTIONS) {
            const [sx, sy] = STEP[d]!;
            if (page.shoves.some((facing) => facing === null || facing === d) && valid(tx - sx, ty - sy) && walks(tx - sx, ty - sy, d, tx, ty)) {
              const from = ids[tx - sx + (ty - sy) * width]!;
              if (from >= 0) this.edge(from, rock, gate);
            }
            if (!valid(tx + sx, ty + sy) || !walks(tx, ty, d, tx + sx, ty + sy)) continue;
            const next = tx + sx + (ty + sy) * width;
            const others = [...(gated.get(tx + ty * width) ?? []), ...(gated.get(next) ?? [])].filter((key) => key !== event.key);
            if (ids[next]! >= 0 && !others.length) this.edge(rock, ids[next]!, gate);
          }
        }
      });
      event.pages.forEach((page, index) => {
        if (!page.pushes.length) return;
        if (!this.events[event.key]) this.events[event.key] = event.pages.map((held) => ({ when: held.when, ...(held.blocks ? { blocks: true as const } : {}) }));
        const gate: ReachGate = { via: event.key, pages: [index] };
        const land = (from: number, x: number, y: number, shift: [number, number] | null) => {
          if (from < 0 || !shift || !valid(x + shift[0], y + shift[1])) return;
          const to = ids[x + shift[0] + (y + shift[1]) * width]!;
          if (to >= 0 && to !== from) this.edge(from, to, gate);
        };
        for (const push of page.pushes) {
          for (const [tx, ty] of event.tiles) {
            if (push.facing === null) land(ids[tx + ty * width]!, tx, ty, shiftOf(push.steps, null));
            for (const d of DIRECTIONS) {
              if (push.facing !== null && push.facing !== d) continue;
              const [sx, sy] = STEP[d]!;
              if (valid(tx - sx, ty - sy) && walks(tx - sx, ty - sy, d, tx, ty)) land(ids[tx - sx + (ty - sy) * width]!, tx, ty, shiftOf(push.steps, d));
            }
          }
        }
      });
      for (const { auto, to, items, needs, pages } of targets.values()) {
        const [map, x, y] = to;
        if (auto) this.autoPending.push({ map, x, y, via: event.key, pages, from: id });
        else this.pending.push({ from: around(event.tiles), map, x, y, gate: { via: event.key, pages, ...(items.length ? { items } : {}), ...(needs.length ? { switches: needs } : {}) } });
      }
    }
  }

  private target(map: number, x: number, y: number): number[] {
    const grid = this.lookup.get(map);
    if (!grid || x < 0 || y < 0 || x >= grid.width || y >= grid.height) return [];
    const own = grid.ids[x + y * grid.width]!;
    if (own >= 0) return [own];
    const found = new Set<number>();
    for (const d of DIRECTIONS) {
      const [dx, dy] = STEP[d]!;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= grid.width || ny >= grid.height) continue;
      const near = grid.ids[nx + ny * grid.width]!;
      if (near >= 0) found.add(near);
    }
    return [...found];
  }

  finish(files: Map<string, Uint8Array>): ReachGraph {
    for (const link of this.pending) for (const to of this.target(link.map, link.x, link.y)) for (const from of link.from) this.edge(from, to, link.gate);
    for (const auto of this.autoPending) for (const to of this.target(auto.map, auto.x, auto.y)) this.autos.push({ map: auto.from, to, via: auto.via, pages: auto.pages });
    return { nodes: this.nodes, grids: this.grids, events: this.events, edges: this.edges, autos: this.autos, spots: this.spots, levers: this.levers, scenes: this.scenes, fly: this.fly(files) };
  }

  private fly(files: Map<string, Uint8Array>): ReachFly {
    const metadata = load(files.get(METADATA));
    const outdoor = (Array.isArray(metadata) ? metadata : []).flatMap((held, map) => (map > 0 && Array.isArray(held) && held[OUTDOOR] === true ? [map] : []));
    const regions = load(files.get(TOWN_MAP));
    const targets = (Array.isArray(regions) ? regions : []).flatMap((region) => {
      const places: unknown = Array.isArray(region) ? region[2] : null;
      return (Array.isArray(places) ? places : []).flatMap((place) => {
        if (!Array.isArray(place)) return [];
        const [, , , , map, x, y] = place;
        return isInt(map) && isInt(x) && isInt(y) ? [{ map, nodes: this.target(map, x, y) }] : [];
      });
    });
    return { outdoor, targets };
  }
}

export function buildReach(files: Map<string, Uint8Array>, wanted: ReadonlySet<string>): ReachGraph | null {
  const tilesets = tilesetsOf(files.get(TILESETS));
  if (!tilesets.size) return null;
  const builder = new Builder();
  const paths = [...files.keys()].filter((path) => MAP_FILE.test(path)).sort();
  for (const path of paths) {
    const id = Number(MAP_FILE.exec(path)?.[1]);
    const map = objectOf(load(files.get(path)));
    const tileset = map?.get("tileset_id");
    const held = isInt(tileset) ? tilesets.get(tileset) : undefined;
    if (map && held) builder.map(id, map, held, wanted);
  }
  return builder.finish(files);
}

type Index = { out: Map<number, ReachEdge[]>; into: Map<number, ReachEdge[]>; autos: Map<number, ReachAuto[]>; landings: Set<number> };

const indexes = new WeakMap<ReachGraph, Index>();

function indexOf(graph: ReachGraph): Index {
  const held = indexes.get(graph);
  if (held) return held;
  const out = new Map<number, ReachEdge[]>();
  const into = new Map<number, ReachEdge[]>();
  for (const edge of graph.edges) {
    out.set(edge[0], [...(out.get(edge[0]) ?? []), edge]);
    into.set(edge[1], [...(into.get(edge[1]) ?? []), edge]);
  }
  const autos = new Map<number, ReachAuto[]>();
  for (const auto of graph.autos) autos.set(auto.map, [...(autos.get(auto.map) ?? []), auto]);
  const landings = new Set([...graph.autos.map((auto) => auto.to), ...(graph.fly?.targets ?? []).flatMap((target) => target.nodes)]);
  const index = { out, into, autos, landings };
  indexes.set(graph, index);
  return index;
}

function entered(graph: ReachGraph, start: number[], swims: (gate: "surf" | "waterfall") => boolean, shut: ReadonlySet<string>): boolean {
  const { into, landings } = indexOf(graph);
  const seen = new Set(start);
  const queue = [...start];
  while (queue.length) {
    const node = queue.pop()!;
    if (landings.has(node)) return true;
    for (const [from, , gate] of into.get(node) ?? []) {
      if (seen.has(from)) continue;
      if ((gate === "surf" || gate === "waterfall") && !swims(gate)) continue;
      if (typeof gate === "object" && "open" in gate && gate.open.some((key) => shut.has(key))) continue;
      if (graph.nodes[from] !== graph.nodes[node]) return true;
      seen.add(from);
      queue.push(from);
    }
  }
  return false;
}

function nodeAt(graph: ReachGraph, map: number, x: number, y: number): number[] {
  const grid = graph.grids[String(map)];
  if (!grid) return [];
  const read = (cx: number, cy: number) => {
    if (cx < 0 || cy < 0 || cx >= grid.width) return -1;
    let cell = cx + cy * grid.width;
    for (let at = 0; at < grid.runs.length; at += 2) {
      const count = grid.runs[at + 1]!;
      if (cell < count) return grid.runs[at]!;
      cell -= count;
    }
    return -1;
  };
  const own = read(x, y);
  if (own >= 0) return [own];
  return [read(x, y + 1), read(x - 1, y), read(x + 1, y), read(x, y - 1)].filter((node) => node >= 0);
}

export function reach(graph: ReachGraph, state: ReachState): Reached | null {
  if (!state.at) return null;
  const [map, x, y] = state.at;
  const start = nodeAt(graph, map, x, y);
  if (!start.length) return null;
  const switches = new Set(state.switches);
  const selves = new Set(state.selfSwitches);
  const loose = new Set<number>();
  const could = (when: ReachCondition) =>
    (when.switches ?? []).every((id) => switches.has(id) || loose.has(id)) &&
    (!when.variable || (state.variables[String(when.variable[0])] ?? 0) >= when.variable[1]) &&
    (!when.self || selves.has(when.self));
  const must = (when: ReachCondition) => could(when) && !(when.switches ?? []).some((id) => loose.has(id));
  const known = new Map<string, number[]>();
  const pagesOf = (key: string) => {
    const held = known.get(key);
    if (held) return held;
    const pages = graph.events[key] ?? [];
    const found: number[] = [];
    let at = pages.length - 1;
    for (; at >= 0; at -= 1) {
      if (could(pages[at]!.when)) found.push(at);
      if (must(pages[at]!.when)) break;
    }
    if (at < 0) found.push(-1);
    known.set(key, found);
    return found;
  };
  const aheads = new Map<string, (when: ReachCondition) => boolean>();
  const aheadOn = (on: string) => {
    const held = aheads.get(on);
    if (held) return held;
    const turned = new Set([...switches, ...loose]);
    const raised = new Map<number, number>();
    const comes = (when: ReachCondition) =>
      (when.switches ?? []).every((id) => turned.has(id)) &&
      (!when.variable || Math.max(state.variables[String(when.variable[0])] ?? 0, raised.get(when.variable[0]) ?? 0) >= when.variable[1]) &&
      (!when.self || selves.has(when.self));
    let left = (graph.scenes?.[on] ?? []).flatMap(({ pages }) => pages.slice(Math.max(0, pages.findLastIndex((page) => could(page.when)))));
    for (let played = left.filter((page) => comes(page.when)); played.length; played = left.filter((page) => comes(page.when))) {
      left = left.filter((page) => !played.includes(page));
      for (const page of played) {
        for (const id of page.switches) turned.add(id);
        for (const { id, to } of page.raises) raised.set(id, Math.max(raised.get(id) ?? 0, to ?? Infinity));
      }
    }
    aheads.set(on, comes);
    return comes;
  };
  const holds = (item: string, count = 1) => (state.items[item] ?? 0) >= count;
  const knows = (tool: string) => (state.variables[RECIPES_VARIABLE] ?? 0) >= (TOOL_RECIPES[tool] ?? Infinity);
  const solidOn = (key: string, page: number) => {
    const pages = graph.events[key] ?? [];
    if (page >= 0) {
      const { blocks: solid, lens, tool } = pages[page]!;
      return solid === true && !(lens && holds(LENS_ITEM)) && !(tool && knows(tool));
    }
    const ahead = aheadOn(key.slice(0, key.indexOf(":")));
    return pages.some((held, at) => held.blocks === true && ahead(held.when) && pages.slice(at + 1).some((later) => later.blocks !== true));
  };
  const blocks = (key: string) => pagesOf(key).every((page) => solidOn(key, page));
  const surf = state.badges >= SURF_BADGES && holds(SURF_ITEM);
  const fall = state.badges >= WATERFALL_BADGES;
  const swims = (gate: "surf" | "waterfall") => (gate === "surf" ? surf : fall);
  const here = Object.keys(graph.events).filter((key) => key.startsWith(`${map}:`) && blocks(key));
  const comesPast = (keys: string[]) => !entered(graph, start, swims, new Set(keys));
  const passed = new Set(comesPast([]) ? [] : here.filter((key) => comesPast([key])));
  const tooled = here.filter((key) => !passed.has(key) && pagesOf(key).some((page) => graph.events[key]![page]?.tool));
  if (!comesPast([]) && comesPast(tooled)) for (const key of tooled) passed.add(key);
  const blocking = (key: string) => !passed.has(key) && blocks(key);
  const opens = (gate: ReachGate | undefined) => {
    if (gate === undefined) return true;
    if (gate === "surf" || gate === "waterfall") return swims(gate);
    if ("open" in gate) return gate.open.every((key) => !blocking(key));
    if ("idle" in gate) return pagesOf(gate.idle).some((page) => !gate.pages.includes(page));
    return pagesOf(gate.via).some((page) => gate.pages.includes(page)) && (gate.switches ?? []).every((id) => switches.has(id) || loose.has(id)) && (gate.items ?? []).every((item, _at, all) => holds(item, all.filter((other) => other === item).length));
  };
  const { out, autos } = indexOf(graph);
  const outdoor = new Set(holds(FLY_ITEM) ? (graph.fly?.outdoor ?? []) : []);
  const flown = (graph.fly?.targets ?? []).flatMap((target) => (state.visited?.includes(target.map) ? target.nodes : []));
  const walk = () => {
    const reached = new Set(start);
    const maps = new Set<number>();
    const enteredMaps = new Set<number>();
    const queue = [...start];
    while (queue.length) {
      const node = queue.pop()!;
      const here = graph.nodes[node]!;
      maps.add(here);
      const next: number[] = [];
      for (const edge of out.get(node) ?? []) if (opens(edge[2])) next.push(edge[1]);
      if (!enteredMaps.has(here)) {
        enteredMaps.add(here);
        if (outdoor.has(here)) next.push(...flown);
        for (const auto of autos.get(here) ?? []) if (pagesOf(auto.via).some((page) => auto.pages.includes(page))) next.push(auto.to);
      }
      for (const to of next) {
        if (reached.has(to)) continue;
        reached.add(to);
        queue.push(to);
      }
    }
    return { reached, maps };
  };
  const pulled = (reached: ReadonlySet<number>) =>
    (graph.levers ?? [])
      .filter((lever) => lever.nodes.some((node) => reached.has(node)))
      .flatMap((lever) => pagesOf(lever.via).flatMap((page) => lever.pages[String(page)] ?? []))
      .filter((id) => !loose.has(id));
  let { reached, maps } = walk();
  for (let freed = pulled(reached); freed.length; freed = pulled(reached)) {
    for (const id of freed) loose.add(id);
    known.clear();
    aheads.clear();
    ({ reached, maps } = walk());
  }
  const cut = Object.entries(graph.spots)
    .filter(([key, nodes]) => maps.has(Number(key.split(":")[0])) && !nodes.some((node) => reached.has(node)))
    .map(([key]) => key);
  return { maps: [...maps].sort((a, b) => a - b), cut };
}
