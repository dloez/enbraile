import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { TRAINERS_BY_STRETCH } from "../shared/trainer-stretches.js";

const target = fileURLToPath(new URL("../../games/z/src/z/package/data/trainer_stretches.json", import.meta.url));

const rows = Object.entries(TRAINERS_BY_STRETCH).flatMap(([stretch, trainers]) =>
  trainers.map(([type, name, ...parties]) => [Number(stretch), type, name, parties.length > 0 ? parties : [0]]),
);
writeFileSync(target, `[\n${rows.map((row) => `  ${JSON.stringify(row)}`).join(",\n")}\n]\n`);
console.log(`Wrote ${rows.length} trainers to ${target}`);
