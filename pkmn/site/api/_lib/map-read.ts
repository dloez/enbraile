import { type DoneRule, type ItemMap, type ItemSpot, isItemKind, type MapItemKind, spotKey } from "../../shared/map-items.js";
import { isPlace, Z_BARRED, Z_EXTRAS } from "../../shared/z-fixed.js";
import { Z_LEGENDARIES } from "../../shared/z-legendaries.js";
import { isHash, isInt, MarshalReader, RubyObject, RubySymbol } from "./export/marshal.js";
import { type ArtSource, artSourceOf } from "./map-art.js";
import { buildReach, type ReachGraph } from "./map-reach.js";
import { Gates } from "./map-gates.js";
import { goneOf, itemRuleOf, objectOfEvent, openedBy, type Opens, opensOf, pagesOf, zShut } from "./map-objects.js";

export const MAP_INFOS = "Data/MapInfos.rxdata";
export const MAP_FILE = /^Data\/Map(\d{3,})\.rxdata$/i;
export const ENCOUNTERS = "Data/encounters.dat";
const WILD_BATTLE = /\bpb(?:Double)?WildBattle\b([^\n]*)/g;
const NAMED_SPECIES = /(?:\bPBSpecies::|(?<!:):)([A-Z][A-Z0-9_]*)/g;
const SHOWN: Record<string, MapItemKind> = { objeto: "ball", objetoMT: "tm", megapiedra: "stone" };
const BUSH = /^baya\d+$/;
const ITEM_BALL = /\bpbItemBall\b/g;
const HIDDEN_COMMANDS = new Set([0, 123, 355, 655]);
const SWITCHES = 121;
const SCRIPT = 355;
const SCRIPT_MORE = 655;
const ACTION = 0;

function objectOf(value: unknown): RubyObject | null {
  return value instanceof RubyObject ? value : null;
}

function load(bytes: Uint8Array): unknown {
  try {
    return new MarshalReader(bytes).load();
  } catch {
    return null;
  }
}

function commands(page: RubyObject): { code: number; text: string }[] {
  const list = page.get("list");
  if (!Array.isArray(list)) return [];
  return list.flatMap((command) => {
    const held = objectOf(command);
    const code = held?.get("code");
    if (!held || !isInt(code)) return [];
    const parameters = held.get("parameters");
    const first = Array.isArray(parameters) ? parameters[0] : undefined;
    return [{ code, text: typeof first === "string" ? first : "" }];
  });
}

function spotKind(event: RubyObject, objects: boolean): MapItemKind | null {
  const pages = event.get("pages");
  const page = Array.isArray(pages) ? objectOf(pages[0]) : null;
  if (!page) return null;
  const list = commands(page);
  const script = list
    .filter((command) => command.code === SCRIPT || command.code === SCRIPT_MORE)
    .map((command) => command.text)
    .join("\n");
  const balls = script.match(ITEM_BALL)?.length ?? 0;
  if (balls === 0) return null;
  const sprite = objectOf(page.get("graphic"))?.get("character_name");
  const name = typeof sprite === "string" ? sprite : "";
  if (name !== "") return SHOWN[name] ?? (BUSH.test(name) ? "berries" : null);
  const hidden = (objects || balls === 1) && page.get("trigger") === ACTION && list.every((command) => HIDDEN_COMMANDS.has(command.code) || (objects && command.code === SWITCHES));
  return hidden ? "hidden" : null;
}

function usesMap(text: string, objects: boolean): boolean {
  return [...text.matchAll(WILD_BATTLE)].some((battle) => {
    const named = [...battle[1]!.matchAll(NAMED_SPECIES)].map((found) => found[1]!);
    return !objects || !named.length || named.some((species) => !Z_LEGENDARIES.has(species));
  });
}

function wildBattleIn(map: RubyObject, id: number, objects: boolean): boolean {
  const events = map.get("events");
  if (!isHash(events)) return false;
  for (const [key, value] of events) {
    const event = objectOf(value);
    const pages = event?.get("pages");
    if (!event || !Array.isArray(pages)) continue;
    const held = event.get("id");
    const own = isInt(held) ? held : isInt(key) ? key : null;
    if (objects && own !== null && zShut(pagesOf(event, id, own), id, own)) continue;
    for (const entry of pages) {
      const page = objectOf(entry);
      if (page && !(objects && (isPlace(Z_EXTRAS, id, own) || isPlace(Z_BARRED, id, own))) && commands(page).some((command) => (command.code === SCRIPT || command.code === SCRIPT_MORE) && usesMap(command.text, objects))) return true;
    }
  }
  return false;
}

