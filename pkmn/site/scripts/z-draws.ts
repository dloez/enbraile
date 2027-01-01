import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

type Pools = {
  Z_DRAW_MONS: [species: string, form: number, total: number, last: number][];
  Z_DRAW_ITEMS: string[];
  Z_DRAW_MOVES: [move: string, strong: boolean, early: boolean][];
  Z_MACHINES: number;
};

const source = process.argv[2];
if (!source) throw new Error("Name the z-draws.json that z check random-items wrote");

const TYPES: Record<keyof Pools, string> = {
  Z_DRAW_MONS: "readonly (readonly [species: string, form: number, total: number, last: number])[]",
  Z_DRAW_ITEMS: "readonly string[]",
  Z_DRAW_MOVES: "readonly (readonly [move: string, strong: boolean, early: boolean])[]",
  Z_MACHINES: "number",
};

const pools = JSON.parse(readFileSync(source, "utf8")) as Pools;
const target = fileURLToPath(new URL("../shared/z-draws.ts", import.meta.url));
writeFileSync(target, (Object.keys(TYPES) as (keyof Pools)[]).map((name) => `export const ${name}: ${TYPES[name]} = ${JSON.stringify(pools[name])};\n`).join("\n"));
console.log(`Wrote ${pools.Z_DRAW_MONS.length} species-forms, ${pools.Z_DRAW_ITEMS.length} items and ${pools.Z_DRAW_MOVES.length} moves to ${target}`);
