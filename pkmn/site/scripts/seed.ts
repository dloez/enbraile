import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { crc32 } from "node:zlib";
import { Dex } from "@pkmn/dex";
import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { client, db, write } from "../api/_lib/db.js";
import { readSave } from "../api/_lib/export/export.js";
import { MarshalWriter, RubyObject } from "../api/_lib/export/marshal.js";
import { saveSlots } from "../api/_lib/export/save-zip.js";
import { readEntry, zipEntries } from "../api/_lib/export/zip.js";
import { abortUpload, completeUpload, partUrl, putObject, startUpload } from "../api/_lib/files.js";
import { ingest, savePrefix } from "../api/_lib/ingest.js";
import { refreshGameDex } from "../api/_lib/game-dex.js";
import { refreshItemIcons } from "../api/_lib/item-icons.js";
import { refreshItemMaps } from "../api/_lib/map-items.js";
import { openTournament, startTournament } from "../api/_lib/tournament.js";
import { banIn, pickSix, recordGame } from "../api/_lib/match.js";
import { tournament, examQuestion, feedReaction, game, gameAction, playerKey, playerState, gameSide, quizAnswer, quizPlayer, quizSession, leagueGame, leagueMatch, leagueRound, leagueTry, milestone, playerTag, pokemonSet, pokemonTag, save, series, seriesEvent, seriesPlayer, seriesSettings, showdownBattle, snapshot, team, teamSource, user } from "../api/_lib/schema.js";
import { fightReplay } from "../shared/fight-replay.js";
import { battleLogKey, keepFight, replayUrl, shareFight } from "../api/_lib/battle-replays.js";
import { battleId } from "../api/_lib/showdown.js";
import { TOURNAMENT_BROUGHT, TOURNAMENT_TEAM_SIZE, standings } from "../shared/league.js";
import { seriesPool } from "../api/_lib/series-pool.js";
import { DEFAULT_SHOWDOWN, type SeriesShowdown, showdownBattleRoom, showdownFormatName } from "../shared/showdown.js";
import { suggestMilestone } from "../shared/save-upload.js";
import type { MilestoneMark } from "../shared/series.js";
import type { ExamQuestionInput } from "../shared/exam.js";
import { DEFAULT_SETTINGS, settingsFileOf } from "../shared/series-settings.js";
import { RELEASE_MANIFEST, type ReleaseManifest } from "../shared/games.js";
import { extrasPrefix } from "../api/_lib/player-keys.js";
import type { FeedEvent, Reaction, SeriesEventOf } from "../shared/feed.js";
import type { Snapshot } from "../shared/snapshot.js";
import type { SyncState } from "../shared/sync.js";
import { emptySlots, MOVE_SLOTS } from "../shared/team.js";
import { pokemonKey } from "../shared/tags.js";
import { partSizeFor, uploadParts } from "../shared/upload.js";
import { ballLabel, factsOf } from "../api/_lib/wrapped.js";
import { scoreOf, scriptOf } from "../shared/wrapped.js";
import { testAdmin, testPlayer } from "./accounts.js";
import { requireLocal } from "./target.js";

const admin = { name: "admin", password: "admin-password" };

const known = new Map<string, string>();

function idOf(name: string): string | undefined {
  return known.get(name.toLowerCase());
}

function rowsOf(names: readonly string[]): { id: string; name: string }[] {
  const ids = names.flatMap((name) => idOf(name) ?? []);
  return ids.length === 0 ? [] : db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, ids)).all();
}
const testPlayers = [
  { name: "Red", allowed: true },
  { name: "Blue", allowed: true },
  { name: "Leaf", allowed: false },
];
const seedGame = { name: "Pokémon Añil + Randomlocke", fileName: "anil-stand-in.zip" };

const seedZGame = { name: "Pokémon Z + Randomlocke", fileName: "es-v2.19-package-v1-stand-in.zip", build: "es-v2.19", folder: "Pokemon Z v2.19" };
const seedSeries = {
  number: 1,
  name: "Series 1",
  players: ["Red", "Blue"],
  rules: new URL("../../../docs/pkmn/series/1/reference/rules.md", import.meta.url),
  milestones: [
    ["Gym 1", "round"],
    ["Gym 2", "round"],
    ["Gym 3", "round"],
    ["Gym 4", "none"],
    ["Gym 5", "round"],
    ["Gym 6", "none"],
    ["Gym 7", "round"],
    ["Gym 8", "none"],
    ["Victory Road", "league"],
    ["Hall of Fame", "none"],
    ["Tournament", "tournament"],
  ] satisfies [string, MilestoneMark][],
};
const buildSeries = {
  number: 3,
  name: "Series 3",
  players: ["Red", "Blue"],
  keyed: "Red",
  megas: "Blue",
  keyId: "seed-key-red-id",
  milestones: [
    ["Gym 1", "none"],
    ["Gym 2", "none"],
    ["Cámaras de Reflexión", "none"],
    ["El Arma Definitiva", "league"],
    ["Epílogo", "none"],
    ["Tournament", "tournament"],
  ] satisfies [string, MilestoneMark][],
  extra: { player: "Red", path: "Graphics/Characters/follower.txt", text: "A stand-in for a per-player extra file.\n" },
};

const hiddenSeries = {
  number: 4,
  name: "Hidden test",
  players: ["Red"],
  keyId: "seed-key-red-hidden-id",
  secret: "seed-key-red-hidden",
  milestones: [
    ["Gym 1", "none"],
    ["Gym 2", "none"],
    ["Cámaras de Reflexión", "none"],
    ["El Arma Definitiva", "league"],
    ["Epílogo", "none"],
  ] satisfies [string, MilestoneMark][],
  event: { kind: "capture", data: { species: "Pikachu", nickname: "Prueba", level: 5, map: "Ruta 1", pc: null } } satisfies SeriesEventOf,
  gyms: [1, 2, 3, 4],
};

const examSeries = {
  number: 5,
  name: "Exam test",
  players: ["Red"],
  milestones: [
    ["Gym 1", "none"],
    ["El Arma Definitiva", "league"],
    ["Epílogo", "none"],
  ] satisfies [string, MilestoneMark][],
  rules: "## Fair play\n\n- **No reloading** to undo what happened. See [the league](#the-league).\n\n## The league\n\n- Open teams: both see each other's team before the battle.",
  rulesEs: "## Juego limpio\n\n- **No se recarga** para deshacer lo que ha pasado. Mira [la liga](#la-liga).\n\n## La liga\n\n- Equipos abiertos: cada uno ve el equipo del otro antes del combate.",
  questions: [
    {
      question: { en: "A Pokémon of yours faints. What happens to it?", es: "Se debilita un Pokémon tuyo. ¿Qué pasa con él?" },
      answers: [
        { text: { en: "It is dead for the rest of the run", es: "Está muerto el resto de la partida" }, right: true },
        { text: { en: "It comes back at the Pokémon Center", es: "Vuelve en el Centro Pokémon" }, right: false },
        { text: { en: "It comes back after the next gym", es: "Vuelve tras el siguiente gimnasio" }, right: false },
      ],
      why: { en: "Nothing a player does brings a fainted Pokémon back.", es: "Nada de lo que haga un jugador devuelve a un Pokémon debilitado." },
      section: { en: "rule-nuzlocke", es: "rule-nuzlocke" },
    },
    {
      question: { en: "May you reload to undo a death?", es: "¿Puedes recargar para deshacer una muerte?" },
      answers: [
        { text: { en: "Yes, once per gym", es: "Sí, una vez por gimnasio" }, right: false },
        { text: { en: "No, never", es: "No, nunca" }, right: true },
      ],
      why: { en: "What happened stays, reload or not.", es: "Lo que ha pasado se queda, recargues o no." },
      section: { en: "fair-play", es: "juego-limpio" },
    },
  ] satisfies ExamQuestionInput[],
};

const seedState: SyncState = {
  pokemon: [
    { species: "chespin", nickname: "Erizo", gender: "M", shiny: false, level: 12, nature: "adamant", ability: "overgrow", abilities: null, types: ["Grass"], ivs: null, evs: null, stats: null },
    { species: "fletchling", nickname: "Pico", gender: "F", shiny: false, level: 10, nature: "jolly", ability: "bigpecks", abilities: null, types: ["Normal", "Flying"], ivs: null, evs: null, stats: null },
    { species: "zigzagoon", nickname: "Rayas", gender: "M", shiny: true, level: 8, nature: "timid", ability: "pickup", abilities: null, types: ["Normal"], ivs: null, evs: null, stats: null },
  ],
  items: [{ item: "POTION", showdown: null, pocket: 2, quantity: 3 }],
  tms: [],
  party: 2,
  fainted: [],
  trainer: { name: "Red", id: 12345, money: 3000, badges: [true] },
  playTime: 5400,
  counters: { deaths: 0, shinies: 1, saves: 4, events: 3 },
  wild: [{ map: 5, species: ["fletchling", "zigzagoon"] }],
  used: [3, 5],
  abilityChange: true,
  selfSwitches: ["5:3:A"],
  switches: [1, 60],
  variables: { "7": 2 },
  at: [3, 40, 30],
  visited: [3],
};

const evenIvs = { hp: 20, atk: 20, def: 20, spa: 20, spd: 20, spe: 20 };

const noEvs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

const seedMegaState: SyncState = {
  ...seedState,
  pokemon: [
    {
      species: "charizard", nickname: "Brasa", gender: "M", shiny: false, level: 50, nature: "bold", ability: "magmaarmor", abilities: { base: ["hugepower", "magmaarmor"], hidden: [] }, types: ["Fire", "Flying"], ivs: evenIvs, evs: noEvs, stats: null, personalId: 301,
      heldItem: { item: "CHARIZARDITEX", showdown: "charizarditex", pocket: 6 },
      megas: [{ stone: "CHARIZARDITEX", showdown: "charizarditex", ability: "reckless" }],
    },
    {
      species: "garchomp", nickname: "Garchomp", gender: "F", shiny: true, level: 50, nature: "jolly", ability: "hydration", abilities: { base: ["hydration"], hidden: ["slowstart"] }, types: ["Dragon", "Ground"], ivs: evenIvs, evs: noEvs, stats: null, personalId: 302,
      megas: [{ stone: "GARCHOMPITE", showdown: "garchompite", ability: "frisk" }, { stone: "GARCHOMPITEZ", showdown: "garchompitez", ability: "motordrive" }],
    },
    { species: "absol", nickname: "Luna", gender: "F", shiny: false, level: 50, nature: "adamant", ability: "flowerveil", abilities: { base: ["flowerveil", "drought"], hidden: ["effectspore"] }, types: ["Dark"], ivs: evenIvs, evs: noEvs, stats: null, personalId: 303, megas: [] },
    {
      species: "lycanrocdusk", nickname: "Lycanroc", gender: "M", shiny: false, level: 50, nature: "jolly", ability: "sandstream", abilities: { base: ["sandstream"], hidden: [] }, types: ["Rock"], ivs: evenIvs, evs: noEvs, stats: null, personalId: 304, megas: [],
      forms: [{ species: "lycanroc", ability: "flareboost", abilities: { base: ["flareboost"], hidden: [] } }, { species: "lycanrocmidnight", ability: "toughclaws", abilities: { base: ["toughclaws"], hidden: [] } }],
    },
  ],
  items: [
    { item: "CHARIZARDITEX", showdown: "charizarditex", pocket: 6, quantity: 1 },
    { item: "GARCHOMPITE", showdown: "garchompite", pocket: 6, quantity: 1 },
    { item: "GARCHOMPITEZ", showdown: "garchompitez", pocket: 6, quantity: 1 },
  ],
  party: 4,
};

