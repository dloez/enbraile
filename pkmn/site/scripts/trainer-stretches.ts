import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { evTrainer, outsideLocke, TRAINERS_BY_STRETCH } from "../shared/trainer-stretches.js";

const target = fileURLToPath(new URL("../../games/z/src/z/package/data/trainer_stretches.json", import.meta.url));

const rows = Object.entries(TRAINERS_BY_STRETCH).flatMap(([stretch, trainers]) =>
  trainers.flatMap(([type, name, ...parties]) => {
    const paid = (parties.length > 0 ? parties : [0]).filter((party) => !outsideLocke(type, name, party) && !evTrainer(type, name, party));
    return paid.length > 0 ? [[Number(stretch), type, name, paid]] : [];
  }),
);
writeFileSync(target, `[\n${rows.map((row) => `  ${JSON.stringify(row)}`).join(",\n")}\n]\n`);
console.log(`Wrote ${rows.length} trainers to ${target}`);
