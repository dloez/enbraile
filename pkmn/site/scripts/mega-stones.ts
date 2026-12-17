import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

type Stone = { stone: string; showdown: string | null };

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const { mega_stones: stones } = JSON.parse(readFileSync(at("../../games/z/src/z/package/data/official.json"), "utf8")) as { mega_stones: Stone[] };
const target = at("../shared/mega-stones.ts");

const lines = stones.map(({ stone, showdown }) => {
  if (!showdown) throw new Error(`${stone} has no Showdown item in official.json`);
  return `  ${stone}: "${showdown}",`;
});
writeFileSync(target, `export const MEGA_STONES: Readonly<Record<string, string>> = {\n${lines.join("\n")}\n};\n`);
console.log(`Wrote ${lines.length} Mega Stones to ${target}`);