const finishedSeries = { number: 2, name: "Series 2", players: ["Red", "Blue"], milestone: "Tournament", extraPlayTime: 7200 };

const seedSnapshot = { player: "Red", saves: new URL("../saves/", import.meta.url), fallback: "Hall of Fame" };

const wrappedSeed = { players: ["Ethan", "Lyra", "Kris"], milestones: ["Gym 2", "Gym 5", "Gym 7", "Victory Road", "Hall of Fame", "Tournament"], balls: ["POKEBALL", "GREATBALL", "ULTRABALL", "DIVEBALL", "QUICKBALL", "POKEBALL"] };
const seedTeam = { name: "Seed team", members: 3 };

const seedTag = { name: "Seed tag", defaults: ["lead", "hazard-setter"] };

const seedSet = { name: "Seed set", notes: "The seed's saved set, on the Seed team's first member" };

const seedLeague = [
  {
    milestone: "Gym 1",
    a: "Red",
    b: "Blue",
    games: [
      { winner: "Red", faintedA: 1, faintedB: 6 },
      { winner: "Blue", faintedA: 6, faintedB: 3 },
      { winner: "Red", faintedA: 2, faintedB: 6 },
    ],
  },
  { milestone: "Gym 2", a: "Blue", b: "Red", games: [] },
];

const seedDoubles: SeriesShowdown = { ...DEFAULT_SHOWDOWN, gen: 7, gameType: "doubles", brought: 4, gimmicks: { ...DEFAULT_SHOWDOWN.gimmicks, zMove: false } };

const seedReplay = {
  milestone: "Gym 1",
  showdown: DEFAULT_SHOWDOWN,
  mode: "open" as const,
  game: 1,
  sides: {
    p1: ["Pikachu", "Charizard"],
    p2: ["Eevee", "Squirtle", "Bulbasaur", "Rattata", "Pidgey", "Zubat"],
  },
};

function seedReplayLog(a: string, b: string): string {
  const { p1, p2 } = seedReplay.sides;
  const lines = [`|j|☆${a}`, `|j|☆${b}`, "|gametype|singles", `|player|p1|${a}|1|`, `|player|p2|${b}|2|`, `|teamsize|p1|${p1.length}`, `|teamsize|p2|${p2.length}`, "|gen|9", `|tier|${showdownFormatName(seedSeries.number, seedReplay.showdown, seedReplay.mode)}`, "|", "|t:|0", "|start"];
  const out = (side: "p1" | "p2", species: string) => `|switch|${side}a: ${species}|${species}, L50|100/100`;
  let mine = 0;
  let turn = 1;
  lines.push(out("p1", p1[mine]), out("p2", p2[0]), `|turn|${turn}`);
  for (const [at, foe] of p2.entries()) {
    if (at === 1) {
      lines.push(`|move|p2a: ${foe}|Tackle|p1a: ${p1[mine]}`, `|-damage|p1a: ${p1[mine]}|0 fnt`, `|faint|p1a: ${p1[mine]}`, "|upkeep");
      mine += 1;
      lines.push(out("p1", p1[mine]), `|turn|${++turn}`);
    }
    lines.push(`|move|p1a: ${p1[mine]}|Thunderbolt|p2a: ${foe}`, `|-damage|p2a: ${foe}|0 fnt`, `|faint|p2a: ${foe}`, "|upkeep");
    if (at + 1 < p2.length) lines.push(out("p2", p2[at + 1]), `|turn|${++turn}`);
  }
  lines.push("|", `|win|${a}`);
  return `${lines.join("\n")}\n`;
}

const seedFreeReplay = { id: "gen9serie1amistoso-1", format: "[Gen 9] Serie 1 Amistoso", players: ["Blue", "Red"] };

const seedTournamentGame = { winner: "Red", faintedA: 3, faintedB: 6, bans: { Red: 0, Blue: 1 } };

const seedFix = { player: "Red" };

const seedTry = { player: "Red", combatsWon: 2, fell: [2, 3, 3], species: ["snorlax", "venusaur", "staraptor"] };

const gameItems = new URL("../../games/anil/game/base/es-v4.14/Graphics/Items/", import.meta.url);

async function standInFiles(): Promise<{ name: string; data: Buffer }[]> {
  const files = [{ name: "stand-in.txt", data: Buffer.from("A stand-in for the game's files on the local stack.\n") }];
  const icons = (await readdir(gameItems).catch(() => [])).filter((name) => name.toLowerCase().endsWith(".png")).sort();
  for (const name of icons) files.push({ name: `Graphics/Items/${name}`, data: await readFile(new URL(encodeURIComponent(name), gameItems)) });
  return files;
}

function rubyObject(cls: string, ivars: Record<string, unknown>): RubyObject {
  const object = new RubyObject(cls);
  for (const [name, value] of Object.entries(ivars)) object.ivars.set(`@${name}`, value);
  return object;
}

function standInEvent(id: number, x: number, y: number, sprite: string, script: string, trigger = 0): RubyObject {
  const list = [
    rubyObject("RPG::EventCommand", { code: 355, indent: 0, parameters: [script] }),
    rubyObject("RPG::EventCommand", { code: 0, indent: 0, parameters: [] }),
  ];
  const graphic = rubyObject("RPG::Event::Page::Graphic", { character_name: sprite });
  return rubyObject("RPG::Event", { id, name: `EV${String(id).padStart(3, "0")}`, x, y, pages: [rubyObject("RPG::Event::Page", { graphic, trigger, list })] });
}

function standInMap(width: number, height: number, events: RubyObject[]): Buffer {
  const map = rubyObject("RPG::Map", { width, height, events: new Map(events.map((event) => [event.get("id"), event])) });
  return Buffer.from(new MarshalWriter().dump(map));
}

function standInMaps(folder: string): { name: string; data: Buffer }[] {
  const infos = new Map([
    [1, rubyObject("RPG::MapInfo", { name: "Pueblo Lienzo", parent_id: 0 })],
    [2, rubyObject("RPG::MapInfo", { name: "Casa", parent_id: 1 })],
    [3, rubyObject("RPG::MapInfo", { name: "Ruta 1", parent_id: 0 })],
    [4, rubyObject("RPG::MapInfo", { name: "Cueva Pasaje", parent_id: 0 })],
    [5, rubyObject("RPG::MapInfo", { name: "Ruta 2", parent_id: 0 })],
    [6, rubyObject("RPG::MapInfo", { name: "Torre", parent_id: 0 })],
  ]);
  const densities = [25, 10, 10, 0, 0, 0, 0, 0, 0, 25, 25, 25, 25];
  const encounters = new Map<number, unknown>([
    [3, [densities, [[[661, 2, 4], [263, 2, 4]], null, null]]],
    [4, [densities, [null, [[41, 5, 7]], null]]],
    [6, [densities, [null, null, null]]],
  ]);
  const ball = (id: number, x: number, y: number) => standInEvent(id, x, y, "objeto", "Kernel.pbItemBall(PBItems::POTION)");
  return [
    { name: `${folder}/Data/MapInfos.rxdata`, data: Buffer.from(new MarshalWriter().dump(infos)) },
    { name: `${folder}/Data/Map001.rxdata`, data: standInMap(40, 30, [ball(1, 4, 5), standInEvent(2, 20, 12, "objetoMT", "Kernel.pbItemBall(PBItems::TM17)"), standInEvent(3, 30, 25, "", "Kernel.pbItemBall(PBItems::PEARL)")]) },
    { name: `${folder}/Data/Map002.rxdata`, data: standInMap(12, 10, [standInEvent(1, 6, 3, "megapiedra", "Kernel.pbItemBall(PBItems::PIDGEOTITA)"), standInEvent(2, 2, 2, "anciano", "Kernel.pbItemBall(PBItems::SOOTHEBELL)")]) },
    { name: `${folder}/Data/Map003.rxdata`, data: standInMap(20, 50, [ball(1, 3, 40), ball(2, 15, 9), standInEvent(3, 10, 20, "", "Kernel.pbItemBall(PBItems::REPEL)", 1)]) },
    { name: `${folder}/Data/Map004.rxdata`, data: standInMap(30, 30, []) },
    { name: `${folder}/Data/Map005.rxdata`, data: standInMap(20, 40, [standInEvent(1, 8, 8, "", "pbWildBattle(PBSpecies::SNORLAX, 30)")]) },
    { name: `${folder}/Data/Map006.rxdata`, data: standInMap(15, 15, []) },
    { name: `${folder}/Data/encounters.dat`, data: Buffer.from(new MarshalWriter().dump(encounters)) },
  ];
}