function encounterMapsOf(bytes: Uint8Array | undefined): Set<number> {
  const tables = bytes ? load(bytes) : null;
  const out = new Set<number>();
  if (!isHash(tables)) return out;
  for (const [id, value] of tables) {
    const held = objectOf(value);
    if (held) {
      const map = held.get("map");
      const types = held.get("types");
      const met =
        isHash(types) &&
        [...types.values()].some((entries) => Array.isArray(entries) && entries.some((entry) => Array.isArray(entry) && entry[1] instanceof RubySymbol));
      if (isInt(map) && met) out.add(map);
      continue;
    }
    const types = Array.isArray(value) ? value[1] : null;
    const met =
      Array.isArray(types) &&
      types.some((entries) => Array.isArray(entries) && entries.some((entry) => Array.isArray(entry) && isInt(entry[0]) && entry[0] > 0));
    if (isInt(id) && met) out.add(id);
  }
  return out;
}

function sceneOf(spot: ItemSpot): string | null {
  if (isItemKind(spot.kind) || !spot.done || "self" in spot.done) return null;
  return JSON.stringify([spot.kind, spot.label ?? "", spot.done]);
}

function onePerScene(spots: ItemSpot[]): ItemSpot[] {
  const scenes = new Map<string, ItemSpot>();
  return spots.flatMap((spot) => {
    const scene = sceneOf(spot);
    if (scene === null) return [spot];
    const first = scenes.get(scene);
    if (!first) {
      scenes.set(scene, spot);
      return [spot];
    }
    if (spot.battles) {
      const battles = [...(first.battles ?? []), ...spot.battles];
      first.battles = [...new Map(battles.map((battle) => [`${battle.type}|${battle.name}|${battle.party}`, battle])).values()];
    }
    return [];
  });
}

type Read = { shut: Set<number>; gates: Gates; opens: Map<ItemSpot, Opens[]> };

function spotsOf(map: RubyObject, id: number, objects: boolean, read: Read): ItemSpot[] {
  const events = map.get("events");
  if (!isHash(events)) return [];
  const spots: ItemSpot[] = [];
  for (const [key, value] of events) {
    const event = objectOf(value);
    const x = event?.get("x");
    const y = event?.get("y");
    if (!event || !isInt(x) || !isInt(y) || x < 0 || y < 0) continue;
    const kind = spotKind(event, objects);
    const held = event.get("id");
    const own = isInt(held) ? held : isInt(key) ? key : null;
    const at = { x, y, ...(own === null ? {} : { event: own }) };
    const pages = objects && own !== null ? pagesOf(event, id, own) : null;
    if (pages && own !== null && zShut(pages, id, own)) {
      read.shut.add(own);
      continue;
    }
    if (pages && own !== null) read.gates.add(id, own, pages.map((page) => ({ commands: page.commands, opens: opensOf(page) })));
    if (kind) {
      if (!pages || own === null) spots.push({ kind, ...at });
      else {
        const done = itemRuleOf(pages, id, own).done;
        const gone = goneOf(pages, 0, done, id, own);
        const spot: ItemSpot = { kind, ...at, done, ...(gone.length ? { gone } : {}) };
        read.opens.set(spot, openedBy(pages, 0, done ?? null, id, own));
        spots.push(spot);
      }
      continue;
    }
    if (!pages || own === null) continue;
    const object = objectOfEvent(pages, id, own);
    if (object) {
      const { source: _source, openedBy: opens, gone, ...rest } = object;
      const spot: ItemSpot = { ...rest, ...at, ...(gone.length ? { gone } : {}) };
      read.opens.set(spot, opens);
      spots.push(spot);
    }
  }
  const sorted = spots.sort((a, b) => a.y - b.y || a.x - b.x);
  return objects ? onePerScene(sorted) : sorted;
}

type Info = { name: string; parent: number; order: number };

const SIDE = /\s*(?:-\s*)?(?:Norte|Sur|Este|Oeste|P\d+)$/u;

const ROUTE = /^Ruta\s/u;

function family(name: string): string {
  return name.replace(SIDE, "") || name;
}

function infosOf(bytes: Uint8Array): Map<number, Info> | null {
  const infos = load(bytes);
  if (!isHash(infos)) return null;
  const out = new Map<number, Info>();
  for (const [id, value] of infos) {
    const info = objectOf(value);
    const name = info?.get("name");
    const parent = info?.get("parent_id");
    const order = info?.get("order");
    if (isInt(id) && typeof name === "string") out.set(id, { name: name.trim(), parent: isInt(parent) ? parent : 0, order: isInt(order) ? order : id });
  }
  return out;
}

function areaOf(id: number, infos: Map<number, Info>): string | null {
  const own = infos.get(id)?.name;
  const seen = new Set([id]);
  for (let at = infos.get(id)?.parent ?? 0; at > 0 && !seen.has(at); at = infos.get(at)?.parent ?? 0) {
    seen.add(at);
    const name = infos.get(at)?.name;
    if (name && name !== own) return name;
  }
  return null;
}

