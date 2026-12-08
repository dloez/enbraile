import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [outDir, host, mapPath] = process.argv.slice(2);
if (!outDir || !host || !mapPath) throw new Error('usage: versions.mjs <out dir> <client host> <map file>');

const escaped = host.replace(/[.]/g, '\\.');
const url = new RegExp(`(?:src=|href=|linkStyle\\()"(?://${escaped})?(/(?!/)[^"?\\s]*)\\?([a-z0-9]+)"`, 'g');
const versions = new Set();
for (const entry of readdirSync(outDir, { recursive: true, withFileTypes: true })) {
	if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
	for (const [, path, query] of readFileSync(join(entry.parentPath, entry.name), 'utf8').matchAll(url)) {
		versions.add(`${path}?${query}`);
	}
}
if (![...versions].some(v => v.startsWith('/style/battle.css?')) || versions.size < 20) {
	throw new Error(`versions: found ${versions.size} versioned files, no longer as expected`);
}
writeFileSync(mapPath, [...versions].sort().map(v => `"${v}" "public, max-age=86400";\n`).join(''));
console.log(`versions: ${versions.size} versioned files are cacheable`);
