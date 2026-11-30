import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [outDir, host] = process.argv.slice(2);
if (!outDir || !host) throw new Error('usage: rehost.mjs <out dir> <client host>');

let changed = 0;
for (const entry of readdirSync(outDir, { recursive: true, withFileTypes: true })) {
	if (!entry.isFile() || !/\.(html|css|js)$/.test(entry.name)) continue;
	const path = join(entry.parentPath, entry.name);
	const text = readFileSync(path, 'utf8');
	const next = text.replaceAll('//play.pokemonshowdown.com/', `//${host}/`);
	if (next === text) continue;
	writeFileSync(path, next);
	changed++;
}
console.log(`rehost: ${changed} files point at ${host}`);
