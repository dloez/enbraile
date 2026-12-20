import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Dex } from "@pkmn/dex";
import { Sprites } from "@pkmn/img";
import { PNG } from "pngjs";

const SIZE = 96;
const OPAQUE = 32;
const FOOT_ROWS = 8;
const WORKERS = 8;

const target = fileURLToPath(new URL("../src/feed/sprite-feet.json", import.meta.url));

const pokemon = Dex.species.all().map((species) => Sprites.getPokemon(species.name, { gen: "gen5" }).url);
const urls = [...new Set([...pokemon, pokemon[0]!.replace(/[^/]+$/, "egg.png")])];

function stemOf(url: string): string {
  return url.slice(url.lastIndexOf("/") + 1).replace(/\.png$/, "");
}

function feetOf(png: PNG): [number, number] | null {
  const scale = SIZE / png.height;
  const opaque = (x: number, y: number) => png.data[(y * png.width + x) * 4 + 3]! > OPAQUE;
  const rows: number[] = [];
  for (let y = png.height - 1; y >= 0 && rows.length < FOOT_ROWS; y--) {
    let any = false;
    for (let x = 0; x < png.width && !any; x++) any = opaque(x, y);
    if (any) rows.push(y);
  }
  if (rows.length === 0) return null;
  let sum = 0;
  let count = 0;
  for (let y = 0; y < png.height; y++)
    for (let x = 0; x < png.width; x++)
      if (opaque(x, y)) {
        sum += x + 0.5;
        count++;
      }
  return [Math.round((png.height - 1 - rows[0]!) * scale), Math.round((sum / count) * (SIZE / png.width))];
}

const feet: Record<string, [number, number]> = {};
let missing = 0;
let next = 0;

async function work() {
  while (next < urls.length) {
    const url = urls[next++]!;
    const reply = await fetch(url, { headers: { "user-agent": "sprite-feet/1.0" } });
    if (reply.status === 404) {
      missing++;
      continue;
    }
    if (!reply.ok) throw new Error(`${url} answered ${reply.status}`);
    const found = feetOf(PNG.sync.read(Buffer.from(await reply.arrayBuffer())));
    if (found) feet[stemOf(url)] = found;
  }
}

await Promise.all(Array.from({ length: WORKERS }, work));
const sorted = Object.fromEntries(Object.keys(feet).sort().map((stem) => [stem, feet[stem]!]));
writeFileSync(target, `${JSON.stringify(sorted)}\n`);
console.log(`Wrote ${Object.keys(sorted).length} sprites' feet to ${target}; ${missing} of ${urls.length} have no Gen 5 sprite`);
