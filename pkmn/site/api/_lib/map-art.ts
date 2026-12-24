import { PNG } from "pngjs";
import { isHash, isInt, MarshalReader, RubyObject } from "./export/marshal.js";
import { decodeShrunk, type Rgba } from "./png-shrink.js";

const SOURCE_TILE = 32;
const LAYERS = 3;
const FIRST_TILE = 384;
const AUTOTILE_SPAN = 48;
const ON_TOP = Number.MAX_SAFE_INTEGER;

const AUTOTILES = [
  [27, 28, 33, 34], [5, 28, 33, 34], [27, 6, 33, 34], [5, 6, 33, 34], [27, 28, 33, 12], [5, 28, 33, 12], [27, 6, 33, 12], [5, 6, 33, 12],
  [27, 28, 11, 34], [5, 28, 11, 34], [27, 6, 11, 34], [5, 6, 11, 34], [27, 28, 11, 12], [5, 28, 11, 12], [27, 6, 11, 12], [5, 6, 11, 12],
  [25, 26, 31, 32], [25, 6, 31, 32], [25, 26, 31, 12], [25, 6, 31, 12], [15, 16, 21, 22], [15, 16, 21, 12], [15, 16, 11, 22], [15, 16, 11, 12],
  [29, 30, 35, 36], [29, 30, 11, 36], [5, 30, 35, 36], [5, 30, 11, 36], [39, 40, 45, 46], [5, 40, 45, 46], [39, 6, 45, 46], [5, 6, 45, 46],
  [25, 30, 31, 36], [15, 16, 45, 46], [13, 14, 19, 20], [13, 14, 19, 12], [17, 18, 23, 24], [17, 18, 11, 24], [41, 42, 47, 48], [5, 42, 47, 48],
  [37, 38, 43, 44], [37, 6, 43, 44], [13, 18, 19, 24], [13, 14, 43, 44], [37, 42, 43, 48], [17, 18, 47, 48], [13, 18, 43, 48], [1, 2, 7, 8],
] as const;

type Sprite = { x: number; y: number; tile: number; name: string; direction: number; pattern: number; hue: number; opacity: number; top: boolean };

export type ArtSource = { id: number; tileset: number; width: number; height: number; tiles: Uint16Array; sprites: Sprite[] };

export type Tileset = { image: string; autotiles: string[]; priorities: Uint16Array };

export type ReadGraphics = (paths: string[]) => Promise<Map<string, Uint8Array>>;

export type Table = { xs: number; ys: number; zs: number; cells: Uint16Array };

function objectOf(value: unknown): RubyObject | null {
  return value instanceof RubyObject ? value : null;
}

export function tableOf(value: unknown): Table | null {
  const raw = objectOf(value)?.ivars.get("_dump");
  if (!(raw instanceof Uint8Array) || raw.length < 20) return null;
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const xs = view.getInt32(4, true);
  const ys = view.getInt32(8, true);
  const zs = view.getInt32(12, true);
  const size = view.getInt32(16, true);
  if (size < 0 || raw.length < 20 + size * 2) return null;
  const cells = new Uint16Array(size);
  for (let at = 0; at < size; at += 1) cells[at] = view.getUint16(20 + at * 2, true);
  return { xs, ys, zs, cells };
}

function int(value: unknown, fallback: number): number {
  return isInt(value) ? value : fallback;
}

function spriteOf(event: RubyObject): Sprite | null {
  const x = event.get("x");
  const y = event.get("y");
  const pages = event.get("pages");
  const page = Array.isArray(pages) ? objectOf(pages[0]) : null;
  const graphic = objectOf(page?.get("graphic"));
  if (!page || !graphic || !isInt(x) || !isInt(y)) return null;
  const name = graphic.get("character_name");
  const tile = int(graphic.get("tile_id"), 0);
  const opacity = int(graphic.get("opacity"), 255);
  if ((typeof name !== "string" || name === "") && tile === 0) return null;
  if (opacity <= 0) return null;
  return {
    x,
    y,
    tile,
    name: typeof name === "string" ? name : "",
    direction: int(graphic.get("direction"), 2),
    pattern: int(graphic.get("pattern"), 0),
    hue: int(graphic.get("character_hue"), 0),
    opacity,
    top: page.get("always_on_top") === true,
  };
}

