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
exports.loginserverpublickeyid = Number(require('../dist/config/enbraile').SHOWDOWN_KEY_ID);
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
