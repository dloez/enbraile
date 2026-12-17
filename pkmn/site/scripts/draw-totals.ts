import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

type DrawRow = [total: number, last: number, species: string];

const KEPT = 2;

type Entry = { species: string; form: number; stats: number[]; evolves_from: string | null; battle_only: boolean; mega: boolean };

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const { species } = JSON.parse(readFileSync(at("../../games/z/src/z/package/data/official.json"), "utf8")) as { species: Entry[] };
const starterScript = readFileSync(at("../../games/z/game/extracted/es-v2.19/scripts/247_RandomMain.rb"), "utf8");
const target = at("../shared/draw-totals.ts");

const total = (entry: Entry) => entry.stats.reduce((sum, stat) => sum + stat, 0);

const drawable = species.filter((entry) => !entry.battle_only && !entry.mega);

const totals = new Map<string, number>();
for (const entry of drawable) totals.set(entry.species, Math.max(totals.get(entry.species) ?? 0, total(entry)));

const children = new Map<string, Set<string>>();
for (const entry of species) if (entry.evolves_from !== null) children.set(entry.evolves_from, (children.get(entry.evolves_from) ?? new Set()).add(entry.species));

const highest = (name: string): number => Math.max(0, ...[...(children.get(name) ?? [])].flatMap((child) => [totals.get(child) ?? 0, highest(child)]));

const lastOf = (entry: Entry) => Math.max(total(entry), highest(entry.species));

const byTotal = new Map<number, DrawRow[]>();
for (const entry of drawable) {
  const rows = byTotal.get(total(entry)) ?? [];
  if (!rows.some(([, , name]) => name === entry.species)) rows.push([total(entry), lastOf(entry), entry.species]);
  byTotal.set(total(entry), rows);
}

const list = /RANDOM_STARTER_LIST = \[(.*?)\]/s.exec(starterScript)?.[1];
if (!list) throw new Error("No RANDOM_STARTER_LIST in the game's 247_RandomMain.rb");
const starters = new Set([...list.matchAll(/PBSpecies::(\w+)/g)].map((match) => match[1]));

const inOrder = (a: DrawRow, b: DrawRow) => a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : 1);
const drawn = [...byTotal.values()].flatMap((rows) => rows.toSorted(inOrder).slice(0, KEPT)).toSorted(inOrder);
const starting = drawable
  .filter((entry) => entry.form === 0 && starters.has(entry.species))
  .map((entry): DrawRow => [total(entry), lastOf(entry), entry.species])
  .toSorted(inOrder);

const text = (rows: DrawRow[]) => rows.map((row) => `  ${JSON.stringify(row).replaceAll(",", ", ")},`).join("\n");
writeFileSync(
  target,
  `export type DrawRow = readonly [total: number, last: number, species: string];\n\nexport const DRAW_ROWS: readonly DrawRow[] = [\n${text(drawn)}\n];\n\nexport const STARTER_ROWS: readonly DrawRow[] = [\n${text(starting)}\n];\n`,
);
console.log(`Wrote ${drawn.length} species and ${starting.length} starters to ${target}`);
