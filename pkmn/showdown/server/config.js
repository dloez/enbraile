'use strict';

const fs = require('fs');
const http = require('http');
const path = require('path');
const { execFile, execFileSync } = require('child_process');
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
exports.routes = { replays: `${process.env.SHOWDOWN_CLIENT_HOST || 'showdown.enbraile.vip'}/replays` };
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
const DEFAULT_LANGUAGE = 'spanish';

exports.loginfilter = (user, oldUser, userType) => {
	if (!user.language) {
		user.language = DEFAULT_LANGUAGE;
		user.update();
	}
	const admin = userType === ADMIN_USER_TYPE;
	const group = Users.globalAuth.get(user.id);
	if (admin && group !== ADMIN_GROUP) Users.globalAuth.set(user.id, ADMIN_GROUP, user.name);
	if (!admin && group === ADMIN_GROUP) {
		Users.globalAuth.delete(user.id);
		user.tempGroup = Users.Auth.defaultSymbol();
		user.updateIdentity();
	}
};

const FORMATS_SCRIPT = path.join(__dirname, 'enbraile-formats.mjs');
const FORMATS_FILE = path.join(__dirname, 'enbraile-formats.json');
const FORMATS_TIMEOUT_MS = 15 * 1000;
const FORMATS_RETRY_MS = 30 * 1000;
let formatsFetched = false;

if (!process.send) {
	try {
		execFileSync(process.execPath, [FORMATS_SCRIPT], { stdio: 'inherit', timeout: FORMATS_TIMEOUT_MS });
		formatsFetched = true;
	} catch {}
}

function fetchFormats() {
	return new Promise((resolve, reject) => {
		execFile(process.execPath, [FORMATS_SCRIPT], { timeout: FORMATS_TIMEOUT_MS }, (error, stdout, stderr) => {
			if (error) reject(new Error((stderr || error.message).trim()));
			else resolve();
		});
	});
}

function heldFormats() {
	try {
		return JSON.parse(fs.readFileSync(FORMATS_FILE, 'utf8'));
	} catch {
		return { formats: [] };
	}
}

const siteFormatNames = () => heldFormats().formats.map((format) => format.name);

function loadFormats() {
	delete require.cache[require.resolve('../dist/config/custom-formats')];
	Dex.formats.formatsListCache = null;
	Dex.formats.rulesetCache.clear();
	Dex.formats.load();
}

function unloadable() {
	const failed = [];
	for (const name of siteFormatNames()) {
		const format = Dex.formats.get(name);
		try {
			if (!format.exists) throw new Error('it did not load');
			Dex.formats.getRuleTable(format);
		} catch (error) {
			failed.push({ name, error: error.message });
		}
	}
	return failed;
}

function pruneFormats() {
	const dropped = unloadable();
	if (!dropped.length) return dropped;
	const held = heldFormats();
	const names = new Set(dropped.map((one) => one.name));
	fs.writeFileSync(FORMATS_FILE, JSON.stringify({ ...held, formats: held.formats.filter((format) => !names.has(format.name)) }));
	loadFormats();
	for (const one of dropped) Monitor.warn(`Showdown formats: ${one.name} dropped: ${one.error}`);
	return dropped;
}

async function reloadFormatsNow() {
	const before = fs.existsSync(FORMATS_FILE) ? fs.readFileSync(FORMATS_FILE) : null;
	await fetchFormats();
	let dropped;
	try {
		loadFormats();
		dropped = pruneFormats();
	} catch (error) {
		if (before) fs.writeFileSync(FORMATS_FILE, before);
		else fs.rmSync(FORMATS_FILE, { force: true });
		loadFormats();
		throw new Error(`the site's formats do not load, so the ones before stay: ${error.message}`);
	}
	Rooms.global.formatList = '';
	void TeamValidatorAsync.PM.respawn();
	void Rooms.PM.respawn();
	Rooms.global.sendAll(Rooms.global.formatListText);
	return { formats: siteFormatNames(), dropped };
}

let reloading = Promise.resolve();

function reloadFormats() {
	const next = reloading.then(reloadFormatsNow, reloadFormatsNow);
	reloading = next.catch(() => {});
	return next;
}

function retryFormats() {
	reloadFormats()
		.then((loaded) => Monitor.notice(`Showdown formats: ${loaded.formats.length} loaded from the site after start`))
		.catch((error) => {
			Monitor.warn(`Showdown formats: ${error.message}; trying again`);
			setTimeout(retryFormats, FORMATS_RETRY_MS);
		});
}

const SITE_SECRET = process.env.SHOWDOWN_SECRET;
exports.servertoken = SITE_SECRET;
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
	if (!Dex.formats.get(game.format).exists) throw new Error(`it plays in ${game.format}, which this server has not loaded`);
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

const SITE_ROOM = enbraile.SITE_ROOM;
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
		named.push({ id: user.id, name: user.name, group: user.tempGroup, locked: Boolean(user.locked), rooms: [...user.inRooms], games: [...user.games] });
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

const MODERATION_SETTINGS = enbraile.SHOWDOWN_SETTINGS;
const REASON_MOST = enbraile.SHOWDOWN_REASON_MOST;
const ANNOUNCE_MOST = enbraile.SHOWDOWN_ANNOUNCE_MOST;
const NAME_MOST = 18;
const CRASHED = 'Pokemon Showdown crashed!';