function standInZip(files: { name: string; data: Buffer }[]): Uint8Array {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name);
    const crc = crc32(file.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(file.data.length, 18);
    local.writeUInt32LE(file.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(file.data.length, 20);
    central.writeUInt32LE(file.data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, name, file.data);
    centrals.push(central, name);
    offset += local.length + name.length + file.data.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

async function uploadZip(key: string, zip: Uint8Array) {
  const uploadId = await startUpload(key);
  try {
    const parts = await uploadParts(zip.length, partSizeFor(zip.length), async (part, start, end, _onProgress, signal) => {
      const response = await fetch(await partUrl(key, uploadId, part, end - start), {
        method: "PUT",
        body: zip.subarray(start, end),
        signal,
      });
      const etag = response.headers.get("etag");
      if (!response.ok || !etag) throw new Error(`The file store refused part ${part} (${response.status})`);
      return etag;
    });
    await completeUpload(key, uploadId, parts);
  } catch (error) {
    await abortUpload(key, uploadId).catch(() => undefined);
    throw error;
  }
}

async function seedTheGame() {
  const [existing] = await db.select({ id: game.id }).from(game).where(eq(game.name, seedGame.name));
  if (existing) return;
  const id = crypto.randomUUID();
  const key = `games/${id}/${crypto.randomUUID()}.zip`;
  const zip = standInZip(await standInFiles());
  await uploadZip(key, zip);
  await db.insert(game).values({
    id,
    name: seedGame.name,
    fileKey: key,
    fileName: seedGame.fileName,
    fileSize: zip.length,
    uploadedAt: new Date(),
  });
  await refreshItemIcons(id, key, null);
}

const STAND_IN_ITEMS = [
  "1,REPEL,Flor Rep. Pequeña,Flores Rep. Pequeñas,1,700,\"Repele Pokémon salvajes débiles.\",2,0,0,",
  "17,POTION,Poción,Pociones,2,300,\"Restaura 20 PS.\",1,1,0,",
  "38,TINYMUSHROOM,Mini Seta,Mini Setas,1,20000,\"Seta pequeña y poco común.\",0,0,0,",
  "41,PEARL,Perla,Perlas,1,1400,\"Perla bonita.\",0,0,0,",
  "263,RARECANDY,Caramelo Raro,Caramelos Raros,2,1,\"Sube a un Pokémon de nivel.\",1,0,0,",
  "",
].join("\r\n");

const STAND_IN_SPECIES = [
  "[25]",
  "Name=Pikachu",
  "InternalName=PIKACHU",
  "[26]",
  "Name=Raichu",
  "InternalName=RAICHU",
  "FormNames=,Alola",
  "[479]",
  "Name=Rotom",
  "InternalName=ROTOM",
  "FormNames=Normal Rotom,Heat Rotom,Wash Rotom,Frost Rotom,Fan Rotom,Mow Rotom",
  "",
].join("\r\n");

const STAND_IN_MOVES = [
  '43,THUNDERBOLT,Rayo,080,95,ELECTRIC,Special,100,15,10,00,0,bef,"Una potente descarga eléctrica."',
  '70,QUICKATTACK,Ataque Rápido,000,40,NORMAL,Physical,100,30,0,00,1,abef,"Ataque que siempre golpea primero."',
  "",
].join("\r\n");

const STAND_IN_ABILITIES = ['9,STATIC,Elec. Estática,"Puede paralizar al mínimo contacto."', '31,LIGHTNINGROD,Pararrayos,"Atrae y neutraliza los ataques eléctricos."', ""].join("\r\n");

async function seedTheZGame(): Promise<string | null> {
  const [existing] = await db.select({ id: game.id }).from(game).where(eq(game.name, seedZGame.name));
  if (existing) return null;
  const id = crypto.randomUUID();
  const key = `games/${id}/${crypto.randomUUID()}.zip`;
  const settings = Buffer.from(`${JSON.stringify(settingsFileOf(1, DEFAULT_SETTINGS), null, 2)}\n`);
  const files = { "mkxp.json": Buffer.from('{"preloadScript": []}\n'), "z_settings.json": settings };
  const manifest: ReleaseManifest = {
    build: seedZGame.build,
    packageVersion: 1,
    commit: "stand-in",
    files: Object.entries(files)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([path, data]) => ({ path, sha256: createHash("sha256").update(data).digest("hex"), size: data.length })),
  };
  const zip = standInZip([
    { name: `${seedZGame.folder}/stand-in.txt`, data: Buffer.from("A stand-in for Pokémon Z's files on the local stack.\n") },
    ...standInMaps(seedZGame.folder),
    { name: `${seedZGame.folder}/PBS/items.txt`, data: Buffer.from(STAND_IN_ITEMS) },
    { name: `${seedZGame.folder}/PBS/pokemon.txt`, data: Buffer.from(STAND_IN_SPECIES) },
    { name: `${seedZGame.folder}/PBS/moves.txt`, data: Buffer.from(STAND_IN_MOVES) },
    { name: `${seedZGame.folder}/PBS/abilities.txt`, data: Buffer.from(STAND_IN_ABILITIES) },
    ...Object.entries(files).map(([name, data]) => ({ name: `${seedZGame.folder}/${name}`, data })),
    { name: `${seedZGame.folder}/${RELEASE_MANIFEST}`, data: Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`) },
  ]);
  await uploadZip(key, zip);
  await db.insert(game).values({
    id,
    name: seedZGame.name,
    fileKey: key,
    fileName: seedZGame.fileName,
    fileSize: zip.length,
    uploadedAt: new Date(),
    baseBuild: seedZGame.build,
    releaseManifest: manifest,
  });
  await refreshGameDex(id, key);
  await refreshItemMaps(id, key, seedZGame.build);
  await refreshItemIcons(id, key, null);
  return `the game ${seedZGame.name} with a stand-in zip of build ${seedZGame.build} carrying a stand-in package release`;
}

async function seedTheSeries() {
  const [existing] = await db.select({ id: series.id }).from(series).where(eq(series.number, seedSeries.number));
  if (existing) return;
  const [seeded] = await db.select({ id: game.id }).from(game).where(eq(game.name, seedGame.name));
  if (!seeded) throw new Error(`The game ${seedGame.name} is missing`);
  const players = rowsOf(seedSeries.players);
  const rules = await readFile(seedSeries.rules, "utf8");
  const id = crypto.randomUUID();
  write((tx) => {
    tx.insert(series).values({
      id,
      number: seedSeries.number,
      name: seedSeries.name,
      gameId: seeded.id,
      scene: "route",
      ingestion: "manual",
      siteSpends: false,
      rules,
      state: "running",
      startedAt: new Date(),
    }).run();
    tx.insert(seriesPlayer).values(players.map((p) => ({ seriesId: id, userId: p.id }))).run();
    tx.insert(milestone).values(
      seedSeries.milestones.map(([name, mark], position) => ({ id: crypto.randomUUID(), seriesId: id, position, name, mark })),
    ).run();
  });
}

async function seedParty(): Promise<number[]> {
  const [first] = (await readdir(seedSnapshot.saves).catch(() => [])).filter((name) => name.toLowerCase().endsWith(".zip")).sort();
  if (!first) return [];
  const zip = new Uint8Array(await readFile(new URL(encodeURIComponent(first), seedSnapshot.saves)));
  const [slot] = saveSlots(zip);
  const entry = zipEntries(zip).find((candidate) => candidate.name === slot.entry);
  if (!entry) return [];
  const trainer = readSave(readEntry(zip, entry), entry.name).get("player") as RubyObject;
  const party = trainer.get("party");
  return Array.isArray(party) ? party.flatMap((pokemon) => (pokemon instanceof RubyObject && typeof pokemon.get("personalID") === "number" ? [pokemon.get("personalID") as number] : [])) : [];
}

async function seedTheSnapshot(): Promise<string | null> {
  const zips = (await readdir(seedSnapshot.saves).catch(() => [])).filter((name) => name.toLowerCase().endsWith(".zip")).sort();
  if (zips.length === 0) return null;
  const [row] = await db.select({ id: series.id }).from(series).where(eq(series.number, seedSeries.number));
  const [player] = rowsOf([seedSnapshot.player]);
  if (!row || !player) throw new Error(`${seedSeries.name} or ${seedSnapshot.player} is missing`);
  const [taken] = await db
    .select({ id: snapshot.id })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .where(and(eq(save.seriesId, row.id), eq(save.userId, player.id)));
  if (taken) return null;
  const fileName = zips[0];
  const zip = await readFile(new URL(encodeURIComponent(fileName), seedSnapshot.saves));
  const [slot] = saveSlots(zip);
  const milestones = await db
    .select({ id: milestone.id, name: milestone.name, mark: milestone.mark })
    .from(milestone)
    .where(eq(milestone.seriesId, row.id))
    .orderBy(asc(milestone.position));
  const name = suggestMilestone(milestones, slot) ?? seedSnapshot.fallback;
  const chosen = milestones.find((m) => m.name === name);
  if (!chosen) throw new Error(`${seedSeries.name} has no milestone ${name}`);
  const key = `${savePrefix(row.id, player.id)}${crypto.randomUUID()}.zip`;
  await uploadZip(key, zip);
  const done = await ingest({ seriesId: row.id, userId: player.id, milestoneId: chosen.id, fileKey: key, fileName, slot: slot.entry, uploadedBy: null });
  const seeded = `${seedSnapshot.player}'s ${chosen.name} snapshot from ${fileName} (${done.pokemon} Pokémon, ${done.fainted} fainted)`;
  const earlier = milestones[milestones.indexOf(chosen) - 1];
  const before = earlier ? await seedTheEarlierSnapshot(row.id, player.id, chosen.id, earlier.id) : null;
  return before ? `${seeded}, and a ${earlier!.name} one before it with ${before} still alive` : seeded;
}

async function seedTheEarlierSnapshot(seriesId: string, userId: string, laterId: string, milestoneId: string): Promise<string | null> {
  const [later] = await db
    .select()
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .where(and(eq(save.seriesId, seriesId), eq(save.userId, userId), eq(snapshot.milestoneId, laterId)));
  if (!later) return null;
  const data = structuredClone(later.snapshot.data);
  const index = data.fainted.findLastIndex((m) => m.personalId !== null && m.species !== null && Dex.species.get(m.species).exists);
  if (index < 0) return null;
  const [member] = data.fainted.splice(index, 1);
  if (!member?.species) return null;
  const { gameSpecies: _gameSpecies, ...alive } = member;
  data.pokemon.push({ ...alive, species: member.species });
  data.playTime = data.playTime === null ? null : Math.max(0, data.playTime - 3600);
  const { id: _id, milestoneId: _later, takenAt: _takenAt, ...kept } = later.snapshot;
  await db.insert(snapshot).values({
    ...kept,
    id: crypto.randomUUID(),
    milestoneId,
    data: data satisfies Snapshot,
    pokemon: data.pokemon.length,
    fainted: data.fainted.length,
  });
  return member.nickname ?? Dex.species.get(member.species).name;
}

async function seedTheTeam(): Promise<string | null> {
  const [row] = await db.select({ id: series.id }).from(series).where(eq(series.number, seedSeries.number));
  const [player] = rowsOf([seedSnapshot.player]);
  if (!row || !player) throw new Error(`${seedSeries.name} or ${seedSnapshot.player} is missing`);
  const [made] = await db.select({ id: team.id }).from(team).where(eq(team.ownerId, player.id));
  if (made) return null;
  const [latest] = await db
    .select({ id: snapshot.id, data: snapshot.data, milestone: milestone.name })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, row.id), eq(save.userId, player.id)))
    .orderBy(desc(milestone.position))
    .limit(1);
  if (!latest) return null;
  const party = await seedParty();
  const rank = (personalId: number | null | undefined) => {
    const at = party.indexOf(personalId ?? -1);
    return at < 0 ? party.length : at;
  };
  const picked = latest.data.pokemon
    .map((p, index) => ({ p, index }))
    .sort((a, b) => rank(a.p.personalId) - rank(b.p.personalId))
    .slice(0, seedTeam.members);
  const slots = emptySlots();
  picked.forEach(({ p, index }, slot) => {
    slots[slot] = {
      source: latest.id,
      index,
      species: p.species,
      item: null,
      ability: null,
      nature: null,
      moves: Array.from({ length: MOVE_SLOTS }, (_, at) => p.moves?.current[at] ?? null),
    };
  });
  const id = crypto.randomUUID();
  write((tx) => {
    tx.insert(team).values({ id, ownerId: player.id, name: seedTeam.name, slots, pool: seriesPool(tx, row.id) }).run();
    tx.insert(teamSource).values({ teamId: id, snapshotId: latest.id, position: 0 }).run();
  });
  return `${seedSnapshot.player}'s ${seedTeam.name} of ${Math.min(seedTeam.members, latest.data.pokemon.length)} on their ${latest.milestone} snapshot`;
}

async function seedTheSet(): Promise<string | null> {
  const [player] = rowsOf([seedSnapshot.player]);
  if (!player) throw new Error(`${seedSnapshot.player} is missing`);
  const [made] = await db.select({ id: pokemonSet.id }).from(pokemonSet).where(eq(pokemonSet.ownerId, player.id));
  if (made) return null;
  const [held] = await db.select({ id: team.id, slots: team.slots }).from(team).where(and(eq(team.ownerId, player.id), eq(team.name, seedTeam.name)));
  const first = held?.slots[0];
  if (!held || !first || "free" in first) return null;
  const [source] = await db.select({ data: snapshot.data, seriesId: save.seriesId }).from(snapshot).innerJoin(save, eq(save.id, snapshot.saveId)).where(eq(snapshot.id, first.source));
  const mon = source?.data.pokemon[first.index];
  if (!source || !mon) return null;
  const id = crypto.randomUUID();
  write((tx) => {
    tx.insert(pokemonSet).values({ id, ownerId: player.id, seriesId: source.seriesId, species: first.species, ...seedSet, item: null, ability: mon.ability ?? null, nature: mon.nature ?? null, moves: first.moves }).run();
    tx
      .update(team)
      .set({ slots: held.slots.map((member, at) => (at === 0 && member ? { ...member, set: id } : member)) })
      .where(eq(team.id, held.id)).run();
  });
  return `${seedSnapshot.player}'s ${seedSet.name} for ${first.species}, on the ${seedTeam.name}'s first member`;
}

async function seedTheTags(): Promise<string | null> {
  const [player] = rowsOf([seedSnapshot.player]);
  if (!player) throw new Error(`${seedSnapshot.player} is missing`);
  const [made] = await db.select({ id: playerTag.id }).from(playerTag).where(eq(playerTag.ownerId, player.id));
  if (made) return null;
  const [held] = await db.select({ slots: team.slots }).from(team).where(and(eq(team.ownerId, player.id), eq(team.name, seedTeam.name)));
  const first = held?.slots[0];
  if (!first || "free" in first) return null;
  const [source] = await db.select({ data: snapshot.data }).from(snapshot).where(eq(snapshot.id, first.source));
  const mon = source?.data.pokemon[first.index];
  if (!mon) return null;
  const [owner] = await db.select({ userId: save.userId }).from(snapshot).innerJoin(save, eq(save.id, snapshot.saveId)).where(eq(snapshot.id, first.source));
  const id = crypto.randomUUID();
  write((tx) => {
    tx.insert(playerTag).values({ id, ownerId: player.id, name: seedTag.name }).run();
    tx.insert(pokemonTag).values({ ownerId: player.id, key: pokemonKey(owner?.userId ?? player.id, first.source, { personalId: mon.personalId ?? null, index: first.index }), tags: [...seedTag.defaults, id] }).run();
  });
  return `${seedSnapshot.player}'s "${seedTag.name}" with ${seedTag.defaults.join(" and ")} on the ${seedTeam.name}'s first member`;
}

async function seedTheLeague(): Promise<string | null> {
  const [row] = await db.select({ id: series.id }).from(series).where(eq(series.number, seedSeries.number));
  if (!row) throw new Error(`${seedSeries.name} is missing`);
  const [opened] = await db.select({ id: leagueRound.id }).from(leagueRound).where(eq(leagueRound.seriesId, row.id));
  if (opened) return null;
  const milestones = await db.select({ id: milestone.id, name: milestone.name }).from(milestone).where(eq(milestone.seriesId, row.id));
  const players = rowsOf(seedSeries.players);
  const idOf = (name: string) => players.find((p) => p.name === name)?.id;
  const played: { matchId: string; games: { winner: string; faintedA: number; faintedB: number }[] }[] = [];
  write((tx) => {
    for (const round of seedLeague) {
      const at = milestones.find((m) => m.name === round.milestone);
      const a = idOf(round.a);
      const b = idOf(round.b);
      if (!at || !a || !b) throw new Error(`${seedSeries.name} has no ${round.milestone}, ${round.a} or ${round.b}`);
      const roundId = crypto.randomUUID();
      const matchId = crypto.randomUUID();
      tx.insert(leagueRound).values({ id: roundId, seriesId: row.id, milestoneId: at.id, mode: "open" }).run();
      tx.insert(leagueMatch).values({ id: matchId, roundId, position: 0, playerA: a, playerB: b }).run();
      played.push({ matchId, games: round.games.map((game) => ({ ...game, winner: idOf(game.winner)! })) });
    }
  });
  for (const [at, { matchId, games }] of played.entries()) {
    for (const [index, game] of games.entries()) {
      const replayed = seedLeague[at].milestone === seedReplay.milestone && index + 1 === seedReplay.game;
      const moved = await recordGame(matchId, { ...game, replay: replayed ? replayUrl(battleId(showdownBattleRoom(matchId, seedReplay.game, seedSeries.number, seedReplay.showdown, seedReplay.mode))) : null }, null);
      if (!moved.done) throw new Error(`The seed's game was refused: ${moved.refused}`);
    }
  }
  const score = (games: { winner: string }[], a: string, b: string) =>
    games.length === 0 ? "to play" : `${games.filter((g) => g.winner === a).length}–${games.filter((g) => g.winner === b).length} in ${games.length} games`;
  return `its league's rounds at ${seedLeague.map((r) => `${r.milestone} (${r.a} v ${r.b}, ${score(r.games, r.a, r.b)})`).join(" and ")}`;
}

async function seedTheReplay(): Promise<string | null> {
  const [row] = await db
    .select({ match: leagueMatch, game: leagueGame })
    .from(leagueMatch)
    .innerJoin(leagueRound, eq(leagueRound.id, leagueMatch.roundId))
    .innerJoin(milestone, eq(milestone.id, leagueRound.milestoneId))
    .innerJoin(series, eq(series.id, leagueRound.seriesId))
    .innerJoin(leagueGame, and(eq(leagueGame.matchId, leagueMatch.id), eq(leagueGame.number, seedReplay.game)))
    .where(and(eq(series.number, seedSeries.number), eq(milestone.name, seedReplay.milestone)));
  if (!row) return null;
  const id = battleId(showdownBattleRoom(row.match.id, seedReplay.game, seedSeries.number, seedReplay.showdown, seedReplay.mode));
  const [held] = await db.select({ id: showdownBattle.id }).from(showdownBattle).where(eq(showdownBattle.id, id));
  if (held) return null;
  const players = await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, [row.match.playerA, row.match.playerB]));
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? "?";
  const winnerIsA = row.game.winnerId === row.match.playerA;
  const [a, b] = winnerIsA ? [row.match.playerA, row.match.playerB] : [row.match.playerB, row.match.playerA];
  const { p1 } = seedReplay.sides;
  const logKey = battleLogKey(id);
  await putObject(logKey, Buffer.from(seedReplayLog(nameOf(a), nameOf(b))), "text/plain; charset=utf-8");
  const left = { [a]: p1.length - 1, [b]: 0 };
  await db.insert(showdownBattle).values({ id, matchId: row.match.id, number: seedReplay.game, winnerId: row.game.winnerId, leftA: left[row.match.playerA], leftB: left[row.match.playerB], logKey, outcome: "recorded" });
  return `a stored Showdown battle for its ${seedReplay.milestone} game ${seedReplay.game}, ${nameOf(a)} beating ${nameOf(b)}${row.game.replay ? ", its replay linked from the game" : ", its replay unlinked since SHOWDOWN_CLIENT_URL was unset when the league was seeded"}`;
}