export function artSourceOf(id: number, map: RubyObject, left: ReadonlySet<number> = new Set()): ArtSource | null {
  const width = map.get("width");
  const height = map.get("height");
  const table = tableOf(map.get("data"));
  if (!isInt(width) || !isInt(height) || !table || table.xs !== width || table.ys !== height) return null;
  const tiles = new Uint16Array(width * height * LAYERS);
  tiles.set(table.cells.subarray(0, Math.min(tiles.length, width * height * Math.min(LAYERS, table.zs))));
  const events = map.get("events");
  const sprites: Sprite[] = [];
  if (isHash(events)) {
    for (const [key, value] of events) {
      const event = objectOf(value);
      const held = event?.get("id");
      if (left.has(isInt(held) ? held : Number(key))) continue;
      const sprite = event && spriteOf(event);
      if (sprite && sprite.x >= 0 && sprite.y >= 0 && sprite.x < width && sprite.y < height) sprites.push(sprite);
    }
  }
  return { id, tileset: int(map.get("tileset_id"), 0), width, height, tiles, sprites };
}

export function tilesetsOf(bytes: Uint8Array): Map<number, Tileset> {
  const out = new Map<number, Tileset>();
  let loaded: unknown;
  try {
    loaded = new MarshalReader(bytes).load();
  } catch {
    return out;
  }
  if (!Array.isArray(loaded)) return out;
  loaded.forEach((value, id) => {
    const held = objectOf(value);
    const image = held?.get("tileset_name");
    const autotiles = held?.get("autotile_names");
    const priorities = tableOf(held?.get("priorities"));
    if (!held || typeof image !== "string") return;
    out.set(id, {
      image,
      autotiles: Array.isArray(autotiles) ? autotiles.map((name) => (typeof name === "string" ? name : "")) : [],
      priorities: priorities?.cells ?? new Uint16Array(0),
    });
  });
  return out;
}

export function graphicPath(folder: "Tilesets" | "Autotiles" | "Characters", name: string): string {
  const path = `graphics/${folder.toLowerCase()}/${name.replace(/\\/g, "/").toLowerCase()}`;
  return /\.png$/.test(path) ? path : `${path}.png`;
}

function tilesetPaths(tileset: Tileset | undefined): string[] {
  return tileset ? [graphicPath("Tilesets", tileset.image), ...tileset.autotiles.filter(Boolean).map((name) => graphicPath("Autotiles", name))] : [];
}

function characterNames(sources: ArtSource[]): string[] {
  return [...new Set(sources.flatMap((source) => source.sprites.filter((sprite) => sprite.tile === 0).map((sprite) => sprite.name.toLowerCase())))];
}

export function artPaths(sources: ArtSource[], tilesets: Map<number, Tileset>): string[] {
  const used = [...new Set(sources.map((source) => source.tileset))].flatMap((id) => tilesetPaths(tilesets.get(id)));
  return [...new Set([...used, ...characterNames(sources).map((name) => graphicPath("Characters", name))])].sort();
}

