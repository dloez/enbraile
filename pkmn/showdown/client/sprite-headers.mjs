import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SOURCE = 'https://play.pokemonshowdown.com/sprites/';
const DIRS = ['ani', 'ani-back', 'gen5ani', 'gen5ani-back'];
const HEADER_BYTES = 32;
const WORKERS = 32;
const TRIES = 4;
const HEADERS = { 'User-Agent': 'showdown-client-build' };

const [clientDir] = process.argv.slice(2);
if (!clientDir) throw new Error('usage: sprite-headers.mjs <client dir>');

async function get(url, headers) {
	let error;
	for (let attempt = 0; attempt < TRIES; attempt++) {
		try {
			const response = await fetch(url, { headers: { ...HEADERS, ...headers } });
			if (!response.ok) throw new Error(`${url}: ${response.status}`);
			return Buffer.from(await response.arrayBuffer());
		} catch (caught) {
			error = caught;
			await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** attempt));
		}
	}
	throw error;
}

const jobs = [];
for (const dir of DIRS) {
	const page = (await get(SOURCE + dir + '/')).toString('utf8');
	const names = [...page.matchAll(/class="row" href="\.\/([^"/]+\.gif)"/g)].map(match => decodeURIComponent(match[1]));
	if (!names.length) throw new Error(`${dir}: the listing names no GIF`);
	mkdirSync(join(clientDir, 'play.pokemonshowdown.com/sprites', dir), { recursive: true });
	for (const name of names) jobs.push([dir, name]);
}

let next = 0;
async function worker() {
	while (next < jobs.length) {
		const [dir, name] = jobs[next++];
		const body = await get(SOURCE + dir + '/' + encodeURIComponent(name), { Range: `bytes=0-${HEADER_BYTES - 1}` });
		if (body.subarray(0, 4).toString('latin1') !== 'GIF8') throw new Error(`${dir}/${name}: not a GIF`);
		writeFileSync(join(clientDir, 'play.pokemonshowdown.com/sprites', dir, name), body.subarray(0, HEADER_BYTES));
	}
}
await Promise.all(Array.from({ length: WORKERS }, worker));
console.log(`sprite-headers: ${jobs.length} GIF headers in ${DIRS.join(', ')}`);