async function seedTheFreeReplay(): Promise<string | null> {
  const [held] = await db.select({ id: showdownBattle.id }).from(showdownBattle).where(eq(showdownBattle.id, seedFreeReplay.id));
  if (held) return null;
  const [a, b] = seedFreeReplay.players;
  const logKey = battleLogKey(seedFreeReplay.id);
  await putObject(logKey, Buffer.from(seedReplayLog(a, b).replace(`|tier|${showdownFormatName(seedSeries.number, seedReplay.showdown, seedReplay.mode)}`, `|tier|${seedFreeReplay.format}`)), "text/plain; charset=utf-8");
  await db.insert(showdownBattle).values({ id: seedFreeReplay.id, logKey, players: seedFreeReplay.players, format: seedFreeReplay.format });
  return `a free battle's uploaded replay, ${a} beating ${b}, at /replays/${seedFreeReplay.id}`;
}

async function seedTheTry(): Promise<string | null> {
  const [row] = await db.select({ id: series.id }).from(series).where(eq(series.number, seedSeries.number));
  const [player] = rowsOf([seedTry.player]);
  if (!row || !player) throw new Error(`${seedSeries.name} or ${seedTry.player} is missing`);
  const [logged] = await db.select({ id: leagueTry.id }).from(leagueTry).where(and(eq(leagueTry.seriesId, row.id), eq(leagueTry.playerId, player.id)));
  if (logged) return null;
  const members = seedTry.species.map((one, at) => ({ species: one, fell: seedTry.fell[at] ?? null }));
  await db.insert(leagueTry).values({ id: crypto.randomUUID(), seriesId: row.id, playerId: player.id, teamId: null, combatsWon: seedTry.combatsWon, members, loggedBy: player.id });
  return `a Pokémon League try of ${seedTry.player}'s, ${seedTry.combatsWon} combats won`;
}

async function seedTheFinishedSeries(): Promise<string | null> {
  const [existing] = await db.select({ id: series.id }).from(series).where(eq(series.number, finishedSeries.number));
  if (existing) return null;
  const [first] = await db.select().from(series).where(eq(series.number, seedSeries.number));
  const [player] = rowsOf([seedSnapshot.player]);
  if (!first || !player) throw new Error(`${seedSeries.name} or ${seedSnapshot.player} is missing`);
  const [latest] = await db
    .select({ snapshot })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, first.id), eq(save.userId, player.id)))
    .orderBy(desc(milestone.position))
    .limit(1);
  const players = rowsOf(finishedSeries.players);
  const id = crypto.randomUUID();
  const milestones = seedSeries.milestones.map(([name, mark], position) => ({ id: crypto.randomUUID(), seriesId: id, position, name, mark }));
  const chosen = milestones.find((m) => m.name === finishedSeries.milestone)!;
  const now = new Date();
  write((tx) => {
    tx.insert(series).values({
      id,
      number: finishedSeries.number,
      name: finishedSeries.name,
      gameId: first.gameId,
      scene: "night",
      ingestion: "manual",
      rules: first.rules,
      rulesEs: first.rulesEs,
      state: "finished",
      startedAt: now,
      finishedAt: now,
    }).run();
    tx.insert(seriesPlayer).values(players.map((p) => ({ seriesId: id, userId: p.id }))).run();
    tx.insert(milestone).values(milestones).run();
    if (!latest) return;
    const saveId = crypto.randomUUID();
    tx.insert(save).values({ id: saveId, seriesId: id, userId: player.id }).run();
    const data = structuredClone(latest.snapshot.data);
    data.playTime = data.playTime === null ? null : data.playTime + finishedSeries.extraPlayTime;
    data.lives = { left: 2, start: 3 };
    const { id: _id, saveId: _save, milestoneId: _milestone, takenAt: _takenAt, ...kept } = latest.snapshot;
    tx.insert(snapshot).values({ ...kept, id: crypto.randomUUID(), saveId, milestoneId: chosen.id, data: data satisfies Snapshot }).run();
  });
  return latest ? `${finishedSeries.name} finished, on the night sky, with ${seedSnapshot.player}'s ${chosen.name} snapshot copied from their latest in ${seedSeries.name}, two hours longer` : `${finishedSeries.name} finished, on the night sky`;
}

async function seedTheTournament(): Promise<string | null> {
  const [row] = await db.select({ id: series.id }).from(series).where(eq(series.number, finishedSeries.number));
  if (!row) throw new Error(`${finishedSeries.name} is missing`);
  const [held] = await db.select({ id: tournament.id }).from(tournament).where(eq(tournament.seriesId, row.id));
  if (held) return null;
  const players = await db.select({ id: seriesPlayer.userId }).from(seriesPlayer).where(eq(seriesPlayer.seriesId, row.id));
  const sheets = await db
    .select({ owner: save.userId, snapshot })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, row.id), eq(milestone.name, finishedSeries.milestone)));
  const [sheet] = sheets;
  if (!sheet) return null;
  write((tx) => {
    for (const player of players) {
      if (sheets.some((one) => one.owner === player.id)) continue;
      const saveId = crypto.randomUUID();
      tx.insert(save).values({ id: saveId, seriesId: row.id, userId: player.id }).run();
      const { id: _id, saveId: _save, takenAt: _takenAt, ...kept } = sheet.snapshot;
      tx.insert(snapshot).values({ ...kept, id: crypto.randomUUID(), saveId }).run();
    }
  });
  const order = standings(players.map((p) => p.id), [], new Map(), row.id).map((s) => s.player);
  const opened = await openTournament(row.id, order, order, "open", null);
  if (!opened.done) throw new Error(`The seed's tournament was refused: ${opened.refused}`);
  write((tx) => {
    const made = tx
      .select({ id: team.id, source: teamSource.snapshotId })
      .from(team)
      .innerJoin(teamSource, eq(teamSource.teamId, team.id))
      .innerJoin(tournament, eq(tournament.id, team.tournamentId))
      .where(eq(tournament.seriesId, row.id)).all();
    for (const one of made) {
      const held = tx.select({ data: snapshot.data }).from(snapshot).where(eq(snapshot.id, one.source)).get();
      const picked = held!.data.pokemon.slice(0, TOURNAMENT_TEAM_SIZE).map((p, index) => ({
        source: one.source,
        index,
        species: p.species,
        item: null,
        ability: index === 0 ? ([...(p.abilities?.base ?? []), ...(p.abilities?.hidden ?? [])].find((a) => a !== p.ability) ?? null) : null,
        nature: index === 0 ? (p.nature === "adamant" ? "modest" : "adamant") : null,
        moves: Array.from({ length: MOVE_SLOTS }, (_, at) => p.moves?.current[at] ?? null),
      }));
      const slots = [...picked, ...Array.from({ length: TOURNAMENT_TEAM_SIZE - picked.length }, () => null)];
      tx.update(team).set({ slots, lockedAt: new Date() }).where(eq(team.id, one.id)).run();
    }
  });
  const started = await startTournament(row.id, null);
  if (!started.done) throw new Error(`The seed's tournament start was refused: ${started.refused}`);
  return `each player's ${finishedSeries.milestone} snapshot, its tournament opened, each team filled with its snapshot's first ${TOURNAMENT_TEAM_SIZE}, the first given another ability and nature, and locked, and started with ${finishedSeries.players.join(" and ")}, their final to play`;
}

