import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Dex, toID } from "@pkmn/dex";
import { Sprites } from "@pkmn/img";

const target = fileURLToPath(new URL("../src/analysis/base-forms.json", import.meta.url));

const spriteOf = (name: string) => Sprites.getPokemon(name, { gen: "gen5" }).url;

const forms: Record<string, string> = {};
for (const species of Dex.species.all()) {
  if (!species.baseForme) continue;
  const id = toID(species.name + species.baseForme);
  if (Dex.species.get(id).name !== species.name || spriteOf(id) === spriteOf(species.name)) continue;
  forms[id] = species.id;
}

const sorted = Object.fromEntries(Object.entries(forms).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(target, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`Wrote ${Object.keys(sorted).length} base forms to ${target}`);
