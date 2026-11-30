'use strict';

const http = require('http');
const { timingSafeEqual } = require('crypto');

function required(name) {
	const value = process.env[name];
	if (!value) throw new Error(`${name} is not set`);
	return value;
}

exports.port = Number(process.env.PORT) || 8000;
exports.bindaddress = '0.0.0.0';

exports.loginserver = required('SHOWDOWN_LOGIN_SERVER');
exports.loginserverkeyalgo = required('SHOWDOWN_LOGIN_KEY_ALGO');
const enbraile = require('../dist/config/enbraile');

exports.loginserverpublickeyid = Number(enbraile.SHOWDOWN_KEY_ID);
exports.loginserverpublickey = required('SHOWDOWN_LOGIN_PUBLIC_KEY').replace(/\\n/g, '\n');
exports.serverid = 'enbraile';
exports.proxyip = process.env.SHOWDOWN_PROXY_IPS ? process.env.SHOWDOWN_PROXY_IPS.split(',').map((ip) => ip.trim()) : false;

exports.noguestsecurity = false;
exports.backdoor = false;
exports.consoleips = [];
exports.watchconfig = false;

exports.subprocesses = {
	network: 1,
	simulator: 1,
	validator: 1,
	verifier: 1,
	localartemis: 0,
	remoteartemis: 0,
	friends: 0,
	chatdb: 0,
	modlog: 0,
	pm: 0,
	battlesearch: 0,
	datasearch: 0,
};

const ADMIN_USER_TYPE = '3';
const ADMIN_GROUP = '~';

exports.loginfilter = (user, oldUser, userType) => {
	const admin = userType === ADMIN_USER_TYPE;
	const group = Users.globalAuth.get(user.id);
	if (admin && group !== ADMIN_GROUP) Users.globalAuth.set(user.id, ADMIN_GROUP, user.name);
	if (!admin && group === ADMIN_GROUP) {
		Users.globalAuth.delete(user.id);
		user.tempGroup = Users.Auth.defaultSymbol();
		user.updateIdentity();
	}
};

const SITE_SECRET = process.env.SHOWDOWN_SECRET;
const SITE_SETTER = '~site';
const WATCHER_GROUP = '+';
const made = new Set();
const asking = new Set();

async function leagueFor(userid) {
	const response = await fetch(`${exports.loginserver}players/${encodeURIComponent(userid)}`, {
		headers: { authorization: `Bearer ${SITE_SECRET}` },
	});
	if (!response.ok) throw new Error(`the site answered ${response.status}`);
	return response.json();
}

function letWatch(room, ids) {
	for (const id of ids) if (!room.auth.has(id)) room.auth.set(id, WATCHER_GROUP);
}

function startLeagueGame(game) {
	const running = Rooms.get(game.room);
	if (running) {
		if (game.watchers && running.settings.modjoin) letWatch(running, game.watchers);
		return;
	}
	if (made.has(game.room)) return;
	const users = game.players.map((player) => Users.get(player.id));
	if (users.some((user) => !user || !user.connected)) return;
	const teams = game.players.map((player) => Teams.import(player.team));
	if (teams.some((team) => !team || !team.length)) throw new Error(`${game.room} has a team Showdown cannot read`);
	const hidden = game.watchers !== null;
	made.add(game.room);
	const room = Rooms.createBattle({
		format: toID(game.format),
		roomid: game.room,
		rated: false,
		players: users.map((user, at) => ({ user, team: Teams.pack(teams[at]) })),
		...(hidden ? { isPrivate: 'hidden', modjoin: '%' } : {}),
	});
	if (!room) {
		made.delete(game.room);
		return;
	}
	if (!hidden) return;
	room.privacySetter = new Set([SITE_SETTER]);
	if (room.battle) room.battle.inviteOnlySetter = SITE_SETTER;
	letWatch(room, game.watchers);
}

function askSite(userid) {
	if (!SITE_SECRET || !userid || userid.startsWith('guest') || asking.has(userid)) return;
	asking.add(userid);
	leagueFor(userid)
		.then((answer) => {
			for (const roomid of answer.watch) {
				const room = Rooms.get(roomid);
				if (room && room.settings.modjoin) letWatch(room, [userid]);
			}
			for (const game of answer.games) {
				try {
					startLeagueGame(game);
				} catch (error) {
					Monitor.warn(`League game ${game.room}: ${error.message}`);
				}
			}
		})
		.catch((error) => Monitor.warn(`League game for ${userid}: ${error.message}`))
		.finally(() => asking.delete(userid));
}