async function seedTheTournamentGame(): Promise<string | null> {
  const [row] = await db.select({ id: series.id }).from(series).where(eq(series.number, finishedSeries.number));
  if (!row) throw new Error(`${finishedSeries.name} is missing`);
  const [final] = await db.select().from(leagueMatch).innerJoin(tournament, eq(tournament.id, leagueMatch.tournamentId)).where(eq(tournament.seriesId, row.id));
  if (!final) return null;
  const match = final.league_match;
  if (match.gamesA !== null) return null;
  const [sided] = await db.select({ number: gameSide.number }).from(gameSide).where(eq(gameSide.matchId, match.id)).limit(1);
  if (sided) return null;
  const players = await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, [match.playerA, match.playerB]));
  const idOf = (name: string) => players.find((p) => p.name === name)?.id;
  const sheets = await db
    .select({ owner: save.userId, snapshot })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .where(and(eq(save.seriesId, row.id), eq(milestone.name, finishedSeries.milestone)));
  const [held] = sheets;
  if (!held || held.snapshot.data.pokemon.length < TOURNAMENT_TEAM_SIZE) return null;
  const red = idOf(seedTournamentGame.winner);
  const sides = players.map((p) => ({ ...p, ban: seedTournamentGame.bans[p.name as keyof typeof seedTournamentGame.bans] }));
  if (!red || sides.some((side) => side.ban === undefined)) throw new Error(`${finishedSeries.name}'s final is not ${finishedSeries.players.join(" v ")}`);
  for (const side of sides) {
    const banned = await banIn(match.id, 1, side.id, side.ban, side.id);
    if (!banned.done) throw new Error(`The seed's ban was refused: ${banned.refused}`);
  }
  for (const side of sides) {
    const against = sides.find((other) => other.id !== side.id)!.ban;
    const six = Array.from({ length: TOURNAMENT_TEAM_SIZE }, (_, at) => at).filter((at) => at !== against).slice(0, TOURNAMENT_BROUGHT);
    const picked = await pickSix(match.id, 1, side.id, six, side.id);
    if (!picked.done) throw new Error(`The seed's pick was refused: ${picked.refused}`);
  }
  const recorded = await recordGame(match.id, { winner: red, faintedA: seedTournamentGame.faintedA, faintedB: seedTournamentGame.faintedB, replay: null }, null);
  if (!recorded.done) throw new Error(`The seed's tournament game was refused: ${recorded.refused}`);
  return `game 1 banned, picked and won by ${seedTournamentGame.winner}, game 2's bans open`;
}

async function seedTheFix(): Promise<string | null> {
  const [row] = await db.select({ id: series.id }).from(series).where(eq(series.number, finishedSeries.number));
  const [fixer] = rowsOf([admin.name]);
  const [player] = rowsOf([seedFix.player]);
  if (!row || !fixer || !player) throw new Error(`${finishedSeries.name}, ${admin.name} or ${seedFix.player} is missing`);
  const [held] = await db
    .select({ id: team.id, name: team.name, fixedAt: team.fixedAt })
    .from(team)
    .innerJoin(tournament, eq(tournament.id, team.tournamentId))
    .where(and(eq(tournament.seriesId, row.id), eq(team.ownerId, player.id), isNotNull(team.lockedAt)));
  if (!held || held.fixedAt) return null;
  await db.update(team).set({ fixedBy: fixer.id, fixedAt: new Date() }).where(eq(team.id, held.id));
  return `${seedFix.player}'s "${held.name}" marked fixed by ${admin.name}`;
}

function rotate<T>(items: readonly T[], by: number): T[] {
  if (items.length === 0) return [];
  const at = by % items.length;
  return [...items.slice(at), ...items.slice(0, at)];
}

function wrappedSnapshot(base: Snapshot, player: number, stop: number, stops: number): Snapshot {
  const share = (stop + 1) / stops;
  const data = structuredClone(base);
  const grow = (value: number | null, rate: number) => (value === null ? null : Math.round(value * share * rate));
  data.playTime = base.playTime === null ? null : Math.round(base.playTime * share * (0.7 + 0.17 * player));
  data.records = {
    trainerBattlesWon: grow(base.records.trainerBattlesWon, 0.8 + 0.09 * ((player * 3) % 5)),
    trainerBattlesLost: grow(base.records.trainerBattlesLost, 1 + player),
    wildBattlesWon: grow(base.records.wildBattlesWon ?? 300, 1.4 - 0.13 * player),
    wildBattlesLost: base.records.wildBattlesLost,
    blackouts: base.records.blackouts === null ? null : (player * 2 + stop) % 5,
  };
  data.pokedex = { seen: grow(base.pokedex.seen, 0.9 + 0.04 * player), owned: grow(base.pokedex.owned, 0.75 + 0.07 * ((player * 2) % 5)) };
  const badges = Math.max(0, Math.round(base.trainer.badges.length * share) - (player % 2 && stop < stops - 1 ? 1 : 0));
  data.trainer = { ...base.trainer, money: grow(base.trainer.money, 0.4 + 0.35 * player), badges: base.trainer.badges.map((_, index) => index < badges) };
  const fallen = Math.round(base.fainted.length * share * (0.35 + 0.2 * ((player * 2) % 5)));
  data.fainted = rotate(base.fainted, player * 3).slice(0, fallen);
  data.pokemon = rotate(base.pokemon, player * 7).map((mon, index) => {
    if (!mon.details) return mon;
    const details = structuredClone(mon.details);
    details.happiness = index % (3 + player) === 0 ? 255 : (index * 37 + player * 11) % 250;
    details.ball = wrappedSeed.balls[(index + player * index) % wrappedSeed.balls.length]!;
    details.mintedFrom = index % (4 + player * 2) === 0 ? "hardy" : null;
    details.obtained = { ...details.obtained, at: (details.obtained.at ?? 1_790_000_000) + player * 977 + index * 31, level: Math.max(2, (mon.level ?? 50) - 10 - ((index * 13 + player * 7) % 45)) };
    return { ...mon, details };
  });
  data.bag = base.bag.map((pocket) => ({ ...pocket, items: pocket.items.map((item, index) => ({ ...item, quantity: Math.max(1, (item.quantity * (player + 1) + index) % 23) })) }));
  return data;
}

async function seedTheWrapped(): Promise<string | null> {
  const [finished] = await db.select().from(series).where(eq(series.number, finishedSeries.number));
  if (!finished) return null;
  const [held] = await db.select({ id: quizSession.id }).from(quizSession).where(eq(quizSession.seriesId, finished.id));
  if (held) return null;
  const [first] = await db.select({ id: series.id }).from(series).where(eq(series.number, seedSeries.number));
  const [source] = first
    ? await db
        .select({ snapshot })
        .from(snapshot)
        .innerJoin(save, eq(save.id, snapshot.saveId))
        .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
        .where(and(eq(save.seriesId, first.id), eq(save.userId, idOf(seedSnapshot.player) ?? "")))
        .orderBy(desc(milestone.position))
        .limit(1)
    : [];
  if (!source) return null;
  for (const name of wrappedSeed.players) known.set(name.toLowerCase(), await testPlayer(name, true));
  const names = [...finishedSeries.players, ...wrappedSeed.players];
  const ordered = names.map((name) => ({ id: idOf(name)! }));
  const stops = await db.select().from(milestone).where(and(eq(milestone.seriesId, finished.id), inArray(milestone.name, wrappedSeed.milestones))).orderBy(asc(milestone.position));
  await db.insert(seriesPlayer).values(ordered.map((p) => ({ seriesId: finished.id, userId: p.id }))).onConflictDoNothing();
  const { id: _id, saveId: _save, milestoneId: _milestone, takenAt: _takenAt, faintedSet: _set, faintedSetBy: _by, faintedSetAt: _at, ...kept } = source.snapshot;
  for (const [index, player] of ordered.entries()) {
    await db.insert(save).values({ id: crypto.randomUUID(), seriesId: finished.id, userId: player.id }).onConflictDoNothing();
    const [own] = await db.select({ id: save.id }).from(save).where(and(eq(save.seriesId, finished.id), eq(save.userId, player.id)));
    const taken = new Set((await db.select({ milestoneId: snapshot.milestoneId }).from(snapshot).where(eq(snapshot.saveId, own!.id))).map((s) => s.milestoneId));
    for (const [stop, at] of stops.entries()) {
      if (taken.has(at.id)) continue;
      const data = wrappedSnapshot(source.snapshot.data, index, stop, stops.length);
      await db.insert(snapshot).values({ ...kept, id: crypto.randomUUID(), saveId: own!.id, milestoneId: at.id, data, pokemon: data.pokemon.length, fainted: data.fainted.length });
    }
  }
  const sessionId = crypto.randomUUID();
  const species = await import("../shared/species.js");
  const script = scriptOf(await factsOf({ ...finished }), sessionId, { ball: ballLabel(species), item: (label) => label });
  const [host] = rowsOf([admin.name]);
  await db.insert(quizSession).values({ id: sessionId, seriesId: finished.id, hostId: host?.id ?? null, phase: "final", step: script.length - 1, script, finishedAt: new Date() });
  await db.insert(quizPlayer).values(ordered.map((p) => ({ sessionId, userId: p.id })));
  const answers = script.flatMap((step, at) =>
    step.kind === "question"
      ? ordered.map((p, index) => {
          const choice = (at + index) % 3 === 0 ? step.answer : (step.answer + 1 + index) % step.question.options.length;
          return { sessionId, userId: p.id, step: at, choice, points: scoreOf(choice === step.answer, 2000 + index * 2500) };
        })
      : [],
  );
  if (answers.length) await db.insert(quizAnswer).values(answers);
  return `${wrappedSeed.players.join(", ")} added to ${finishedSeries.name} with ${names.join(", ")}'s snapshots at ${wrappedSeed.milestones.join(", ")} varied from ${seedSnapshot.player}'s, and a finished live quiz of ${script.filter((s) => s.kind === "question").length} questions with its saved rank, which opens ${finishedSeries.name}'s Wrapped`;
}

