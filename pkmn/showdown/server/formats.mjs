import { renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = join(dirname(fileURLToPath(import.meta.url)), 'enbraile-formats.json');
const TIMEOUT_MS = 10 * 1000;
const MOD = /^gen[6-9]$/;
const GAME_TYPES = ['singles', 'doubles'];

const text = (value) => typeof value === 'string' && value.length > 0 && value.length <= 200;

function readable(format) {
	return Boolean(format) && text(format.name) && text(format.section) && MOD.test(format.mod) && GAME_TYPES.includes(format.gameType) &&
		Array.isArray(format.ruleset) && format.ruleset.every(text) && typeof format.megaBanned === 'boolean';
}

const login = process.env.SHOWDOWN_LOGIN_SERVER;
const secret = process.env.SHOWDOWN_SECRET;
if (!login || !secret) {
	console.error('Showdown formats: SHOWDOWN_LOGIN_SERVER or SHOWDOWN_SECRET is not set; keeping the formats held');
	process.exit(1);
}
try {
	const response = await fetch(`${login}formats`, { headers: { authorization: `Bearer ${secret}` }, signal: AbortSignal.timeout(TIMEOUT_MS) });
	if (!response.ok) throw new Error(`the site answered ${response.status}`);
	const answer = await response.json();
	if (!answer || !Array.isArray(answer.formats) || !answer.formats.every(readable)) throw new Error('the site sent formats that do not read');
	const next = `${FILE}.next`;
	writeFileSync(next, JSON.stringify({ fetchedAt: new Date().toISOString(), formats: answer.formats }));
	renameSync(next, FILE);
	console.log(`Showdown formats: ${answer.formats.length} from the site`);
} catch (error) {
	console.error(`Showdown formats: ${error.message}; keeping the formats held`);
	process.exit(1);
}