function rootOf(id: number, infos: Map<number, Info>): number {
  const seen = new Set([id]);
  let at = id;
  for (let up = infos.get(at)?.parent ?? 0; up > 0 && infos.has(up) && !seen.has(up); up = infos.get(up)?.parent ?? 0) {
    seen.add(up);
    at = up;
  }
  return at;
}

function treeOrder(infos: Map<number, Info>): Map<number, number> {
  const children = new Map<number, number[]>();
  for (const [id, info] of infos) {
    const parent = info.parent > 0 && infos.has(info.parent) ? info.parent : 0;
    children.set(parent, [...(children.get(parent) ?? []), id]);
  }
  const out = new Map<number, number>();
  const visit = (parent: number) => {
    const held = (children.get(parent) ?? []).sort((a, b) => infos.get(a)!.order - infos.get(b)!.order || a - b);
    for (const id of held) {
      if (out.has(id)) continue;
      out.set(id, out.size);
      visit(id);
    }
  };
  visit(0);
  for (const id of infos.keys()) if (!out.has(id)) out.set(id, out.size);
  return out;
}

function placesOf(infos: Map<number, Info>): (id: number) => string {
  const roots = new Set([...infos].filter(([id]) => rootOf(id, infos) === id).map(([, info]) => family(info.name)));
  return (id) => {
    const own = family(infos.get(id)!.name);
    if (roots.has(own) || ROUTE.test(own)) return own;
    return family(infos.get(rootOf(id, infos))!.name);
  };
}

function sameAs(condition: Opens, done: DoneRule | null): boolean {
  if (!done) return false;
  if ("switch" in done) return !condition.variable && condition.switches.length === 1 && condition.switches[0] === done.switch;
  if ("variable" in done) return !condition.switches.length && condition.variable?.id === done.variable && condition.variable.value === done.value;
  return false;
}

export type ReadMaps = { maps: ItemMap[]; art: ArtSource[]; reach: ReachGraph | null };

export function readMaps(files: Map<string, Uint8Array>, objects: boolean): ReadMaps | null {
  const infoBytes = files.get(MAP_INFOS);
  const infos = infoBytes ? infosOf(infoBytes) : null;
  if (!infos) return null;
  const encounters = encounterMapsOf(files.get(ENCOUNTERS));
  const order = treeOrder(infos);
  const placeOf = placesOf(infos);
  const maps: ItemMap[] = [];
  const art: ArtSource[] = [];
  const gates = new Gates();
  const opens = new Map<ItemSpot, Opens[]>();
  for (const [path, bytes] of files) {
    const id = Number(MAP_FILE.exec(path)?.[1]);
    const info = infos.get(id);
    if (!info) continue;
    const map = objectOf(load(bytes));
    const width = map?.get("width");
    const height = map?.get("height");
    if (!map || !isInt(width) || !isInt(height) || width < 1 || height < 1) continue;
    const shut = new Set<number>();
    const spots = spotsOf(map, id, objects, { shut, gates, opens }).filter((spot) => spot.x < width && spot.y < height);
    const wild = encounters.has(id) || wildBattleIn(map, id, objects);
    if (!spots.length && !wild) continue;
    maps.push({ id, name: info.name, area: areaOf(id, infos), place: placeOf(id), order: order.get(id)!, width, height, wild, spots });
    const source = artSourceOf(id, map, shut);
    if (source) art.push(source);
  }
  const where = (map: number) => {
    const info = infos.get(map);
    return info ? { id: map, name: info.name, area: areaOf(map, infos), place: placeOf(map) } : null;
  };
  for (const map of maps) {
    for (const spot of map.spots) {
      if (spot.gone) {
        const over = spot.gone.filter((condition) => !sameAs(condition, spot.done ?? null));
        const gone = over.filter((condition) => gates.lasting(condition));
        const away = over.filter((condition) => !gates.lasting(condition));
        if (away.length) spot.away = away;
        if (gone.length) spot.gone = gone;
        else delete spot.gone;
      }
      const held = opens.get(spot);
      if (!held || held.some((condition) => !condition.switches.length && !condition.variable)) continue;
      spot.openedBy = held;
      const stretches = held.flatMap((condition) => gates.stretchOf(condition, where) ?? []);
      if (stretches.length) spot.opensAt = Math.min(...stretches);
    }
  }
  const spots = new Set(maps.flatMap((map) => map.spots.flatMap((spot) => (spot.event === undefined ? [] : [spotKey(map.id, spot.event)]))));
  return { maps: maps.sort((a, b) => a.id - b.id), art, reach: objects ? buildReach(files, spots) : null };
}