async function seedTheBuildSeries(): Promise<string | null> {
  const [existing] = await db.select({ id: series.id }).from(series).where(eq(series.number, buildSeries.number));
  if (existing) return null;
  const [zGame] = await db.select({ id: game.id }).from(game).where(eq(game.name, seedZGame.name));
  const [first] = await db.select().from(series).where(eq(series.number, seedSeries.number));
  const players = rowsOf(buildSeries.players);
  const [keyed] = rowsOf([buildSeries.keyed]);
  const [megas] = rowsOf([buildSeries.megas]);
  const [extra] = rowsOf([buildSeries.extra.player]);
  if (!zGame || !first || !keyed || !megas || !extra) throw new Error(`${seedZGame.name}, ${seedSeries.name}, ${buildSeries.keyed} or ${buildSeries.extra.player} is missing`);
  const id = crypto.randomUUID();
  const now = new Date();
  write((tx) => {
    tx.insert(series).values({
      id,
      number: buildSeries.number,
      name: buildSeries.name,
      gameId: zGame.id,
      scene: "route",
      showdown: seedDoubles,
      ingestion: "automatic",
      rules: first.rules,
      rulesEs: first.rulesEs,
      state: "finished",
      startedAt: now,
      finishedAt: now,
    }).run();
    tx.insert(seriesPlayer).values(players.map((p) => ({ seriesId: id, userId: p.id }))).run();
    tx.insert(milestone).values(buildSeries.milestones.map(([name, mark], position) => ({ id: crypto.randomUUID(), seriesId: id, position, name, mark }))).run();
    tx.insert(seriesSettings).values([1, 2].map((version) => ({ seriesId: id, version, settings: DEFAULT_SETTINGS, changedBy: null }))).run();
    tx.insert(playerKey).values({ id: buildSeries.keyId, seriesId: id, userId: keyed.id, secret: `seed-key-${keyed.name.toLowerCase()}` }).run();
    tx.insert(playerState).values({ seriesId: id, userId: keyed.id, state: seedState, stateAt: now, lastEvent: null, syncedAt: now, packageVersion: 1, settingsVersion: 1, answeredVersion: 2, oldSettingsAt: now }).run();
    tx.insert(playerState).values({ seriesId: id, userId: megas.id, state: seedMegaState, stateAt: now, lastEvent: null, syncedAt: now, packageVersion: 1, settingsVersion: 2, answeredVersion: 2 }).run();
  });
  await putObject(`${extrasPrefix(id, extra.id)}${buildSeries.extra.path}`, Buffer.from(buildSeries.extra.text), "text/plain");
  return `${buildSeries.name} finished on ${seedZGame.name}, its league on Showdown's Gen 7 doubles, sent by the game, with ${buildSeries.players.join(" and ")}, milestones ${buildSeries.milestones.map(([name]) => name).join(", ")}, its settings at version 2, ${buildSeries.keyed}'s key (id ${buildSeries.keyId}) and synced state, flagged as running version 1 after an answer named 2, ${buildSeries.megas}'s synced state with one of Charizard's two Mega Stones, both of Garchomp's and none of Absol's, and a Lycanroc's other forms, and ${buildSeries.extra.player}'s extra file ${buildSeries.extra.path}`;
}

async function seedTheHiddenSeries(): Promise<string | null> {
  const [existing] = await db.select({ id: series.id }).from(series).where(eq(series.number, hiddenSeries.number));
  if (existing) return null;
  const [zGame] = await db.select({ id: game.id }).from(game).where(eq(game.name, seedZGame.name));
  const [first] = await db.select().from(series).where(eq(series.number, seedSeries.number));
  const players = rowsOf(hiddenSeries.players);
  if (!zGame || !first || players.length !== hiddenSeries.players.length) throw new Error(`${seedZGame.name}, ${seedSeries.name} or ${hiddenSeries.players.join(", ")} is missing`);
  const id = crypto.randomUUID();
  const now = new Date();
  write((tx) => {
    tx.insert(series).values({
      id,
      number: hiddenSeries.number,
      name: hiddenSeries.name,
      gameId: zGame.id,
      scene: "night",
      ingestion: "automatic",
      rules: first.rules,
      rulesEs: first.rulesEs,
      state: "running",
      hidden: true,
      startedAt: now,
    }).run();
    tx.insert(seriesPlayer).values(players.map((p) => ({ seriesId: id, userId: p.id }))).run();
    tx.insert(milestone).values(hiddenSeries.milestones.map(([name, mark], position) => ({ id: crypto.randomUUID(), seriesId: id, position, name, mark }))).run();
    tx.insert(seriesSettings).values({ seriesId: id, version: 1, settings: DEFAULT_SETTINGS, changedBy: null }).run();
    for (const player of players) {
      tx.insert(playerKey).values({ id: hiddenSeries.keyId, seriesId: id, userId: player.id, secret: hiddenSeries.secret }).run();
      tx.insert(playerState).values({ seriesId: id, userId: player.id, state: seedState, stateAt: now, lastEvent: null, syncedAt: now, packageVersion: 1, settingsVersion: 1, answeredVersion: 1 }).run();
      tx.insert(seriesEvent).values({ id: crypto.randomUUID(), seriesId: id, userId: player.id, kind: hiddenSeries.event.kind, at: new Date(now.getTime() - 5 * 60_000), data: hiddenSeries.event.data }).run();
      tx.insert(seriesEvent)
        .values(hiddenSeries.gyms.map((badge) => ({ id: crypto.randomUUID(), seriesId: id, userId: player.id, kind: "gym" as const, at: new Date(now.getTime() - (5 - badge) * 86_400_000), data: { badge, rewards: [], team: ["Pikachu"] } })))
        .run();
    }
  });
  return `${hiddenSeries.name} (series ${hiddenSeries.number}) running hidden beside ${seedSeries.name} on ${seedZGame.name}, sent by the game, with ${hiddenSeries.players.join(" and ")} alone, its settings at version 1, Red's key (id ${hiddenSeries.keyId}, secret ${hiddenSeries.secret}), synced state, one capture and Pokémon Z's gyms 1 to 4 over the last four days`;
}

const GYM_5_FIGHT = {
  turns: 14,
  team: [
    { species: "Gardevoir", nickname: "Mística", turns: 6, kos: 3, fainted: false },
    { species: "Zoroark", nickname: "Zorro", turns: 4, kos: 1, fainted: false },
    { species: "Staraptor", nickname: "Garra", turns: 0, kos: 0, fainted: false },
    { species: "Drifblim", nickname: "Globo", turns: 1, kos: 0, fainted: false },
    { species: "Hariyama", nickname: "Sumo", turns: 0, kos: 0, fainted: false },
    { species: "Unfezant", nickname: "Plumas", turns: 3, kos: 1, fainted: true },
  ],
};

const FIGHT_REPLAY = `|gametype|singles
|player|p1|Red||
|player|p2|Líder Brais||
|teamsize|p1|2
|teamsize|p2|2
|gen|7
|clearpoke
|poke|p1|charizard, L60, M|
|poke|p1|pidgeot, L100, M|
|poke|p2|chansey, L20, F|
|poke|p2|forretress, L30, M|
|start
|-message|¡Líder Brais te desafía!
|-message|¡Líder Brais envió a Chansey!
|switch|p2a: Chansey|chansey, L20, F|130/130|[from] teleport|[silent]
|-message|¡Adelante Llama!
|switch|p1a: Llama|charizard, L60, M|179/179|[from] teleport|[silent]
|-ability|p1a: Llama|blaze|[silent]
|turn|1
|-message|¡Llama megaevoluciona gracias al vínculo con Red!
|detailschange|p1a: Llama|charizardmegax, L60, M|[silent]
|-ability|p1a: Llama|toughclaws|[silent]
|-message|¡Llama ha Mega Evolucionado en Mega Charizard X!
|-message|¡Llama ha usado Día Soleado!
|move|p1a: Llama|sunnyday||[silent]
|-weather|SunnyDay|[silent]
|-message|¡El sol está brillando!
|-message|¡Chansey rival ha usado Tóxico!
|move|p2a: Chansey|toxic|p1a: Llama|[silent]
|-status|p1a: Llama|tox|[silent]
|-message|¡Llama ha sido gravemente envenenado!
|-damage|p1a: Llama|168/179 tox|[silent]
|-message|¡Llama sufre daño por el veneno!
|turn|2
|-message|¡Llama ha usado Sustituto!
|-damage|p1a: Llama|124/179 tox|[silent]
|move|p1a: Llama|substitute||[silent]
|-start|p1a: Llama|Substitute|[silent]
|-message|¡Llama creó un sustituto!
|-message|¡Chansey rival ha usado Tóxico!
|-message|Llama ya está envenenado.
|-damage|p1a: Llama|102/179 tox|[silent]
|-message|¡Llama sufre daño por el veneno!
|turn|3
|-message|¡Líder Brais saca a Chansey!
|-message|¡Líder Brais envió a Forretress!
|switch|p2a: Forretress|forretress, L30, M|86/86|[from] teleport|[silent]
|-message|¡Llama ha usado Danza Espada!
|move|p1a: Llama|swordsdance||[silent]
|-boost|p1a: Llama|atk|2|[silent]
|-message|¡Ataque de Llama subió mucho!
|-damage|p1a: Llama|69/179 tox|[silent]
|-message|¡Llama sufre daño por el veneno!
|turn|4
|-message|¡Llama ha usado Lanzallamas!
|move|p1a: Llama|flamethrower|p2a: Forretress|[silent]
|-damage|p2a: Forretress|0 fnt|[silent]
|-message|¡Es super efectivo!
|faint|p2a: Forretress|[silent]
|-message|¡El Forretress rival se ha debilitado!
|-damage|p1a: Llama|25/179 tox|[silent]
|-message|¡Llama sufre daño por el veneno!
|-message|¡Líder Brais envió a Chansey!
|switch|p2a: Chansey|chansey, L20, F|130/130|[from] teleport|[silent]
|turn|5
|-message|¡Llama, cambio! ¡Vuelve aquí!
|-message|¡Adelante! ¡Pidgeot!
|switch|p1a: Pidgeot|pidgeot, L100, M|304/304|[from] teleport|[silent]
|-ability|p1a: Pidgeot|keeneye|[silent]
|-message|¡Chansey rival ha usado Tóxico!
|move|p2a: Chansey|toxic|p1a: Pidgeot|[silent]
|-status|p1a: Pidgeot|tox|[silent]
|-message|¡Pidgeot ha sido gravemente envenenado!
|-message|Se ha ido el sol.
|-damage|p1a: Pidgeot|285/304 tox|[silent]
|-weather|none|[silent]
|-message|¡Pidgeot sufre daño por el veneno!
|turn|6
|-message|¡Pidgeot ha usado Meteoros!
|move|p1a: Pidgeot|swift|p2a: Chansey|[silent]
|-damage|p2a: Chansey|0 fnt|[silent]
|faint|p2a: Chansey|[silent]
|-message|¡El Chansey rival se ha debilitado!
|-message|¡Red ha derrotado a Líder Brais!
|win|Red`;

const GYM_4_LOSS = {
  turns: 9,
  team: [
    { species: "Hariyama", nickname: "Sumo", turns: 3, kos: 1, fainted: true },
    { species: "Crustle", nickname: "Crustle", turns: 2, kos: 1, fainted: true },
    { species: "Swalot", nickname: "Baba", turns: 1, kos: 0, fainted: true },
    { species: "Medicham", nickname: "Zen", turns: 2, kos: 0, fainted: true },
    { species: "Lampent", nickname: "Candil", turns: 1, kos: 0, fainted: true },
    { species: "Hypno", nickname: "Morfeo", turns: 0, kos: 0, fainted: true },
  ],
};