function hued(image: Rgba, hue: number): Rgba {
  if (hue % 360 === 0) return image;
  const angle = (hue * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const m = [
    0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928,
    0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.14, 0.072 - cos * 0.072 - sin * 0.283,
    0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072,
  ];
  const data = new Uint8Array(image.data);
  for (let at = 0; at < data.length; at += 4) {
    const r = data[at]!;
    const g = data[at + 1]!;
    const b = data[at + 2]!;
    data[at] = Math.max(0, Math.min(255, m[0]! * r + m[1]! * g + m[2]! * b));
    data[at + 1] = Math.max(0, Math.min(255, m[3]! * r + m[4]! * g + m[5]! * b));
    data[at + 2] = Math.max(0, Math.min(255, m[6]! * r + m[7]! * g + m[8]! * b));
  }
  return { ...image, data };
}

function blit(target: Rgba, source: Rgba, sx: number, sy: number, w: number, h: number, dx: number, dy: number, opacity = 255) {
  const x0 = Math.max(0, -dx, -sx);
  const y0 = Math.max(0, -dy, -sy);
  const x1 = Math.min(w, target.width - dx, source.width - sx);
  const y1 = Math.min(h, target.height - dy, source.height - sy);
  const into = target.data;
  const from = source.data;
  for (let y = y0; y < y1; y += 1) {
    let s = ((sy + y) * source.width + sx + x0) * 4;
    let d = ((dy + y) * target.width + dx + x0) * 4;
    for (let x = x0; x < x1; x += 1, s += 4, d += 4) {
      const alpha = opacity === 255 ? from[s + 3]! : (from[s + 3]! * opacity) / 255;
      if (alpha === 0) continue;
      if (alpha >= 255) {
        into[d] = from[s]!;
        into[d + 1] = from[s + 1]!;
        into[d + 2] = from[s + 2]!;
        into[d + 3] = 255;
        continue;
      }
      const a = alpha / 255;
      const under = (into[d + 3]! / 255) * (1 - a);
      const out = a + under;
      into[d] = (from[s]! * a + into[d]! * under) / out;
      into[d + 1] = (from[s + 1]! * a + into[d + 1]! * under) / out;
      into[d + 2] = (from[s + 2]! * a + into[d + 2]! * under) / out;
      into[d + 3] = out * 255;
    }
  }
}

type Graphics = { size: number; tileset: Rgba | null; autotiles: (Rgba | null)[]; priorities: Uint16Array; characters: Map<string, Rgba | null> };

function drawTile(target: Rgba, graphics: Graphics, id: number, dx: number, dy: number, opacity = 255) {
  const size = graphics.size;
  if (id >= FIRST_TILE) {
    const at = id - FIRST_TILE;
    if (graphics.tileset) blit(target, graphics.tileset, (at % 8) * size, Math.floor(at / 8) * size, size, size, dx, dy, opacity);
    return;
  }
  if (id < AUTOTILE_SPAN) return;
  const autotile = graphics.autotiles[Math.floor(id / AUTOTILE_SPAN) - 1];
  if (!autotile) return;
  if (autotile.height === size) {
    blit(target, autotile, 0, 0, size, size, dx, dy, opacity);
    return;
  }
  const quarters = AUTOTILES[id % AUTOTILE_SPAN]!;
  const half = size / 2;
  quarters.forEach((quarter, index) => {
    const at = quarter - 1;
    blit(target, autotile, (at % 6) * half, Math.floor(at / 6) * half, half, half, dx + (index % 2) * half, dy + Math.floor(index / 2) * half, opacity);
  });
}

function sheetOf(graphics: Graphics, sprite: Sprite): Rgba | null {
  return graphics.characters.get(`${sprite.name.toLowerCase()}#${sprite.hue}`) ?? null;
}

function drawSprite(target: Rgba, graphics: Graphics, sprite: Sprite) {
  const size = graphics.size;
  const left = sprite.x * size;
  const top = sprite.y * size;
  if (sprite.tile > 0) {
    drawTile(target, graphics, sprite.tile, left, top, sprite.opacity);
    return;
  }
  const sheet = sheetOf(graphics, sprite);
  if (!sheet) return;
  const cw = Math.floor(sheet.width / 4);
  const ch = Math.floor(sheet.height / 4);
  const row = Math.max(0, Math.min(3, sprite.direction / 2 - 1));
  blit(target, sheet, (sprite.pattern % 4) * cw, row * ch, cw, ch, left + Math.floor((size - cw) / 2), top + size - ch, sprite.opacity);
}

function compose(source: ArtSource, graphics: Graphics): Rgba {
  const { width, height, tiles } = source;
  const size = graphics.size;
  const target: Rgba = { width: width * size, height: height * size, data: new Uint8Array(width * height * size * size * 4) };
  const raised: { z: number; tile: number; x: number; y: number; sprite: Sprite | null }[] = [];
  const plane = width * height;
  for (let layer = 0; layer < LAYERS; layer += 1) {
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const id = tiles[layer * plane + y * width + x]!;
        if (id === 0) continue;
        const priority = graphics.priorities[id] ?? 0;
        if (priority === 0) drawTile(target, graphics, id, x * size, y * size);
        else raised.push({ z: (y + 1 + priority) * SOURCE_TILE, tile: id, x, y, sprite: null });
      }
    }
  }
  for (const sprite of source.sprites) {
    const base = (sprite.y + 1) * SOURCE_TILE;
    const sheet = sprite.tile > 0 ? null : sheetOf(graphics, sprite);
    const tall = sheet !== null && (sheet.height / 4) * (SOURCE_TILE / size) > SOURCE_TILE;
    const z = sprite.top ? ON_TOP : sprite.tile > 0 ? base + (graphics.priorities[sprite.tile] ?? 0) * SOURCE_TILE : base + (tall ? SOURCE_TILE - 1 : 0);
    raised.push({ z, tile: 0, x: sprite.x, y: sprite.y, sprite });
  }
  raised.sort((a, b) => a.z - b.z);
  for (const held of raised) {
    if (held.sprite) drawSprite(target, graphics, held.sprite);
    else drawTile(target, graphics, held.tile, held.x * size, held.y * size);
  }
  return target;
}

