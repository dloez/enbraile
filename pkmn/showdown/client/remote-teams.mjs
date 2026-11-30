import { readFileSync, writeFileSync } from 'node:fs';

const [clientDir] = process.argv.slice(2);
if (!clientDir) throw new Error('usage: remote-teams.mjs <client dir>');

const path = `${clientDir}/play.pokemonshowdown.com/src/oldclient/storage.js`;
const anchor = '\t\tfor (var i = 0; i < data.teams.length; i++) {\n\t\t\tvar team = data.teams[i];\n';
const dropStubs = `\t\tfor (var held = Storage.teams.length - 1; held >= 0; held--) {
\t\t\tif (/^[^|\\]]*\\|{11}(?:\\][^|\\]]*\\|{11})*$/.test(Storage.teams[held].team)) Storage.teams.splice(held, 1);
\t\t}
`;

const text = readFileSync(path, 'utf8');
if (text.split(anchor).length !== 2) throw new Error(`remote-teams: Storage.loadRemoteTeams in ${path} no longer reads as expected`);
writeFileSync(path, text.replace(anchor, dropStubs + anchor));
console.log('remote-teams: getteams drops held unloaded stubs');