const SITE_ROOM = new RegExp(`^battle-${enbraile.SHOWDOWN_PRESET.toLowerCase().replace(/[^a-z0-9]+/g, '')}-[a-z0-9]+g[0-9]+$`);
const FINISH_TIMEOUT_MS = 30 * 1000;
const RETRY_FIRST_MS = 1000;
const RETRY_MOST_MS = 60 * 1000;
const WARN_EVERY = 10;

function definitive(status) {
	return status >= 400 && status < 500 && status !== 408 && status !== 429;
}

function tellSite(finish, attempt) {
	fetch(`${exports.loginserver}battles`, {
		method: 'POST',
		headers: { authorization: `Bearer ${SITE_SECRET}`, 'content-type': 'application/json' },
		body: JSON.stringify(finish),
		signal: AbortSignal.timeout(FINISH_TIMEOUT_MS),
	})
		.then((response) => {
			if (response.ok) {
				for (const userid of finish.players) askSite(userid);
				return;
			}
			if (definitive(response.status)) {
				Monitor.warn(`League battle ${finish.room}: the site refused its finish with ${response.status}`);
				return;
			}
			throw new Error(`the site answered ${response.status}`);
		})
		.catch((error) => {
			if (attempt % WARN_EVERY === 0) Monitor.warn(`League battle ${finish.room}: ${error.message}; trying again`);
			setTimeout(() => tellSite(finish, attempt + 1), Math.min(RETRY_MOST_MS, RETRY_FIRST_MS * 2 ** attempt));
		});
}

const KEPT_FINISHES = 100;
const finishes = new Map();

function keepFinish(finish) {
	finishes.delete(finish.room);
	finishes.set(finish.room, finish);
	if (finishes.size > KEPT_FINISHES) finishes.delete(finishes.keys().next().value);
}

const ADMIN_PREFIX = '/enbraile/';
const ADMIN_HOST = '127.0.0.1';
const adminPort = () => Number(Config.port) + 1;
const ROOM_ID = /^[a-z0-9-]+$/;

function fromSite(request) {
	if (!SITE_SECRET) return false;
	const want = Buffer.from(`Bearer ${SITE_SECRET}`);
	const given = Buffer.from(request.headers.authorization || '');
	return want.length === given.length && timingSafeEqual(want, given);
}

function battleOf(room) {
	const battle = room.battle;
	return {
		room: room.roomid,
		title: room.title,
		format: battle.format,
		players: battle.players.map((player) => player.id),
		started: battle.started,
		ended: battle.ended,
		turn: battle.turn,
		league: made.has(room.roomid) || SITE_ROOM.test(room.roomid),
		hidden: Boolean(room.settings.isPrivate),
		watchers: room.userCount,
	};
}

function roomOf(room) {
	if (room.battle) return { type: 'battle', ...battleOf(room) };
	return { type: room.type, room: room.roomid, title: room.title, privacy: room.settings.isPrivate || false, users: room.userCount };
}

function onlineUsers() {
	const named = [];
	let guests = 0;
	for (const user of Users.users.values()) {
		if (!user.connected) continue;
		if (!user.named) {
			guests++;
			continue;
		}
		named.push({ id: user.id, name: user.name, group: user.tempGroup, rooms: [...user.inRooms], games: [...user.games] });
	}
	return { users: named, guests };
}

async function readyFor(roomid, player) {
	const answer = await leagueFor(player);
	return answer.games.find((one) => one.room === roomid);
}

async function startAgain(roomid, player) {
	const running = Rooms.get(roomid);
	if (running && running.battle && !running.battle.ended) return [409, { started: false, reason: 'running' }];
	const game = await readyFor(roomid, player);
	if (!game) return [404, { started: false, reason: 'notReady' }];
	if (running) running.expire();
	made.delete(roomid);
	startLeagueGame(game);
	return Rooms.get(roomid) ? [200, { started: true }] : [200, { started: false, reason: 'notConnected' }];
}