function encode(image: Rgba): Uint8Array {
  const png = new PNG({ width: image.width, height: image.height });
  png.data = Buffer.from(image.data.buffer, image.data.byteOffset, image.data.byteLength);
  return new Uint8Array(PNG.sync.write(png, { deflateLevel: 9, deflateStrategy: 0, filterType: 0 }));
}

export async function renderArt(
  sources: ArtSource[],
  tilesets: Map<number, Tileset>,
  read: ReadGraphics,
  tile: number,
  put: (id: number, png: Uint8Array) => Promise<void>,
): Promise<number[]> {
  const factor = SOURCE_TILE / tile;
  const groups = new Map<number, ArtSource[]>();
  for (const source of sources) groups.set(source.tileset, [...(groups.get(source.tileset) ?? []), source]);
  const characterBytes = new Map<string, Uint8Array | undefined>();
  const done: number[] = [];
  for (const [id, group] of [...groups].sort(([a], [b]) => a - b)) {
    const tileset = tilesets.get(id);
    const names = characterNames(group);
    const unread = names.filter((name) => !characterBytes.has(name));
    const files = await read([...tilesetPaths(tileset), ...unread.map((name) => graphicPath("Characters", name))]);
    for (const name of unread) characterBytes.set(name, files.get(graphicPath("Characters", name)));
    const characters = new Map<string, Rgba | null>();
    const plain = new Map<string, Rgba | null>();
    for (const source of group) {
      for (const sprite of source.sprites) {
        if (sprite.tile > 0) continue;
        const name = sprite.name.toLowerCase();
        const key = `${name}#${sprite.hue}`;
        if (characters.has(key)) continue;
        if (!plain.has(name)) plain.set(name, await decodeShrunk(characterBytes.get(name), factor));
        const sheet = plain.get(name) ?? null;
        characters.set(key, sheet && hued(sheet, sprite.hue));
      }
    }
    const graphics: Graphics = {
      size: tile,
      tileset: tileset?.image ? await decodeShrunk(files.get(graphicPath("Tilesets", tileset.image)), factor) : null,
      autotiles: await Promise.all((tileset?.autotiles ?? []).map((name) => (name ? decodeShrunk(files.get(graphicPath("Autotiles", name)), factor) : null))),
      priorities: tileset?.priorities ?? new Uint16Array(0),
      characters,
    };
    if (!graphics.tileset) continue;
    for (const source of group) {
      await put(source.id, encode(compose(source, graphics)));
      done.push(source.id);
    }
  }
  return done.sort((a, b) => a - b);
}
