import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_SETTINGS, settingsFile, settingsFileOf } from "../shared/series-settings.js";

const target = fileURLToPath(new URL("../../games/z/src/z/package/default_settings.json", import.meta.url));

const file = settingsFile.parse(settingsFileOf(0, DEFAULT_SETTINGS));
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(file, null, 2)}\n`);
console.log(`Wrote version ${file.version} of the default settings to ${target}`);