async function startReady(roomid, player) {
	const game = await readyFor(roomid, player);
	if (!game) return [404, { started: false, reason: 'notReady' }];
	const before = Boolean(Rooms.get(roomid)) || made.has(roomid);
	startLeagueGame(game);
	if (before) return [200, { started: false, reason: 'made' }];
	return Rooms.get(roomid) ? [200, { started: true }] : [200, { started: false, reason: 'notConnected' }];
}

async function resend(roomid) {
	const finish = finishes.get(roomid);
	if (!finish) return [404, { error: 'This server holds no finish for that battle.' }];
	const response = await fetch(`${exports.loginserver}battles`, {
		method: 'POST',
		headers: { authorization: `Bearer ${SITE_SECRET}`, 'content-type': 'application/json' },
		body: JSON.stringify(finish),
		signal: AbortSignal.timeout(FINISH_TIMEOUT_MS),
	});
	return [response.status, { site: await response.json().catch(() => null) }];
}

async function adminAnswer(method, url) {
	const path = url.pathname.slice(ADMIN_PREFIX.length);
	if (method === 'GET' && path === 'users') return [200, onlineUsers()];
	if (method === 'GET' && path === 'rooms') return [200, { rooms: [...Rooms.rooms.values()].map(roomOf) }];
	const found = /^battles\/([^/]+)(?:\/(end|start|ready|resend))?$/.exec(path);
	if (!found || !ROOM_ID.test(found[1])) return [404, { error: 'No such route.' }];
	const [, roomid, action] = found;
	if (method === 'POST' && action === 'resend') return resend(roomid);
	if (method === 'POST' && (action === 'start' || action === 'ready')) {
		const player = toID(url.searchParams.get('player') || '');
		if (!player) return [400, { error: 'Name the player whose league answer holds the game.' }];
		return action === 'start' ? startAgain(roomid, player) : startReady(roomid, player);
	}
	const room = Rooms.get(roomid);
	if (!room || !room.battle) return [404, { error: 'No such battle.' }];
	if (method === 'GET' && !action) return [200, { ...battleOf(room), log: room.getLog(-1) }];
	if (method === 'POST' && action === 'end') {
		const wasRunning = !room.battle.ended;
		room.expire();
		return [200, { ended: true, wasRunning }];
	}
	return [404, { error: 'No such route.' }];
}

function answerAdmin(request, response) {
	const reply = (status, body) => {
		response.writeHead(status, { 'content-type': 'application/json' });
		response.end(JSON.stringify(body));
	};
	if (!fromSite(request)) return reply(401, { error: 'Only the site may ask this.' });
	adminAnswer(request.method, new URL(request.url, 'http://localhost'))
		.then(([status, body]) => reply(status, body))
		.catch((error) => {
			Monitor.warn(`Admin ${request.method} ${request.url}: ${error.message}`);
			reply(502, { error: error.message });
		});
}

exports.startuphook = () => {
	http.createServer(answerAdmin).listen(adminPort(), ADMIN_HOST);
};

exports.customhttpresponse = (request, response) => {
	if (!request.url || !request.url.startsWith(ADMIN_PREFIX)) return false;
	const forward = http.request(
		{ host: ADMIN_HOST, port: adminPort(), method: request.method, path: request.url, headers: { authorization: request.headers.authorization || '' } },
		(answer) => {
			response.writeHead(answer.statusCode || 502, { 'content-type': answer.headers['content-type'] || 'application/json' });
			answer.pipe(response);
		},
	);
	forward.on('error', (error) => {
		response.writeHead(502, { 'content-type': 'application/json' });
		response.end(JSON.stringify({ error: error.message }));
	});
	forward.end();
	return true;
};

exports.handlers = {
	onRename(user, oldid, userid) {
		askSite(userid);
	},
	onBattleEnd(battle, winner, players) {
		const room = battle.room;
		if (!SITE_SECRET || !room || !(made.has(room.roomid) || SITE_ROOM.test(room.roomid))) return;
		const score = battle.logData && battle.logData.score;
		if (!Array.isArray(score) || players.length !== 2) {
			Monitor.warn(`League battle ${room.roomid}: it ended with no score`);
			return;
		}
		const finish = { room: room.roomid, winner: winner || '', players: [...players], score: score.slice(0, 2), log: room.getLog(-1) };
		keepFinish(finish);
		tellSite(finish, 0);
	},
};