function standIn(name, lines) {
	const connection = {
		id: 'enbraile-site',
		socketid: '',
		worker: null,
		inRooms: new Set(),
		ip: ADMIN_HOST,
		protocol: 'site',
		connectedAt: Date.now(),
		user: null,
		challenge: '',
		autojoins: '',
		lastRequestedPage: null,
		lastActiveTime: Date.now(),
		openPages: null,
		connections: null,
		send: (data) => lines.push(data),
		sendTo: (room, data) => lines.push(data),
		popup: (message) => lines.push(`|popup|${message}`),
	};
	const user = new Users.User(connection);
	Users.delete(user);
	Users.onlineCount--;
	user.connected = false;
	user.name = name;
	user.id = toID(name);
	user.named = true;
	user.registered = true;
	user.tempGroup = ADMIN_GROUP;
	connection.user = user;
	return user;
}

function refused(lines) {
	for (const line of lines) {
		for (const part of line.split('\n')) {
			if (part.startsWith('|error|')) return part.slice('|error|'.length);
			if (part.startsWith('|popup|') && part.includes('message-error')) return part.slice('|popup|'.length).replace(/^\|html\|/, '').replace(/<[^>]*>/g, '');
		}
	}
	return null;
}

async function runAs(adminName, room, line) {
	const lines = [];
	const user = standIn(adminName, lines);
	Monitor.notice(`Moderation from the site: ${user.name} runs ${line}${room ? ` in ${room.roomid}` : ''}`);
	const context = new Chat.CommandContext({ message: line, user, connection: user.connections[0], room, bypassRoomCheck: true });
	await context.parse();
	const replies = lines.map((one) => one.replace(/^>[^\n]*\n/, ''));
	if (replies.some((one) => one.includes(CRASHED))) return [500, { ran: line, error: 'The command crashed the server; its crash log has the details.', replies }];
	const error = refused(replies);
	if (error) return [409, { ran: line, error, replies }];
	return [200, { ran: line, replies }];
}

function oneLine(text, most) {
	const value = (text || '').trim();
	return value.length <= most && !/[\r\n]/.test(value) ? value : null;
}

async function moderate(kind, id, action, query) {
	const adminName = oneLine(query.get('as'), NAME_MOST);
	if (!adminName || !toID(adminName)) return [400, { error: 'Name the admin the command runs as.' }];
	if (kind === 'users') {
		const target = toID(id);
		if (!target) return [400, { error: 'Name the user.' }];
		if (action === 'unlock') return runAs(adminName, null, `/unlock ${target}`);
		const reason = oneLine(query.get('reason'), REASON_MOST);
		if (reason === null) return [400, { error: `A reason is one line of at most ${REASON_MOST} characters.` }];
		const tail = reason ? `, ${reason}` : '';
		if (action === 'lock') return runAs(adminName, null, `/${query.get('week') === '1' ? 'weeklock' : 'lock'} ${target}${tail}`);
		if (action === 'kick') {
			const roomid = query.get('room');
			const room = roomid ? Rooms.get(roomid) : null;
			if (roomid && !room) return [404, { error: 'No such room.' }];
			return runAs(adminName, room, `/kick ${target}${tail}`);
		}
		return [404, { error: 'No such route.' }];
	}
	const room = Rooms.get(id);
	if (!room) return [404, { error: 'No such room.' }];
	if (action === 'settings') {
		const setting = query.get('setting') || '';
		const value = (query.get('value') || '').trim().toLowerCase();
		const allowed = Object.hasOwn(MODERATION_SETTINGS, setting) ? MODERATION_SETTINGS[setting] : null;
		if (!allowed) return [400, { error: `A setting is one of ${Object.keys(MODERATION_SETTINGS).join(', ')}.` }];
		if (!allowed.test(value)) return [400, { error: `That is not a value ${setting} takes.` }];
		return runAs(adminName, room, `/${setting} ${value}`);
	}
	if (action === 'announce') {
		const message = oneLine(query.get('message'), ANNOUNCE_MOST);
		if (!message) return [400, { error: `An announcement is one line of at most ${ANNOUNCE_MOST} characters.` }];
		return runAs(adminName, room, `/announce ${message}`);
	}
	return [404, { error: 'No such route.' }];
}

async function adminAnswer(method, url) {
	const path = url.pathname.slice(ADMIN_PREFIX.length);
	if (method === 'GET' && path === 'users') return [200, onlineUsers()];
	if (method === 'GET' && path === 'rooms') return [200, { rooms: [...Rooms.rooms.values()].map(roomOf) }];
	if (method === 'POST' && path === 'formats/reload') {
		try {
			return [200, { reloaded: true, ...(await reloadFormats()) }];
		} catch (error) {
			return [502, { reloaded: false, error: error.message, formats: siteFormatNames() }];
		}
	}
	const moderation = /^(users|rooms)\/([^/]+)\/(kick|lock|unlock|settings|announce)$/.exec(path);
	if (method === 'POST' && moderation && ROOM_ID.test(moderation[2])) return moderate(moderation[1], moderation[2], moderation[3], url.searchParams);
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
	Rooms.global.lastBattle = Math.max(Rooms.global.lastBattle, Math.floor(Date.now() / 1000));
	http.createServer(answerAdmin).listen(adminPort(), ADMIN_HOST);
	if (!Config.usesqlite) clearTimeout(Chat.PrivateMessages.clearInterval);
	try {
		if (pruneFormats().length) {
			Rooms.global.formatList = '';
			void TeamValidatorAsync.PM.respawn();
			void Rooms.PM.respawn();
		}
	} catch (error) {
		Monitor.warn(`Showdown formats: ${error.message}`);
	}
	if (!formatsFetched) setTimeout(retryFormats, FORMATS_RETRY_MS);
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
