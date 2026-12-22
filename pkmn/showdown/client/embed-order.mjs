import { readFileSync, writeFileSync } from 'node:fs';

const [outDir] = process.argv.slice(2);
if (!outDir) throw new Error('usage: embed-order.mjs <out dir>');

const path = `${outDir}/js/replay-embed.js`;
const text = readFileSync(path, 'utf8');
const parts = text.split(/(scriptEl\.src ?= ?url;)/);
if (parts.length !== 3) throw new Error(`embed-order: requireScript in ${path} no longer reads as expected`);
writeFileSync(path, `${parts[0]}scriptEl.async=false;${parts[1]}${parts[2]}`);
console.log('embed-order: the replay page runs its scripts in order');
