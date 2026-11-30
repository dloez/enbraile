'use strict';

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

exports.handlers = {
	onRename(user, oldid, userid) {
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
	},
};