const seedEvents: { player: string; minutesAgo: number; event: SeriesEventOf | FeedEvent; battle?: string }[] = [
  { player: "Red", minutesAgo: 300, event: { kind: "capture", data: { species: "Zoroark", nickname: "Zorro", level: 30, map: "Ruta 19", pc: 27 } } },
  { player: "Blue", minutesAgo: 295, event: { kind: "capture", data: { species: "Pelipper", nickname: "Pico", level: 24, map: "Ruta 12", pc: 18 } } },
  { player: "Red", minutesAgo: 290, event: { kind: "capture", data: { species: "Staraptor", nickname: "Garra", level: 28, map: "Ruta 17", pc: 28 } } },
  { player: "Red", minutesAgo: 280, event: { kind: "capture", data: { species: "Drifblim", nickname: "Globo", level: 27, map: "Ruta 16", pc: 29 } } },
  { player: "Red", minutesAgo: 270, event: { kind: "capture", data: { species: "Unfezant", nickname: "Plumas", level: 26, map: "Ruta 14", pc: 30 } } },
  { player: "Blue", minutesAgo: 260, event: { kind: "capture", data: { species: "Dewgong", nickname: "Foca", level: 25, map: "Ruta 13", pc: 19 } } },
  { player: "Red", minutesAgo: 255, event: { kind: "capture", data: { species: "Lampent", nickname: "Candil", level: 25, map: "Ruta 13", pc: 31 } } },
  { player: "Red", minutesAgo: 240, event: { kind: "death", data: { species: "Magmortar", nickname: "Brasas", level: 31, foe: "Wild Steelix", map: "Ruta 18" } } },
  { player: "Red", minutesAgo: 230, event: { kind: "capture", data: { species: "Gardevoir", nickname: "Mística", level: 24, map: "Ruta 15", pc: 32 } } },
  { player: "Red", minutesAgo: 150, event: { kind: "capture", data: { species: "Hariyama", nickname: "Sumo", level: 29, map: "Ruta 20", pc: null } } },
  { player: "Red", minutesAgo: 145, event: { kind: "trainer", data: { type: "CRISANTO2", name: "Crisanto", party: 1, map: "Pueblo Collage" } } },
  { player: "Red", minutesAgo: 140, event: { kind: "gym", data: { badge: 5, rewards: ["TINYMUSHROOM", "ADAMANTMINT"], team: ["Gardevoir", "Zoroark", "Staraptor", "Drifblim", "Hariyama", "Lampent"], fight: GYM_5_FIGHT } } },
  { player: "Blue", minutesAgo: 90, event: { kind: "shiny", data: { species: "Luxio", map: "Bosque Errante" } } },
  { player: "Blue", minutesAgo: 50, event: { kind: "death", data: { species: "Poliwhirl", nickname: "Charco", level: 22, foe: "A trainer", map: "Ruta 9" } } },
  { player: "Blue", minutesAgo: 40, event: { kind: "wipe", data: { map: "Ciudad Luminalia", party: ["Pelipper", "Dewgong", "Luxio"] } } },
  { player: "Blue", minutesAgo: 30, event: { kind: "revive", data: { action: "seed-revive-blue", species: "Dewgong", nickname: "Foca", level: 25 } } },
  { player: "Red", minutesAgo: 25, event: { kind: "arma", data: { team: ["Gardevoir", "Zoroark", "Staraptor", "Drifblim", "Hariyama", "Lampent"] } } },
  { player: "Red", minutesAgo: 20, event: { kind: "league", data: { fight: 1, block: 1, won: true, map: "El Arma Definitiva" } } },
  { player: "Red", minutesAgo: 16, event: { kind: "league", data: { fight: 2, block: 1, won: false, map: "El Arma Definitiva" } } },
  { player: "Red", minutesAgo: 15, event: { kind: "blackout", data: { where: "El Arma Definitiva", party: ["Gardevoir", "Zoroark", "Staraptor", "Drifblim", "Hariyama", "Lampent"], league: true } } },
  { player: "Red", minutesAgo: 10, event: { kind: "credits", data: { team: ["Gardevoir", "Zoroark", "Staraptor", "Drifblim", "Hariyama", "Lampent"] } } },
  { player: "Red", minutesAgo: 5, event: { kind: "tournamentPc", data: { living: 32 } } },
  {
    player: "Blue",
    minutesAgo: 45,
    event: {
      kind: "unfinished",
      data: {
        map: "Ruta 9",
        battle: "trainer",
        foes: ["Motorista Teo"],
        party: [
          { species: "Dewgong", nickname: "Foca", level: 25, hp: 12, most: 88 },
          { species: "Pelipper", nickname: "Pico", level: 24, hp: 0, most: 71 },
        ],
      },
    },
  },
  {
    player: "Blue",
    minutesAgo: 35,
    event: {
      kind: "unfinished",
      data: {
        map: "Ciudad Luminalia",
        battle: "wild",
        foes: ["Rattata"],
        ended: "lost",
        party: [{ species: "Dewgong", nickname: "Foca", level: 25, hp: 4, most: 88 }],
      },
    },
  },
  { player: "Blue", minutesAgo: 25, event: { kind: "giftItem", data: { action: "seed-gift-item-blue", item: "RARECANDY", name: "Caramelo Raro", count: 3 } } },
  { player: "Blue", minutesAgo: 20, event: { kind: "giftPokemon", data: { action: "seed-gift-pokemon-blue", species: "Raichu-Alola", nickname: "Surfera", level: 28, shiny: true, pc: false } } },
  { player: "Blue", minutesAgo: 15, event: { kind: "giftEgg", data: { action: "seed-gift-egg-blue" } } },
  { player: "Red", minutesAgo: 1423, event: { kind: "received", data: { species: "Lapras", nickname: "Barca", level: 30, map: "Ciudad Yantra", personalId: 3013 } } },
  { player: "Blue", minutesAgo: 1424, event: { kind: "received", data: { species: "Kangaskhan", nickname: "Pedrusco", level: 20, fossil: true, map: "Ciudad Relieve", personalId: 3014 } } },
  { player: "Red", minutesAgo: 1425, event: { kind: "trade", data: { species: "Dragonair", nickname: "Lazo", level: 34, gave: { species: "Raticate", nickname: "Colmillo", level: 34 }, trader: "Le Prodige", map: "Ruta 13", personalId: 3009 } } },
  { player: "Blue", minutesAgo: 1426, event: { kind: "shiny", data: { species: "Ampharos", map: "Ruta 16", personalId: 3012 } } },
  { player: "Blue", minutesAgo: 1427, event: { kind: "trade", data: { species: "Ampharos", nickname: "Faro", level: 41, shiny: true, gave: { species: "Patrat", nickname: "Vigía", level: 41 }, trader: "Le Prodige", map: "Ruta 16", personalId: 3012 } } },
  { player: "Blue", minutesAgo: 1428, event: { kind: "trade", data: { species: "Magikarp", nickname: "Estafa", level: 41, gave: { species: "Gyarados", nickname: "Leviatán", level: 41 }, trader: "Dandelio", map: "Pueblo Acrílico", personalId: 3010 } } },
  { player: "Red", minutesAgo: 1442, event: { kind: "trade", data: { species: "Swablu", nickname: "Nube", level: 20, gave: { species: "Mankey", nickname: "Puño", level: 23 }, map: "Ciudad Grisalla", personalId: 3011 } } },
  { player: "Blue", minutesAgo: 1433, event: { kind: "evolution", data: { species: "Charmeleon", from: "Charmander", nickname: "Ascua", level: 27, map: "Centro Pokémon", personalId: 3008 } } },
  { player: "Blue", minutesAgo: 1434, event: { kind: "evolution", data: { species: "Torracat", from: "Litten", nickname: "Tigre", level: 27, map: "Centro Pokémon", personalId: 3007 } } },
  { player: "Blue", minutesAgo: 1435, event: { kind: "evolution", data: { species: "Butterfree", from: "Metapod", nickname: "Seda", level: 27, map: "Centro Pokémon", personalId: 3006 } } },
  { player: "Blue", minutesAgo: 1436, event: { kind: "evolution", data: { species: "Metapod", from: "Caterpie", nickname: "Seda", level: 27, map: "Centro Pokémon", personalId: 3006 } } },
  { player: "Red", minutesAgo: 1440, event: { kind: "evolution", data: { species: "Lampent", from: "Litwick", nickname: "Candil", level: 41, map: "Ruta 13", personalId: 3001 } } },
  { player: "Red", minutesAgo: 1445, event: { kind: "hatch", data: { species: "Loudred", nickname: "Trueno", level: 1, map: "Ruta 13", personalId: 3004 } } },
  { player: "Blue", minutesAgo: 1447, event: { kind: "hatch", data: { species: "Pichu", nickname: "Chispa", level: 1, map: "Ruta 11", another: true, personalId: 3005 } } },
  { player: "Blue", minutesAgo: 1450, event: { kind: "choice", data: { place: "prison", options: ["Houndour", "Absol", "Sharpedo"], chosen: 1, nickname: "Sombra", level: 5, map: "Prisión del Olvido", personalId: 3002 } } },
  { player: "Blue", minutesAgo: 1450, event: { kind: "capture", data: { species: "Absol", nickname: "Sombra", level: 5, map: "Prisión del Olvido", pc: 20, personalId: 3002 } } },
  { player: "Red", minutesAgo: 1700, event: { kind: "choice", data: { place: "starter", options: ["Snivy", "Litten", "Froakie"], chosen: 1, nickname: "Litten", level: 5, map: "Pirineos de Kalos", personalId: 3003 } } },
  { player: "Red", minutesAgo: 1500, event: { kind: "mega", data: { stone: "GARDEVOIRITA", species: "Gardevoir", owned: true, map: "Ciudad Romantis" } } },
  { player: "Blue", minutesAgo: 1520, event: { kind: "mega", data: { stone: "GYARADOSITA", species: "Gyarados", owned: false, map: "Ruta 11" } } },
  { player: "Red", minutesAgo: 1530, battle: "won", event: { kind: "death", data: { species: "Chansey", nickname: "Nube", level: 25, foe: "Líder Brais", map: "Ruta 13" } } },
  { player: "Red", minutesAgo: 1528, battle: "won", event: { kind: "death", data: { species: "Pidgeot", nickname: "Brisa", level: 27, foe: "Líder Brais", map: "Ruta 13" } } },
  { player: "Red", minutesAgo: 1560, battle: "lost", event: { kind: "blackout", data: { where: "Gym 4", party: ["Hariyama", "Crustle", "Swalot", "Medicham", "Lampent", "Hypno"], gym: 4, fight: GYM_4_LOSS } } },
  { player: "Red", minutesAgo: 1564, battle: "lost", event: { kind: "death", data: { species: "Hariyama", nickname: "Sumo", level: 24, foe: "Líder Brais", map: "Gym 4" } } },
  { player: "Red", minutesAgo: 1562, battle: "lost", event: { kind: "death", data: { species: "Crustle", nickname: "Crustle", level: 23, foe: "Líder Brais", map: "Gym 4" } } },
  { player: "Blue", minutesAgo: 1600, event: { kind: "death", data: { species: "Sandslash", nickname: "Púas", level: 20, foe: "Wild Onix", map: "Cueva Roca" } } },
  { player: "Red", minutesAgo: 1640, event: { kind: "shiny", data: { species: "Nidoran♀", map: "Ruta 4" } } },
  { player: "Blue", minutesAgo: 1700, event: { kind: "gym", data: { badge: 4, rewards: ["Huevo", "ABOMASNOWITA"], team: ["Pelipper", "Dewgong", "Sandslash", "Luxio"] } } },
  ...olderFeedDays(),
];

