import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const { legendaries } = JSON.parse(readFileSync(at("../../games/z/src/z/package/data/official.json"), "utf8")) as { legendaries: string[] };
const target = at("../shared/z-legendaries.ts");

writeFileSync(target, `export const Z_LEGENDARIES: ReadonlySet<string> = new Set([\n${legendaries.map((name) => `  "${name}",`).join("\n")}\n]);\n`);
console.log(`Wrote ${legendaries.length} legendaries to ${target}`);
