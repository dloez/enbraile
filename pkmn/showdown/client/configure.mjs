import { readFileSync, writeFileSync } from 'node:fs';
import { SHOWDOWN_SERVER_ID } from './showdown.ts';

function required(name) {
	const value = process.env[name];
	if (!value) throw new Error(`${name} is not set`);
	return value;
}

const [clientDir] = process.argv.slice(2);
const port = Number(required('SERVER_PORT'));

const routes = JSON.parse(readFileSync(`${clientDir}/config/routes.json`, 'utf8'));
routes.client = required('CLIENT_HOST');
writeFileSync(`${clientDir}/config/routes.json`, `${JSON.stringify(routes, null, 4)}\n`);

const defaultserver = {
	id: SHOWDOWN_SERVER_ID,
	host: required('SERVER_HOST'),
	port,
	httpport: port === 443 ? 443 : undefined,
	altport: port === 443 ? 443 : undefined,
	registered: true,
};

writeFileSync(`${clientDir}/config/config.js`, `var Config = Config || {};

Config.version = "0";
Config.bannedHosts = [];
Config.whitelist = [];
Config.defaultserver = ${JSON.stringify(defaultserver)};
Config.roomsFirstOpenScript = function () {};
Config.customcolors = {};
`);