function olderFeedDays(): typeof seedEvents {
  const caught = ["Bidoof", "Starly", "Shinx", "Budew", "Geodude", "Zubat", "Machop", "Psyduck", "Ponyta", "Abra", "Gastly", "Hoothoot", "Wingull", "Swablu", "Natu", "Magnemite", "Spheal", "Skorupi", "Bronzor", "Sableye", "Murkrow", "Gligar"];
  const maps = ["Ruta 2", "Ruta 3", "Ruta 4", "Ruta 5", "Ruta 6", "Bosque Verde", "Cueva Roca", "Ruta 7"];
  const days: typeof seedEvents = [];
  let n = 0;
  const capture = (player: string, minutesAgo: number, level: number) => {
    const species = caught[n % caught.length]!;
    const map = maps[n % maps.length]!;
    n++;
    days.push({ player, minutesAgo, event: { kind: "capture", data: { species, nickname: species.slice(0, 5), level, map, pc: player === "Red" ? 2 + n : null } } });
  };
  for (let day = 2; day <= 11; day++) {
    const base = day * 1440;
    const level = 24 - day;
    capture("Red", base + 600, level);
    capture("Red", base + 580, level);
    capture("Blue", base + 590, level);
    if (day % 2 === 1) days.push({ player: "Blue", minutesAgo: base + 500, event: { kind: "death", data: { species: caught[(day * 3) % caught.length]!, nickname: `Caído ${day}`, level, foe: "Wild Geodude", map: maps[day % maps.length]! } } });
    capture("Red", base + 400, level);
    capture("Blue", base + 380, level);
    if (day % 3 === 1) days.push({ player: "Red", minutesAgo: base + 200, event: { kind: "death", data: { species: caught[(day * 5) % caught.length]!, nickname: `Perdido ${day}`, level, foe: "A trainer", map: maps[(day + 3) % maps.length]! } } });
    capture("Blue", base + 150, level);
  }
  const gym = (player: string, day: number, badge: number, team: string[]) =>
    days.push({ player, minutesAgo: day * 1440 + 300, event: { kind: "gym", data: { badge, rewards: badge % 2 ? ["TINYMUSHROOM"] : ["RARECANDY", "MODESTMINT"], team } } });
  gym("Red", 11, 1, ["Bidoof", "Starly"]);
  gym("Red", 9, 2, ["Bidoof", "Starly", "Shinx"]);
  gym("Red", 6, 3, ["Bidoof", "Starly", "Shinx", "Machop"]);
  gym("Red", 3, 4, ["Bidoof", "Starly", "Shinx", "Machop", "Gastly"]);
  gym("Blue", 10, 1, ["Budew", "Geodude"]);
  gym("Blue", 7, 2, ["Budew", "Geodude", "Psyduck"]);
  gym("Blue", 4, 3, ["Budew", "Geodude", "Psyduck", "Wingull"]);
  days.push({ player: "Blue", minutesAgo: 6 * 1440 + 250, event: { kind: "shiny", data: { species: "Swablu", map: "Ruta 6" } } });
  days.push({ player: "Red", minutesAgo: 8 * 1440 + 250, event: { kind: "mega", data: { stone: "ABSOLITA", species: "Absol", owned: false, map: "Ruta 7" } } });
  return days;
}

const seedReactions: { player: string; minutesAgo: number; by: string; glyph: Reaction }[] = [
  { player: "Red", minutesAgo: 300, by: "Blue", glyph: "🔥" },
  { player: "Red", minutesAgo: 300, by: "admin", glyph: "👏" },
  { player: "Red", minutesAgo: 240, by: "Blue", glyph: "😭" },
  { player: "Blue", minutesAgo: 90, by: "Red", glyph: "✨" },
  { player: "Blue", minutesAgo: 90, by: "admin", glyph: "✨" },
  { player: "Red", minutesAgo: 1560, by: "Blue", glyph: "😂" },
];

async function seedTheFeed(): Promise<string | null> {
  const [row] = await db.select({ id: series.id }).from(series).where(eq(series.number, seedSeries.number));
  if (!row) return null;
  const [held] = await db.select({ id: seriesEvent.id }).from(seriesEvent).where(eq(seriesEvent.seriesId, row.id)).limit(1);
  if (held) return null;
  const now = Date.now();
  const ids = new Map<string, string>();
  const fought: { id: string; battle: string }[] = [];
  const events = seedEvents.flatMap(({ player, minutesAgo, event, battle }) => {
    const userId = idOf(player);
    if (!userId) return [];
    const id = crypto.randomUUID();
    ids.set(`${player} ${minutesAgo}`, id);
    if (battle || "fight" in event.data) fought.push({ id, battle: battle ?? id });
    return [{ id, seriesId: row.id, userId, kind: event.kind, at: new Date(now - minutesAgo * 60_000), data: event.data }];
  });
  const reactions = seedReactions.flatMap(({ player, minutesAgo, by, glyph }) => {
    const eventId = ids.get(`${player} ${minutesAgo}`);
    const userId = idOf(by);
    return eventId && userId ? [{ eventId, userId, glyph }] : [];
  });
  const reviveEvent = ids.get("Blue 30");
  const itemEvent = ids.get("Blue 25");
  const pokemonEvent = ids.get("Blue 20");
  const eggEvent = ids.get("Blue 15");
  const giver = idOf(admin.name);
  const blue = idOf("Blue");
  const log = fightReplay({ replay: FIGHT_REPLAY });
  const kept = new Map<string, typeof showdownBattle.$inferInsert>();
  const fights: (typeof showdownBattle.$inferInsert)[] = [];
  for (const { id, battle } of fought) {
    if (log === null) break;
    const held = kept.get(battle);
    const fight = held ? shareFight(id, held) : await keepFight(id, log);
    kept.set(battle, fight);
    fights.push(fight);
  }
  write((tx) => {
    tx.insert(seriesEvent).values(events).run();
    if (fights.length) tx.insert(showdownBattle).values(fights).run();
    if (reactions.length) tx.insert(feedReaction).values(reactions).run();
    if (reviveEvent && itemEvent && pokemonEvent && eggEvent && giver && blue) {
      const applied = (minutesAgo: number, eventId: string) => ({
        seriesId: row.id,
        userId: blue,
        queuedBy: giver,
        queuedAt: new Date(now - (minutesAgo + 5) * 60_000),
        outcome: "applied" as const,
        closedAt: new Date(now - minutesAgo * 60_000),
        eventId,
      });
      tx.insert(gameAction)
        .values([
          { ...applied(30, reviveEvent), id: "seed-revive-blue", kind: "revive", personalId: 4242, pokemon: { species: "Dewgong", nickname: "Foca", level: 25 } },
          {
            ...applied(25, itemEvent),
            id: "seed-gift-item-blue",
            kind: "giftItem",
            gift: { kind: "giftItem", item: { item: "RARECANDY", name: "Caramelo Raro", nameEn: "Rare Candy", pocket: 2 }, count: 3 },
          },
          {
            ...applied(20, pokemonEvent),
            id: "seed-gift-pokemon-blue",
            kind: "giftPokemon",
            gift: {
              kind: "giftPokemon",
              species: { id: "RAICHU", name: "Raichu" },
              form: { form: 1, name: "Alola", showdown: null },
              level: 28,
              nature: "TIMID",
              ability: null,
              moves: [{ id: "THUNDERBOLT", name: "Rayo", nameEn: "Thunderbolt" }],
              shiny: true,
            },
          },
          { ...applied(15, eggEvent), id: "seed-gift-egg-blue", kind: "giftEgg", gift: { kind: "giftEgg" }, reason: "The gym's egg repeated a family" },
        ])
        .run();
    }
  });
  return `${events.length} events of every kind over the last eleven days, gyms 1 to 4 among them, a trainer beaten, El Arma Definitiva entered, a Pokémon League fight won and one lost, the credits, a PC submitted for the tournament, a battle of Blue's that never ended and one the game never saved among them, for ${seedSeries.players.join(" and ")} in ${seedSeries.name}, with ${reactions.length} reactions and Blue's revive, item, Pokémon and egg applied, queued by ${admin.name}`;
}

async function seedTheExamSeries(): Promise<string | null> {
  const [existing] = await db.select({ id: series.id }).from(series).where(eq(series.number, examSeries.number));
  if (existing) return null;
  const [zGame] = await db.select({ id: game.id }).from(game).where(eq(game.name, seedZGame.name));
  const players = rowsOf(examSeries.players);
  if (!zGame || players.length !== examSeries.players.length) throw new Error(`${seedZGame.name} or ${examSeries.players.join(", ")} is missing`);
  const id = crypto.randomUUID();
  write((tx) => {
    tx.insert(series).values({
      id,
      number: examSeries.number,
      name: examSeries.name,
      gameId: zGame.id,
      scene: "route",
      showdown: seedDoubles,
      ingestion: "automatic",
      rules: examSeries.rules,
      rulesEs: examSeries.rulesEs,
      state: "running",
      hidden: true,
      examGate: true,
      startedAt: new Date(),
    }).run();
    tx.insert(seriesPlayer).values(players.map((p) => ({ seriesId: id, userId: p.id }))).run();
    tx.insert(milestone).values(examSeries.milestones.map(([name, mark], position) => ({ id: crypto.randomUUID(), seriesId: id, position, name, mark }))).run();
    tx.insert(seriesSettings).values({ seriesId: id, version: 1, settings: DEFAULT_SETTINGS, changedBy: null }).run();
    tx.insert(examQuestion)
      .values(examSeries.questions.map(({ answers, ...question }) => ({ id: crypto.randomUUID(), seriesId: id, ...question, answers: answers.map((answer) => ({ id: crypto.randomUUID(), ...answer })) })))
      .run();
  });
  return `${examSeries.name} (series ${examSeries.number}) running hidden with the rules exam on, ${examSeries.questions.length} questions and ${examSeries.players.join(" and ")}, who has not passed it`;
}

async function main() {
  requireLocal("seed");

  known.set(admin.name, await testAdmin(admin.name, admin.password));
  for (const { name, allowed } of testPlayers) known.set(name.toLowerCase(), await testPlayer(name, allowed));
  await seedTheGame();
  const seededZGame = await seedTheZGame();
  await seedTheSeries();
  const seededSnapshot = await seedTheSnapshot();
  const seededTeam = await seedTheTeam();
  const seededSet = await seedTheSet();
  const seededTags = await seedTheTags();
  const seededLeague = await seedTheLeague();
  const seededReplay = await seedTheReplay();
  const seededFreeReplay = await seedTheFreeReplay();
  const seededTry = await seedTheTry();
  const seededFinished = await seedTheFinishedSeries();
  const seededBuilds = await seedTheBuildSeries();
  const seededTournament = await seedTheTournament();
  const seededTournamentGame = await seedTheTournamentGame();
  const seededFix = await seedTheFix();
  const seededWrapped = await seedTheWrapped();
  const seededFeed = await seedTheFeed();
  const seededHidden = await seedTheHiddenSeries();
  const seededExam = await seedTheExamSeries();
  console.log(
    `Seeded admin ${admin.name} (password ${admin.password}), test players ${testPlayers.map(({ name, allowed }) => (allowed ? name : `${name} (waiting)`)).join(", ")}, the game ${seedGame.name} with a stand-in zip${seededZGame ? `, ${seededZGame}` : ""}, and ${seedSeries.name} running on it with ${seedSeries.players.join(" and ")}${seededLeague ? ` and ${seededLeague}` : ""}${seededReplay ? `, ${seededReplay}` : ""}${seededFreeReplay ? `, ${seededFreeReplay}` : ""}${seededSnapshot ? `, with ${seededSnapshot}` : ""}${seededTeam ? `, and ${seededTeam}` : ""}${seededSet ? `, and ${seededSet}` : ""}${seededTags ? `, and ${seededTags}` : ""}${seededTry ? `, and ${seededTry}` : ""}${seededFinished ? `; and ${seededFinished}` : ""}${seededTournament ? (seededFinished ? `, with ${seededTournament}` : `; and ${finishedSeries.name} with ${seededTournament}`) : ""}${seededTournamentGame ? `, ${seededTournamentGame}` : ""}${seededFix ? `, and ${seededFix}` : ""}${seededWrapped ? `; and ${seededWrapped}` : ""}${seededFeed ? `; and ${seededFeed}` : ""}${seededBuilds ? `; and ${seededBuilds}` : ""}${seededHidden ? `; and ${seededHidden}` : ""}${seededExam ? `; and ${seededExam}` : ""}`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => client.close());
