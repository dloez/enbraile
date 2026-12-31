import { Check as CheckIcon, ChevronDown, Disc3, Egg, Gem, Leaf, Pencil, Plus, Undo2, X } from "lucide-react";
import { type Dispatch, type SetStateAction, useEffect, useState } from "react";
import { GameItemIcon } from "@/components/pc/bag";
import { buttonVariants } from "@/components/ui/button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SelectField } from "@/components/select-field";
import { Switch } from "@/components/ui/switch";
import { GameIconsProvider } from "@/lib/item-icons";
import { OddsField, RISES, type RiseKind, reachOf, riseFor, ShinyEstimate, ShinyLadder } from "@/series/shiny-odds";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { locale, messages } from "../../shared/i18n";
import { type GameItem, gameItemLabel, gameItemSearch } from "../../shared/items";
import {
  type AdminSettings,
  type BstWindow,
  capsInForce,
  DEFAULT_SETTINGS,
  fightTotals,
  type GameLevels,
  GYMS,
  type GymReward,
  type LevelCapRule,
  partKey,
  REWARD_COUNT_MAX,
  REWARD_DRAWS,
  REWARD_PARTS_MAX,
  type RewardDraw,
  type RewardPart,
  rewardInRange,
  rewardText,
  seriesItems,
  SETTING_KEYS,
  SETTING_META,
  type SettingKey,
  type SettingMeta,
  type SeriesSettings,
  settingsProblem,
  type SettingsProblem,
  settingText,
  SITE_SETTINGS,
  windowsUnderCap,
} from "../../shared/series-settings";

const t = messages({
  en: {
    settings: "Settings",
    noChanges: "No changes",
    changes: (n: number) => (n === 1 ? "1 change not saved" : `${n} changes not saved`),
    changesGames: "changes running games",
    added: (list: string) => `added ${list}`,
    removed: (list: string) => `removed ${list}`,
    was: (value: string) => `was ${value}`,
    undo: "Undo",
    changed: "changed",
    on: "on",
    off: "off",
    history: "Changes",
    first: "First version",
    by: (name: string | null) => (name ? `by ${name}` : "by the seed"),
    tabs: { pokemon: "Pokémon", trainers: "Trainers", levels: "Levels", shinies: "Shinies", items: "Items", points: "Points" },
    sections: {
      windows: "Random Pokémon",
      strong: "Strong Pokémon",
      ended: "After the credits",
      tournament: "The tournament",
      trainers: "When it starts",
      trainerMoves: "Their moves",
      trainerChoices: "How they choose",
      caps: "Level caps",
      grass: "In the grass",
      eggs: "From eggs",
      perPlayer: "Per player",
      mega: "Mega Evolution",
      rewards: "Gym rewards",
      fightRewards: "El Arma Definitiva's rewards",
      shops: "Marts and crafting",
      earned: "Earned",
      lost: "Lost",
    },
    w: {
      byBadges: "Base stat total a random Pokémon may have, by badges",
      neverAbove: "No Pokémon above this base stat total",
      strongFrom: "A Pokémon is strong from this base stat total",
      strongPerTeam: "Strong Pokémon per team, at most",
      noCaptures: "The game refuses every Poké Ball, so no new Pokémon reaches the tournament. Off, players may go on catching.",
      tournamentTeam: "Pokémon in each tournament team, one team for the whole tournament. A team already made keeps its size.",
      tournamentBrought: "Pokémon each player brings to a tournament game, picked at Showdown's team preview",
      trainersFrom: "Badges a player needs for the changes below. With fewer, trainers are Pokémon Z's own",
      trainerRandomMoves: "Trainers' moves are random, drawn when the team is first met. Off, they are the ones Pokémon Z writes",
      trainerOwnTypeOdds: "Chance in 100 that a move is drawn from the Pokémon's own types",
      trainerLowPower: "Highest power of a move at low levels",
      trainerLowPowerUntil: "Last level that counts as low",
      trainerNoWeakFrom: "Weak moves, such as Tackle, stop appearing from this level",
      trainerOwnType: "Attacks of its own type each Pokémon has for sure: ordinary trainers",
      bossOwnType: "Rivals, leaders and mini-bosses",
      finaleOwnType: "El Arma Definitiva",
      trainerSmart: "Trainers choose moves and switches better. Off, they choose as in Pokémon Z",
      trainerCut: "A move is never used if it scores under this percentage of the best one. Higher is harder: ordinary trainers",
      capRule: "Level cap of each gym",
      learnableMoves: "Level-up moves the site shows and teams may use",
      capsByGym: "Highest level before each gym",
      badges: "Badges",
      lowest: "Lowest",
      highest: "Highest",
      addWindow: "Add a window",
      removeWindow: "Remove window",
      startsAt: "Odds start at",
      risesEachGym: "Odds get better for each gym without a shiny",
      risesEachEgg: "Odds get better for each egg hatched without a shiny",
      reachedAfter: "Reached after",
      gymsUnit: "gyms",
      eggsUnit: "eggs",
      neverBetter: "Up to",
      ladderGyms: "Odds by gyms since the last shiny",
      ladderEggs: "Odds by eggs hatched since the last shiny",
      estimate: "Wild shinies over a run",
      shinyCap: "Shinies a player may have, at most",
      chain: "A shiny hatch gives another egg",
      megaAllowed: "Mega Evolution is allowed",
      perBattle: "Mega Evolutions per battle, at most",
      leagueStone: "One Mega Stone is sold in the end game",
      rollStones: "Mega Stones on the map are random",
      pickOne: "After each gym the player picks one of",
      eggSteps: "Steps for an egg the game gives to hatch (0 keeps the species' own)",
      noRewards: "No rewards: gyms give nothing.",
      noParts: "Nothing yet",
      fightRewards: "What each fight won gives",
      fightRewardsNote: "Each fight pays right after it is won for the first time, whether or not the rest are won, with no menu to choose from. A fight with no parts gives nothing.",
      fightNothing: "Nothing",
      fromGym: "from gym",
      untilGym: "until",
      addReward: "Add a reward",
      editReward: (label: string) => `Change ${label}`,
      removeReward: (label: string) => `Remove ${label}`,
      addPart: "Add a part",
      removePart: (label: string) => `Remove ${label}`,
      count: (label: string) => `How many ${label}`,
      searchParts: "Search draws and items",
      noMatch: "Nothing matches",
      noItems: "This series' game has no items read yet: only the draws.",
      badRange: "Gyms run from the first number to the second, 1 to 12.",
      needsPart: "A reward needs at least one part.",
      martBans: "Marts don't sell",
      oneCompetitive: "Each competitive item sells only once",
      craftingBans: "Crafting doesn't give",
      stretch: "Stretch cleared",
      story: "Story trainer beaten",
      miniBoss: "Mini-boss beaten",
      miniBosses: "Trainers that count as mini-bosses",
      fights: "Each fight won at El Arma Definitiva (Only best try)",
      fightsTotal: (n: string) => `${n} in all`,
      match: "League match won",
      game: "League game won",
      tournament: "Tournament champion",
      final: "Tournament finalist",
      semi: "Tournament semifinalist",
      death: "Each death in a stretch",
      upTo: "up to",
      aStretch: "per stretch,",
      leagueDeath: "Each death from entering El Arma Definitiva until the run ends",
      wipe: "Total wipe",
      after: "On reaching a number of deaths",
      deaths: "deaths:",
      eachAfter: "Each death after that",
      trainer: "Trainer type, as CRISANTO2",
      add: "Add",
      removeTrainer: (name: string) => `Remove ${name}`,
      cap: (n: number) => `Gym ${n}`,
      trainers: (n: number) => (n === 1 ? "1 trainer" : `${n} trainers`),
      overCap: (cap: number) => `A window starts above ${cap}, the highest total a Pokémon may have: no wild Pokémon would fit it.`,
    },
  },
  es: {
    settings: "Ajustes",
    noChanges: "Sin cambios",
    changes: (n: number) => (n === 1 ? "1 cambio sin guardar" : `${n} cambios sin guardar`),
    changesGames: "cambia las partidas en curso",
    added: (list: string) => `añadido ${list}`,
    removed: (list: string) => `quitado ${list}`,
    was: (value: string) => `antes ${value}`,
    undo: "Deshacer",
    changed: "cambiado",
    on: "sí",
    off: "no",
    history: "Cambios",
    first: "Primera versión",
    by: (name: string | null) => (name ? `por ${name}` : "por la semilla"),
    tabs: { pokemon: "Pokémon", trainers: "Entrenadores", levels: "Niveles", shinies: "Shinies", items: "Objetos", points: "Puntos" },
    sections: {
      windows: "Pokémon aleatorios",
      strong: "Pokémon fuertes",
      ended: "Tras los créditos",
      tournament: "El torneo",
      trainers: "Cuándo empieza",
      trainerMoves: "Sus movimientos",
      trainerChoices: "Cómo eligen",
      caps: "Niveles máximos",
      grass: "En la hierba",
      eggs: "De huevos",
      perPlayer: "Por jugador",
      mega: "Megaevolución",
      rewards: "Premios de gimnasio",
      fightRewards: "Premios de El Arma Definitiva",
      shops: "Tiendas y crafteo",
      earned: "Se gana",
      lost: "Se pierde",
    },
    w: {
      byBadges: "Total de estadísticas base que puede tener un Pokémon aleatorio, según medallas",
      neverAbove: "Ningún Pokémon por encima de este total de estadísticas base",
      strongFrom: "Un Pokémon es fuerte desde este total de estadísticas base",
      strongPerTeam: "Pokémon fuertes por equipo, como mucho",
      noCaptures: "El juego rechaza todas las Poké Balls, así que ningún Pokémon nuevo llega al torneo. Si lo quitas, los jugadores pueden seguir capturando.",
      tournamentTeam: "Pokémon en cada equipo del torneo, uno para todo el torneo. Un equipo ya creado conserva su tamaño.",
      tournamentBrought: "Pokémon que lleva cada jugador a una partida del torneo, elegidos en la vista previa de Showdown",
      trainersFrom: "Medallas que necesita un jugador para los cambios de abajo. Con menos, los entrenadores son los de Pokémon Z",
      trainerRandomMoves: "Los movimientos de los entrenadores son aleatorios y se sortean al encontrarte con el equipo. Si lo quitas, son los que escribe Pokémon Z",
      trainerOwnTypeOdds: "Probabilidad sobre 100 de que un movimiento salga de los tipos del propio Pokémon",
      trainerLowPower: "Potencia máxima de un movimiento a niveles bajos",
      trainerLowPowerUntil: "Último nivel que cuenta como bajo",
      trainerNoWeakFrom: "Los movimientos débiles, como Placaje, dejan de salir desde este nivel",
      trainerOwnType: "Ataques de su propio tipo que cada Pokémon lleva seguro: entrenadores normales",
      bossOwnType: "Rivales, líderes y minijefes",
      finaleOwnType: "El Arma Definitiva",
      trainerSmart: "Los entrenadores eligen mejor sus movimientos y cambios. Si lo quitas, eligen como en Pokémon Z",
      trainerCut: "Un movimiento no se usa nunca si puntúa menos de este porcentaje del mejor. Más alto es más difícil: entrenadores normales",
      capRule: "Límite de nivel de cada gimnasio",
      learnableMoves: "Movimientos por nivel que muestra la web y pueden usar los equipos",
      capsByGym: "Nivel máximo antes de cada gimnasio",
      badges: "Medallas",
      lowest: "Mínimo",
      highest: "Máximo",
      addWindow: "Añadir una ventana",
      removeWindow: "Quitar la ventana",
      startsAt: "La probabilidad empieza en",
      risesEachGym: "La probabilidad mejora con cada gimnasio sin shiny",
      risesEachEgg: "La probabilidad mejora con cada huevo sin shiny",
      reachedAfter: "Se alcanza tras",
      gymsUnit: "gimnasios",
      eggsUnit: "huevos",
      neverBetter: "Hasta",
      ladderGyms: "Probabilidad según los gimnasios desde el último shiny",
      ladderEggs: "Probabilidad según los huevos desde el último shiny",
      estimate: "Shinies salvajes en una partida",
      shinyCap: "Shinies que puede tener un jugador, como mucho",
      chain: "Un shiny de huevo da otro huevo",
      megaAllowed: "La megaevolución está permitida",
      perBattle: "Megaevoluciones por combate, como mucho",
      leagueStone: "Se vende una megapiedra en el final del juego",
      rollStones: "Las megapiedras del mapa son aleatorias",
      pickOne: "Tras cada gimnasio el jugador elige uno de",
      eggSteps: "Pasos para que abra un huevo que da el juego (0 deja los de su especie)",
      noRewards: "Sin premios: los gimnasios no dan nada.",
      noParts: "Nada aún",
      fightRewards: "Qué da cada combate ganado",
      fightRewardsNote: "Cada combate se paga justo después de ganarlo por primera vez, se ganen o no los demás, sin menú para elegir. Un combate sin partes no da nada.",
      fightNothing: "Nada",
      fromGym: "del gimnasio",
      untilGym: "al",
      addReward: "Añadir un premio",
      editReward: (label: string) => `Cambiar ${label}`,
      removeReward: (label: string) => `Quitar ${label}`,
      addPart: "Añadir una parte",
      removePart: (label: string) => `Quitar ${label}`,
      count: (label: string) => `Cuántos ${label}`,
      searchParts: "Buscar sorteos y objetos",
      noMatch: "No hay coincidencias",
      noItems: "El juego de esta serie aún no tiene objetos leídos: solo los sorteos.",
      badRange: "Los gimnasios van del primer número al segundo, de 1 a 12.",
      needsPart: "Un premio necesita al menos una parte.",
      martBans: "Las tiendas no venden",
      oneCompetitive: "Cada objeto competitivo se vende una sola vez",
      craftingBans: "El crafteo no da",
      stretch: "Tramo superado",
      story: "Entrenador de la historia vencido",
      miniBoss: "Minijefe vencido",
      miniBosses: "Entrenadores que cuentan como minijefes",
      fights: "Cada combate ganado en El Arma Definitiva (Solo el mejor intento)",
      fightsTotal: (n: string) => `${n} en total`,
      match: "Enfrentamiento ganado",
      game: "Partida ganada",
      tournament: "Campeón del torneo",
      final: "Finalista del torneo",
      semi: "Semifinalista del torneo",
      death: "Cada muerte en un tramo",
      upTo: "hasta",
      aStretch: "por tramo,",
      leagueDeath: "Cada muerte desde que entras en El Arma Definitiva hasta que termina la partida",
      wipe: "Derrota total",
      after: "Al llegar a un número de muertes",
      deaths: "muertes:",
      eachAfter: "Cada muerte después",
      trainer: "Tipo de entrenador, como CRISANTO2",
      add: "Añadir",
      removeTrainer: (name: string) => `Quitar ${name}`,
      cap: (n: number) => `Gimnasio ${n}`,
      trainers: (n: number) => (n === 1 ? "1 entrenador" : `${n} entrenadores`),
      overCap: (cap: number) => `Una ventana empieza por encima de ${cap}, el total máximo que puede tener un Pokémon: ningún Pokémon salvaje cabría en ella.`,
    },
  },
});

const w = t.w;

type Sign = "+" | "−";

type Part =
  | { quiet: string }
  | { num: SettingKey; sign?: Sign }
  | { odds: SettingKey }
  | { toggle: SettingKey }
  | { chips: SettingKey; mark: "on" | "off" }
  | { caps: SettingKey }
  | { fights: SettingKey }
  | { capRule: "levelCapRule" }
  | { pick: SettingKey }
  | { windows: SettingKey }
  | { trainers: SettingKey }
  | { rewards: SettingKey }
  | { fightRewards: SettingKey }
  | { ladder: RiseKind }
  | { reach: RiseKind }
  | { estimate: true };

type Row = { label: string; parts: Part[]; block?: boolean; dep?: SettingKey; applies?: SettingKey };

type Section = { title: string; rows: Row[] };

function itemsOf(rows: Row[]): { parent: Row; children: Row[] }[] {
  const items: { parent: Row; children: Row[] }[] = [];
  for (const row of rows) {
    const last = items.at(-1);
    if (row.dep !== undefined && last) last.children.push(row);
    else items.push({ parent: row, children: [] });
  }
  return items;
}

type GroupId = keyof typeof t.tabs;

const GROUPS: { id: GroupId; sections: Section[] }[] = [
  {
    id: "pokemon",
    sections: [
      { title: t.sections.windows, rows: [{ label: w.byBadges, block: true, parts: [{ windows: "windows" }] }] },
      {
        title: t.sections.strong,
        rows: [
          { label: w.neverAbove, parts: [{ num: "catchMax" }] },
          { label: w.strongFrom, parts: [{ num: "strongFrom" }] },
          { label: w.strongPerTeam, parts: [{ num: "strongPerTeam" }] },
        ],
      },
      { title: t.sections.ended, rows: [{ label: w.noCaptures, parts: [{ toggle: "noCapturesAfterCredits" }] }] },
      {
        title: t.sections.tournament,
        rows: [
          { label: w.tournamentTeam, parts: [{ num: "tournamentTeam" }] },
          { label: w.tournamentBrought, parts: [{ num: "tournamentBrought" }] },
        ],
      },
    ],
  },
  {
    id: "trainers",
    sections: [
      { title: t.sections.trainers, rows: [{ label: w.trainersFrom, parts: [{ num: "trainersFrom" }] }] },
      {
        title: t.sections.trainerMoves,
        rows: [
          { label: w.trainerRandomMoves, parts: [{ toggle: "trainerRandomMoves" }] },
          { label: w.trainerOwnTypeOdds, dep: "trainerRandomMoves", parts: [{ num: "trainerOwnTypeOdds" }] },
          { label: w.trainerLowPower, dep: "trainerRandomMoves", parts: [{ num: "trainerLowPower" }] },
          { label: w.trainerLowPowerUntil, dep: "trainerRandomMoves", parts: [{ num: "trainerLowPowerUntil" }] },
          { label: w.trainerNoWeakFrom, dep: "trainerRandomMoves", parts: [{ num: "trainerNoWeakFrom" }] },
          { label: w.trainerOwnType, dep: "trainerRandomMoves", parts: [{ num: "trainerOwnType" }] },
          { label: w.bossOwnType, dep: "trainerRandomMoves", parts: [{ num: "bossOwnType" }] },
          { label: w.finaleOwnType, dep: "trainerRandomMoves", parts: [{ num: "finaleOwnType" }] },
        ],
      },
      {
        title: t.sections.trainerChoices,
        rows: [
          { label: w.trainerSmart, parts: [{ toggle: "trainerSmart" }] },
          { label: w.trainerCut, dep: "trainerSmart", parts: [{ num: "trainerCut" }] },
          { label: w.bossOwnType, dep: "trainerSmart", parts: [{ num: "bossCut" }] },
          { label: w.finaleOwnType, dep: "trainerSmart", parts: [{ num: "finaleCut" }] },
        ],
      },
    ],
  },
  {
    id: "levels",
    sections: [
      {
        title: t.sections.caps,
        rows: [
          { label: w.capRule, parts: [{ capRule: "levelCapRule" }] },
          { label: w.capsByGym, block: true, parts: [{ caps: "levelCaps" }] },
          { label: w.learnableMoves, parts: [{ pick: "learnableMoves" }] },
        ],
      },
    ],
  },
  {
    id: "shinies",
    sections: [
      {
        title: t.sections.grass,
        rows: [
          { label: w.startsAt, parts: [{ odds: "wildShinyBase" }] },
          { label: w.risesEachGym, parts: [{ toggle: "wildShinyRiseOn" }] },
          { label: w.neverBetter, dep: "wildShinyRiseOn", parts: [{ odds: "wildShinyMax" }] },
          { label: w.reachedAfter, dep: "wildShinyRiseOn", parts: [{ reach: "wild" }, { quiet: w.gymsUnit }] },
          { label: w.ladderGyms, block: true, dep: "wildShinyRiseOn", parts: [{ ladder: "wild" }] },
          { label: w.estimate, block: true, parts: [{ estimate: true }] },
        ],
      },
      {
        title: t.sections.eggs,
        rows: [
          { label: w.startsAt, parts: [{ odds: "eggShinyBase" }] },
          { label: w.risesEachEgg, parts: [{ toggle: "eggShinyRiseOn" }] },
          { label: w.neverBetter, dep: "eggShinyRiseOn", parts: [{ odds: "eggShinyMax" }] },
          { label: w.reachedAfter, dep: "eggShinyRiseOn", parts: [{ reach: "egg" }, { quiet: w.eggsUnit }] },
          { label: w.ladderEggs, block: true, dep: "eggShinyRiseOn", parts: [{ ladder: "egg" }] },
        ],
      },
      {
        title: t.sections.perPlayer,
        rows: [
          { label: w.shinyCap, parts: [{ num: "shinyCap" }] },
          { label: w.chain, parts: [{ toggle: "shinyEggChain" }] },
        ],
      },
    ],
  },
  {
    id: "items",
    sections: [
      {
        title: t.sections.mega,
        rows: [
          { label: w.megaAllowed, parts: [{ toggle: "megaEvolution" }] },
          { label: w.perBattle, dep: "megaEvolution", parts: [{ num: "megasPerBattle" }] },
          { label: w.leagueStone, parts: [{ toggle: "leagueStone" }] },
          { label: w.rollStones, applies: "rollPlacedStones", parts: [{ toggle: "rollPlacedStones" }] },
        ],
      },
      {
        title: t.sections.rewards,
        rows: [
          { label: w.pickOne, block: true, parts: [{ rewards: "gymRewards" }] },
          { label: w.eggSteps, parts: [{ num: "eggSteps" }] },
        ],
      },
      {
        title: t.sections.fightRewards,
        rows: [{ label: w.fightRewards, block: true, parts: [{ fightRewards: "leagueRewards" }] }],
      },
      {
        title: t.sections.shops,
        rows: [
          { label: w.martBans, block: true, parts: [{ chips: "martBans", mark: "off" }] },
          { label: w.oneCompetitive, parts: [{ toggle: "oneCompetitiveEach" }] },
          { label: w.craftingBans, block: true, parts: [{ chips: "craftingBans", mark: "off" }] },
        ],
      },
    ],
  },
  {
    id: "points",
    sections: [
      {
        title: t.sections.earned,
        rows: [
          { label: w.stretch, parts: [{ num: "stretchPoints", sign: "+" }] },
          { label: w.story, parts: [{ num: "storyTrainer", sign: "+" }] },
          { label: w.miniBoss, parts: [{ num: "miniBoss", sign: "+" }] },
          { label: w.miniBosses, block: true, parts: [{ trainers: "miniBosses" }] },
          { label: w.fights, block: true, parts: [{ fights: "leagueFights" }] },
          { label: w.match, parts: [{ num: "matchWin", sign: "+" }] },
          { label: w.game, parts: [{ num: "gameWin", sign: "+" }] },
          { label: w.tournament, parts: [{ num: "tournamentChampion", sign: "+" }] },
          { label: w.final, parts: [{ num: "tournamentFinalist", sign: "+" }] },
          { label: w.semi, parts: [{ num: "tournamentSemifinal", sign: "+" }] },
        ],
      },
      {
        title: t.sections.lost,
        rows: [
          { label: w.death, parts: [{ quiet: w.upTo }, { num: "stretchDeathsMax" }, { quiet: w.aStretch }, { num: "stretchDeath", sign: "−" }] },
          { label: w.leagueDeath, parts: [{ quiet: w.upTo }, { num: "leagueDeathsMax" }, { num: "leagueDeath", sign: "−" }] },
          { label: w.wipe, parts: [{ num: "blackout", sign: "−" }] },
          { label: w.after, parts: [{ num: "deathThreshold" }, { quiet: w.deaths }, { num: "deathThresholdPenalty", sign: "−" }] },
          { label: w.eachAfter, parts: [{ num: "deathAfterThreshold", sign: "−" }] },
        ],
      },
    ],
  },
];

function keysOf(row: Part[]): SettingKey[] {
  return row.flatMap((part) => {
    const key = "num" in part ? part.num : "odds" in part ? part.odds : "toggle" in part ? part.toggle : "chips" in part ? part.chips : "caps" in part ? part.caps : "fights" in part ? part.fights : "windows" in part ? part.windows : "trainers" in part ? part.trainers : "rewards" in part ? part.rewards : "fightRewards" in part ? part.fightRewards : "reach" in part ? RISES[part.reach].rise : "pick" in part ? part.pick : "capRule" in part ? part.capRule : null;
    return key ? [key] : [];
  });
}


const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function figure(value: number): string {
  return value.toLocaleString(locale);
}

function brief(key: SettingKey, value: SeriesSettings[SettingKey], of: SeriesSettings): string {
  const rise = Object.values(RISES).find((r) => r.rise === key);
  if (rise) return figure(reachOf(of[rise.base], of[rise.best], value as number));
  const meta: SettingMeta = SETTING_META[key];
  if (meta.kind === "number") return "odds" in meta && meta.odds ? settingText.inScale(value as number) : figure(value as number);
  if (meta.kind === "check") return value ? t.on : t.off;
  if (meta.kind === "choice") return settingText.options[value as keyof typeof settingText.options] ?? String(value);
  if (meta.kind === "fights") return (value as number[]).map(figure).join(" · ");
  if (meta.kind === "caps") return (value as (number | null)[]).map((cap) => cap ?? "—").join(" · ");
  return t.changed;
}

export type SettingChange = { key: SettingKey; label: string; was?: string; now: string };

export function listChange(was: string[], now: string[]): { was?: string; now: string } {
  const added = now.filter((entry) => !was.includes(entry));
  const removed = was.filter((entry) => !now.includes(entry));
  const parts = [added.length ? t.added(added.join(", ")) : "", removed.length ? t.removed(removed.join(", ")) : ""].filter(Boolean);
  return parts.length ? { now: parts.join(" · ") } : { was: was.join(", "), now: now.join(", ") };
}

function valueText(key: SettingKey, value: SeriesSettings[SettingKey], of: SeriesSettings): string {
  const rise = Object.values(RISES).find((r) => r.rise === key);
  if (rise) return `${figure(reachOf(of[rise.base], of[rise.best], value as number))} ${rise === RISES.wild ? w.gymsUnit : w.eggsUnit}`;
  return brief(key, value, of);
}

function changeOf(key: SettingKey, saved: SeriesSettings, draft: SeriesSettings, nameOf: (item: string) => string): { was?: string; now: string } {
  const meta: SettingMeta = SETTING_META[key];
  if (meta.kind === "choices") {
    const name = (option: string) => settingText.options[option as keyof typeof settingText.options] ?? option;
    return listChange((saved[key] as string[]).map(name), (draft[key] as string[]).map(name));
  }
  if (meta.kind === "trainers") return listChange(saved[key] as string[], draft[key] as string[]);
  if (meta.kind === "rewards") {
    const label = (reward: GymReward) => `${reward.parts.length ? rewardText(reward.parts, nameOf) : w.noParts} (${settingText.gyms(reward.from, reward.until)})`;
    return listChange((saved[key] as GymReward[]).map(label), (draft[key] as GymReward[]).map(label));
  }
  if (meta.kind === "fightRewards") {
    const was = saved[key] as RewardPart[][];
    const now = draft[key] as RewardPart[][];
    const moved = now.flatMap((parts, index) => (same(parts, was[index]) ? [] : [index]));
    const fight = (parts: RewardPart[] | undefined, index: number) => `${index + 1}. ${settingText.fights[index]}: ${parts?.length ? rewardText(parts, nameOf) : w.fightNothing}`;
    return { was: moved.map((index) => fight(was[index], index)).join(" · "), now: moved.map((index) => fight(now[index], index)).join(" · ") };
  }
  if (meta.kind === "windows") {
    const label = (win: BstWindow) => `${settingText.fromBadges(win.badges)}: ${win.min}–${win.max}`;
    return listChange((saved[key] as BstWindow[]).map(label), (draft[key] as BstWindow[]).map(label));
  }
  if (meta.kind === "caps") {
    if (draft.levelCapRule !== "custom") return { was: "", now: "" };
    const was = saved[key] as (number | null)[];
    const now = draft[key] as (number | null)[];
    const gyms = now.flatMap((cap, index) => (cap === was[index] ? [] : [index]));
    const cap = (value: number | null | undefined, index: number) => `${settingText.gym(index + 1)} ${value || "—"}`;
    return { was: gyms.map((index) => cap(was[index], index)).join(", "), now: gyms.map((index) => cap(now[index], index)).join(", ") };
  }
  if (meta.kind === "fights") {
    const was = saved[key] as number[];
    const now = draft[key] as number[];
    const moved = now.flatMap((value, index) => (value === was[index] ? [] : [index]));
    const fight = (value: number | undefined, index: number) => `${settingText.fights[index]} ${value === undefined || Number.isNaN(value) ? "—" : figure(value)}`;
    return { was: moved.map((index) => fight(was[index], index)).join(", "), now: moved.map((index) => fight(now[index], index)).join(", ") };
  }
  return { was: valueText(key, saved[key], saved), now: valueText(key, draft[key], draft) };
}

export function settingChanges(saved: SeriesSettings | null, draft: SeriesSettings | null, items: GameItem[]): SettingChange[] {
  if (!saved || !draft) return [];
  const names = new Map(items.map((entry) => [entry.item, gameItemLabel(entry)]));
  const nameOf = (item: string) => names.get(item) ?? item;
  return SETTING_KEYS.filter((key) => !same(draft[key], saved[key])).flatMap((key) => {
    const change = changeOf(key, saved, draft, nameOf);
    return change.was === change.now ? [] : [{ key, label: settingText.labels[key], ...change }];
  });
}

export function changesGames(key: SettingKey): boolean {
  return !SITE_SETTINGS.has(key) && SETTING_META[key].applies === "live";
}

export type SeriesCatalogue = { game: string | null; items: GameItem[]; levels: GameLevels | null };

export function useSeriesItems(seriesId: string): SeriesCatalogue {
  const [catalogue, setCatalogue] = useState<SeriesCatalogue>({ game: null, items: [], levels: null });
  useEffect(() => {
    let live = true;
    api(`/admin/series/${seriesId}/items`, seriesItems).then(
      (next) => live && setCatalogue(next),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [seriesId]);
  return catalogue;
}

const fieldClass =
  "h-10 rounded-[9px] border-2 border-cell-hi bg-ink px-2 text-right font-sans text-[1.0625rem] font-bold leading-none text-white tabular-nums outline-none focus:border-primary focus:ring-3 focus:ring-ring/30 aria-invalid:border-destructive disabled:border-cell disabled:text-muted-foreground";

function NumberField({
  label,
  value,
  min,
  max,
  sign,
  width = "w-16",
  placeholder,
  disabled,
  wrong,
  onChange,
}: {
  label: string;
  disabled?: boolean;
  wrong?: boolean;
  value: number | null;
  min: number;
  max: number;
  sign?: Sign;
  width?: string;
  placeholder?: string;
  onChange: (value: number | null) => void;
}) {
  const [text, setText] = useState(value === null || Number.isNaN(value) ? "" : String(value));
  const parsed = text.trim() === "" ? null : Number(text);
  const invalid = !!wrong || (parsed === null && placeholder === undefined) || (parsed !== null && (!Number.isFinite(parsed) || parsed < min || parsed > max));
  return (
    <span className="inline-flex items-center gap-0.5">
      {sign && <span className={cn("text-[1.0625rem] font-extrabold leading-none", sign === "+" ? "text-green" : "text-destructive")}>{sign}</span>}
      <input
        aria-label={label}
        disabled={disabled}
        inputMode="decimal"
        value={text}
        placeholder={placeholder}
        aria-invalid={invalid}
        onChange={(event) => {
          setText(event.target.value);
          const next = event.target.value.trim() === "" ? null : Number(event.target.value);
          onChange(next !== null && Number.isFinite(next) ? next : placeholder === undefined ? Number.NaN : null);
        }}
        className={cn(fieldClass, width)}
      />
    </span>
  );
}

function Chips({ settingKey, mark, value, onChange }: { settingKey: SettingKey; mark: "on" | "off"; value: string[]; onChange: (value: string[]) => void }) {
  const meta = SETTING_META[settingKey] as SettingMeta;
  if (meta.kind !== "choices") return null;
  return (
    <span role="group" aria-label={settingText.labels[settingKey]} className="flex flex-wrap gap-1.5">
      {meta.options.map((option) => {
        const on = value.includes(option);
        const name = settingText.options[option as keyof typeof settingText.options];
        return (
          <button
            key={option}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== option) : meta.options.filter((o) => o === option || value.includes(o)))}
            className={cn(
              "flex min-h-9.5 cursor-pointer items-center gap-1.5 rounded-full border-2 px-3.5 text-[0.9375rem] font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              on ? (mark === "on" ? "border-green bg-green/15 text-white" : "border-destructive bg-destructive/15 text-white") : "border-cell-hi text-muted-foreground hover:border-primary",
            )}
          >
            {on ? mark === "on" ? <CheckIcon aria-hidden="true" strokeWidth={3} className="size-4 text-green" /> : <X aria-hidden="true" strokeWidth={3} className="size-4 text-destructive" /> : <span aria-hidden="true">+</span>}
            {name}
          </button>
        );
      })}
    </span>
  );
}

function Windows({ value, onChange }: { value: BstWindow[]; onChange: (value: BstWindow[]) => void }) {
  const max = 800;
  const set = (index: number, patch: Partial<BstWindow>) => onChange(value.map((win, i) => (i === index ? { ...win, ...patch } : win)));
  return (
    <span className="flex w-full flex-col gap-1.5">
      <span aria-hidden="true" className="grid grid-cols-[3rem_4rem_4rem_minmax(0,1fr)_2rem] gap-2 text-[0.8125rem] font-bold text-muted-foreground">
        <span className="text-right">{w.badges}</span>
        <span className="text-right">{w.lowest}</span>
        <span className="text-right">{w.highest}</span>
      </span>
      {value.map((win, index) => (
        <span key={index} className="grid grid-cols-[3rem_4rem_4rem_minmax(0,1fr)_2rem] items-center gap-2">
          {index === 0 ? (
            <span className="pr-2.5 text-right text-[1.0625rem] font-bold text-muted-foreground">0</span>
          ) : (
            <NumberField label={`${w.badges} ${index + 1}`} value={win.badges} min={1} max={GYMS} width="w-12" onChange={(badges) => set(index, { badges: badges ?? Number.NaN })} />
          )}
          <NumberField label={`${w.lowest} ${index + 1}`} value={win.min} min={0} max={max} onChange={(min) => set(index, { min: min ?? Number.NaN })} />
          <NumberField label={`${w.highest} ${index + 1}`} value={win.max} min={0} max={max} onChange={(next) => set(index, { max: next ?? Number.NaN })} />
          <span aria-hidden="true" className="relative h-2.5 rounded-full bg-ink">
            <span className="absolute inset-y-0 rounded-full bg-primary" style={{ left: `${(win.min / max) * 100}%`, width: `${(Math.max(0, win.max - win.min) / max) * 100}%` }} />
          </span>
          {index > 0 ? (
            <button type="button" onClick={() => onChange(value.filter((_, i) => i !== index))} aria-label={w.removeWindow} title={w.removeWindow} className={buttonVariants({ variant: "ghost", size: "icon-sm", className: "text-destructive" })}>
              <X aria-hidden="true" strokeWidth={3} className="size-4" />
            </button>
          ) : (
            <span />
          )}
        </span>
      ))}
      {value.length <= GYMS && (
        <button
          type="button"
          onClick={() => {
            const last = value.at(-1)!;
            onChange([...value, { badges: Math.min(last.badges + 1, GYMS), min: last.min, max: last.max }]);
          }}
          className={buttonVariants({ className: "min-h-10 self-start text-xl" })}
        >
          {w.addWindow}
        </button>
      )}
    </span>
  );
}

function Trainers({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const add = () => {
    const name = draft.trim().toUpperCase();
    if (name && !value.includes(name)) onChange([...value, name]);
    setDraft("");
  };
  const toggle = (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => setOpen(!open)}
      className="flex min-h-9 w-fit cursor-pointer items-center gap-1 rounded-full border-2 border-cell-hi px-3 text-[0.9375rem] font-bold text-subtle outline-none hover:border-primary hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {w.trainers(value.length)}
      <ChevronDown aria-hidden="true" strokeWidth={3} className={cn("size-4 transition-transform", open && "rotate-180")} />
    </button>
  );
  if (!open) return toggle;
  return (
    <>
    {toggle}
    <span className="flex w-full flex-wrap items-center gap-1.5">
      {value.map((name) => (
        <span key={name} className="flex items-center gap-1 rounded-md bg-cell py-0.5 pr-1 pl-2 text-sm font-bold text-white">
          {name}
          <button type="button" onClick={() => onChange(value.filter((v) => v !== name))} aria-label={w.removeTrainer(name)} className="grid size-5 cursor-pointer place-items-center rounded text-muted-foreground hover:text-destructive">
            <X aria-hidden="true" strokeWidth={3} className="size-3.5" />
          </button>
        </span>
      ))}
      <input
        aria-label={w.trainer}
        placeholder={w.trainer}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            add();
          }
        }}
        className="h-8 w-72 max-w-full rounded-md border-2 border-cell-hi bg-ink px-2 text-sm font-bold text-white uppercase outline-none placeholder:normal-case focus:border-primary"
      />
    </span>
    </>
  );
}

const DRAW_ICONS: Record<RewardDraw, typeof Egg> = { egg: Egg, megaStone: Gem, mint: Leaf, tm: Disc3 };

function PartIcon({ part }: { part: RewardPart }) {
  if ("item" in part) return <GameItemIcon item={part.item} />;
  const Icon = DRAW_ICONS[part.draw];
  return (
    <span className="grid size-6 flex-none place-items-center">
      <Icon aria-hidden="true" strokeWidth={2.5} className="size-4.5 text-primary" />
    </span>
  );
}

function PartPicker({ taken, items, onPick }: { taken: RewardPart[]; items: GameItem[]; onPick: (part: RewardPart) => void }) {
  const [open, setOpen] = useState(false);
  const used = new Set(taken.map(partKey));
  const pick = (part: RewardPart) => {
    onPick(part);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={buttonVariants({ className: "min-h-9 self-start text-lg" })}>
        <Plus aria-hidden="true" strokeWidth={3} className="size-4" />
        {w.addPart}
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-80 max-w-[calc(100vw-2rem)] gap-1.5">
        <Command filter={(item, search) => (item.toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0)}>
          <CommandInput placeholder={w.searchParts} aria-label={w.searchParts} />
          <CommandList className="mt-1.5 max-h-72">
            <CommandEmpty>{w.noMatch}</CommandEmpty>
              {REWARD_DRAWS.filter((draw) => !used.has(`draw:${draw}`)).map((draw) => (
                <CommandItem key={draw} value={`${settingText.draws[draw]} ${draw}`} onSelect={() => pick({ draw })}>
                  <PartIcon part={{ draw }} />
                  <span className="min-w-0 flex-1 truncate">{settingText.draws[draw]}</span>
                </CommandItem>
              ))}
            {items
                  .filter((entry) => !used.has(`item:${entry.item}`))
                  .map((entry) => (
                    <CommandItem key={entry.item} value={gameItemSearch(entry)} onSelect={() => pick({ item: entry.item, count: 1 })}>
                      <PartIcon part={{ item: entry.item, count: 1 }} />
                      <span className="min-w-0 flex-1 truncate">{gameItemLabel(entry)}</span>
                    </CommandItem>
                  ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function RewardParts({ parts, needed, items, nameOf, onChange }: { parts: RewardPart[]; needed: boolean; items: GameItem[]; nameOf: (item: string) => string; onChange: (parts: RewardPart[]) => void }) {
  const setPart = (index: number, part: RewardPart) => onChange(parts.map((p, i) => (i === index ? part : p)));
  return (
    <span className="mt-2 flex flex-col gap-2 rounded-lg border-2 border-cell-hi bg-ink/45 p-2.5">
      {needed && parts.length === 0 && <span className="text-[0.8125rem] font-bold text-destructive">{w.needsPart}</span>}
      {parts.map((part, index) => {
        const label = "draw" in part ? settingText.draws[part.draw] : nameOf(part.item);
        return (
          <span key={partKey(part)} className="flex min-h-10 items-center gap-2">
            <PartIcon part={part} />
            <span className="min-w-0 flex-1 text-[0.9375rem] font-bold text-white">{label}</span>
            {"item" in part && (
              <span className="flex items-center gap-1 text-muted-foreground">
                ×
                <NumberField label={w.count(label)} value={part.count} min={1} max={REWARD_COUNT_MAX} width="w-14" onChange={(count) => setPart(index, { item: part.item, count: count ?? Number.NaN })} />
              </span>
            )}
            <button type="button" onClick={() => onChange(parts.filter((_, i) => i !== index))} aria-label={w.removePart(label)} title={w.removePart(label)} className={buttonVariants({ variant: "ghost", size: "icon-sm", className: "text-destructive" })}>
              <X aria-hidden="true" strokeWidth={3} className="size-4" />
            </button>
          </span>
        );
      })}
      {parts.length < REWARD_PARTS_MAX && <PartPicker taken={parts} items={items} onPick={(part) => onChange([...parts, part])} />}
      {items.length === 0 && <span className="text-[0.8125rem] text-muted-foreground">{w.noItems}</span>}
    </span>
  );
}

function Rewards({ value, items, onChange }: { value: GymReward[]; items: GameItem[]; onChange: (value: GymReward[]) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const names = new Map(items.map((entry) => [entry.item, gameItemLabel(entry)]));
  const nameOf = (item: string) => names.get(item) ?? item;
  const set = (index: number, reward: GymReward) => onChange(value.map((r, i) => (i === index ? reward : r)));
  return (
    <span className="flex w-full flex-col gap-1.5">
      {value.length === 0 && <span className="text-[0.9375rem] text-muted-foreground">{w.noRewards}</span>}
      {value.map((reward, index) => {
        const label = reward.parts.length ? rewardText(reward.parts, nameOf) : w.noParts;
        const wrong = !rewardInRange(reward);
        return (
          <span key={`${round}-${index}`} className="flex flex-col border-t-2 border-cell pt-1.5 first:border-t-0 first:pt-0">
            <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
              <button
                type="button"
                aria-expanded={open === index}
                onClick={() => setOpen(open === index ? null : index)}
                className={cn(
                  "min-w-0 flex-1 cursor-pointer text-left text-[0.9375rem] leading-snug font-bold underline decoration-faint decoration-dashed decoration-2 underline-offset-4 outline-none hover:text-primary hover:decoration-primary focus-visible:text-primary sm:text-base",
                  reward.parts.length ? "text-white" : "text-destructive",
                  open === index && "text-primary decoration-primary",
                )}
              >
                {label}
              </button>
              <span className="order-last flex w-full items-center gap-1.5 text-[0.9375rem] font-bold text-muted-foreground @min-[34rem]:order-none @min-[34rem]:ml-2 @min-[34rem]:w-auto">
                {w.fromGym}
                <NumberField label={`${label}: ${w.fromGym}`} value={reward.from} min={1} max={GYMS} width="w-12" wrong={wrong} onChange={(from) => set(index, { ...reward, from: from ?? Number.NaN })} />
                {w.untilGym}
                <NumberField label={`${label}: ${w.untilGym}`} value={reward.until} min={1} max={GYMS} width="w-12" wrong={wrong} onChange={(until) => set(index, { ...reward, until: until ?? Number.NaN })} />
              </span>
              <span className="flex items-center">
                <button
                  type="button"
                  aria-expanded={open === index}
                  onClick={() => setOpen(open === index ? null : index)}
                  aria-label={w.editReward(label)}
                  title={w.editReward(label)}
                  className={buttonVariants({ variant: "ghost", size: "icon-sm", className: cn(open === index && "bg-primary/20 text-primary") })}
                >
                  <Pencil aria-hidden="true" strokeWidth={2.5} className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange(value.filter((_, i) => i !== index));
                    setOpen(null);
                    setRound((n) => n + 1);
                  }}
                  aria-label={w.removeReward(label)}
                  title={w.removeReward(label)}
                  className={buttonVariants({ variant: "ghost", size: "icon-sm", className: "text-destructive" })}
                >
                  <X aria-hidden="true" strokeWidth={3} className="size-4" />
                </button>
              </span>
            </span>
            {wrong && <span className="text-[0.8125rem] font-bold text-destructive">{w.badRange}</span>}
            {open === index && <RewardParts parts={reward.parts} needed items={items} nameOf={nameOf} onChange={(parts) => set(index, { ...reward, parts })} />}
          </span>
        );
      })}
      {value.length < SETTING_META.gymRewards.max && (
        <button
          type="button"
          onClick={() => {
            onChange([...value, { parts: [], from: 1, until: GYMS }]);
            setOpen(value.length);
          }}
          className={buttonVariants({ className: "mt-1 min-h-10 self-start text-xl" })}
        >
          {w.addReward}
        </button>
      )}
    </span>
  );
}

function FightRewards({ value, items, onChange }: { value: RewardPart[][]; items: GameItem[]; onChange: (value: RewardPart[][]) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const names = new Map(items.map((entry) => [entry.item, gameItemLabel(entry)]));
  const nameOf = (item: string) => names.get(item) ?? item;
  return (
    <span className="flex w-full flex-col gap-2.5">
      <span className="flex w-full flex-col gap-1.5">
        {value.map((parts, index) => {
          const fight = `${index + 1}. ${settingText.fights[index]}`;
          const toggle = () => setOpen(open === index ? null : index);
          return (
            <span key={index} className="flex flex-col border-t-2 border-cell pt-1.5 first:border-t-0 first:pt-0">
              <span className="flex items-center gap-x-3">
                <span className="grid min-w-0 flex-1 gap-x-3 text-[0.9375rem] leading-snug font-bold sm:text-base @min-[34rem]:grid-cols-[14rem_minmax(0,1fr)]">
                  <span className="text-subtle">{fight}</span>
                  <span className={parts.length ? "text-white" : "text-muted-foreground"}>{parts.length ? rewardText(parts, nameOf) : w.fightNothing}</span>
                </span>
                <button
                  type="button"
                  aria-expanded={open === index}
                  onClick={toggle}
                  aria-label={w.editReward(fight)}
                  title={w.editReward(fight)}
                  className={buttonVariants({ variant: "ghost", size: "icon-sm", className: cn(open === index && "bg-primary/20 text-primary") })}
                >
                  <Pencil aria-hidden="true" strokeWidth={2.5} className="size-4" />
                </button>
              </span>
              {open === index && <RewardParts parts={parts} needed={false} items={items} nameOf={nameOf} onChange={(next) => onChange(value.map((one, i) => (i === index ? next : one)))} />}
            </span>
          );
        })}
      </span>
      <span className="max-w-[75ch] text-[0.8125rem] leading-snug font-normal text-muted-foreground">{w.fightRewardsNote}</span>
    </span>
  );
}

function PartView({ part, draft, locked, items, levels, set }: { part: Part; draft: SeriesSettings; locked: boolean; items: GameItem[]; levels: GameLevels | null; set: (key: SettingKey, value: SeriesSettings[SettingKey]) => void }) {
  if ("quiet" in part) return <span className="text-muted-foreground">{part.quiet}</span>;
  if ("ladder" in part) {
    const wild = part.ladder === "wild";
    return <ShinyLadder base={wild ? draft.wildShinyBase : draft.eggShinyBase} rise={wild ? draft.wildShinyRise : draft.eggShinyRise} best={wild ? draft.wildShinyMax : draft.eggShinyMax} on={wild ? draft.wildShinyRiseOn : draft.eggShinyRiseOn} />;
  }
  if ("estimate" in part) return <ShinyEstimate base={draft.wildShinyBase} rise={draft.wildShinyRise} best={draft.wildShinyMax} on={draft.wildShinyRiseOn} cap={draft.shinyCap} />;
  if ("reach" in part) {
    const r = RISES[part.reach];
    const base = draft[r.base];
    const best = draft[r.best];
    return (
      <NumberField
        key={`${base}-${best}`}
        label={`${w.reachedAfter} ${part.reach === "wild" ? w.gymsUnit : w.eggsUnit}`}
        value={reachOf(base, best, draft[r.rise])}
        min={1}
        max={part.reach === "wild" ? GYMS : 99}
        disabled={locked}
        onChange={(steps) => set(r.rise, (steps !== null && Number.isInteger(steps) && steps >= 1 ? riseFor(base, best, steps) : Number.NaN) as never)}
      />
    );
  }
  if ("odds" in part) return <OddsField label={settingText.labels[part.odds]} value={draft[part.odds] as number} disabled={locked} onChange={(raw) => set(part.odds, raw as never)} />;
  if ("num" in part) {
    const key = part.num;
    const meta = SETTING_META[key] as SettingMeta;
    if (meta.kind !== "number") return null;
    const value = draft[key] as number;
    return (
      <>
        <NumberField label={settingText.labels[key]} value={value} min={meta.min} max={meta.max} sign={part.sign} disabled={locked} onChange={(next) => set(key, (next ?? Number.NaN) as never)} />
      </>
    );
  }
  if ("toggle" in part)
    return <Switch aria-label={settingText.labels[part.toggle]} checked={draft[part.toggle] as boolean} onCheckedChange={(on) => set(part.toggle, on as never)} className="flex-none data-checked:bg-green" />;
  if ("chips" in part) return <Chips settingKey={part.chips} mark={part.mark} value={draft[part.chips] as string[]} onChange={(next) => set(part.chips, next as never)} />;
  if ("pick" in part) {
    const meta = SETTING_META[part.pick] as SettingMeta;
    if (meta.kind !== "choice") return null;
    return (
      <SelectField
        label={settingText.labels[part.pick]}
        value={draft[part.pick] as string}
        onChange={(next) => set(part.pick, next as never)}
        options={meta.options.map((option) => ({ value: option, label: settingText.options[option as keyof typeof settingText.options] ?? option }))}
        className="min-h-10 w-64 max-w-full justify-between"
      />
    );
  }
  if ("capRule" in part) {
    return (
      <SelectField
        label={settingText.labels[part.capRule]}
        value={draft[part.capRule]}
        onChange={(next) => {
          set("levelCaps", next === "custom" ? capsInForce(draft, levels) : DEFAULT_SETTINGS.levelCaps);
          set(part.capRule, next as LevelCapRule);
        }}
        options={SETTING_META[part.capRule].options.map((option) => ({ value: option, label: settingText.options[option] }))}
        className="min-h-10 w-64 max-w-full justify-between"
      />
    );
  }
  if ("caps" in part) {
    const custom = draft.levelCapRule === "custom";
    const caps = capsInForce(draft, levels);
    return (
      <span className="grid w-full grid-cols-6 gap-1.5 @min-[44rem]:grid-cols-12">
        {caps.map((cap, index) => (
          <label key={index} className="flex flex-col items-center gap-0.5 font-heading text-lg text-muted-foreground">
            {index + 1}
            <NumberField
              key={`${draft.levelCapRule}-${levels !== null}`}
              label={w.cap(index + 1)}
              value={cap}
              disabled={!custom}
              placeholder={custom ? undefined : "—"}
              min={1}
              max={100}
              width="w-full text-center"
              onChange={(next) => set(part.caps, caps.map((c, i) => (i === index ? (next ?? Number.NaN) : c)) as never)}
            />
          </label>
        ))}
      </span>
    );
  }
  if ("fights" in part) {
    const meta = SETTING_META[part.fights] as SettingMeta;
    if (meta.kind !== "fights") return null;
    const points = draft[part.fights] as number[];
    const totals = fightTotals(points);
    return (
      <span className="grid w-full grid-cols-2 gap-x-3 gap-y-2.5 @min-[44rem]:grid-cols-4">
        {points.map((value, index) => (
          <label key={index} className="flex min-w-0 flex-col gap-1">
            <span className="text-[0.8125rem] leading-tight text-subtle">
              {index + 1}. {settingText.fights[index]}
            </span>
            <span className="flex items-center gap-2">
              <NumberField
                label={`${index + 1}. ${settingText.fights[index]}`}
                value={value}
                min={0}
                max={meta.max}
                sign="+"
                onChange={(next) => set(part.fights, points.map((one, i) => (i === index ? (next ?? Number.NaN) : one)) as never)}
              />
              <span className="text-[0.8125rem] text-muted-foreground tabular-nums">{w.fightsTotal(Number.isNaN(totals[index]) ? "—" : figure(totals[index]!))}</span>
            </span>
          </label>
        ))}
      </span>
    );
  }
  if ("windows" in part) return <Windows value={draft[part.windows] as BstWindow[]} onChange={(next) => set(part.windows, next as never)} />;
  if ("rewards" in part) return <Rewards value={draft[part.rewards] as GymReward[]} items={items} onChange={(next) => set(part.rewards, next as never)} />;
  if ("fightRewards" in part) return <FightRewards value={draft[part.fightRewards] as RewardPart[][]} items={items} onChange={(next) => set(part.fightRewards, next as never)} />;
  if ("trainers" in part) return <Trainers value={draft[part.trainers] as string[]} onChange={(next) => set(part.trainers, next as never)} />;
  return null;
}

const groupClass = "m-0 font-heading text-[1.625rem] leading-none font-normal text-white sm:text-[1.75rem]";

const subheadingClass = "m-0 font-heading text-xl leading-none font-normal text-primary";

export function SettingsEditor({
  held,
  draft,
  setDraft,
  catalogue,
  liveGames,
  sectionClass,
  headingClass,
  absentNote,
  notice,
}: {
  held: AdminSettings;
  draft: SeriesSettings | null;
  setDraft: Dispatch<SetStateAction<SeriesSettings | null>>;
  catalogue: SeriesCatalogue;
  liveGames: boolean;
  sectionClass: string;
  headingClass: string;
  absentNote: string;
  notice: string | null;
}) {
  const [ticks, setTicks] = useState(0);
  const saved = held.held?.settings ?? null;
  const pending = settingChanges(saved, draft, catalogue.items).length;

  const set = (key: SettingKey, value: SeriesSettings[SettingKey]) => {
    setDraft((current) => {
      if (!current) return current;
      const next = { ...current, [key]: value };
      for (const r of Object.values(RISES)) {
        if (key !== r.base && key !== r.best) continue;
        const steps = reachOf(current[r.base], current[r.best], current[r.rise]);
        if (Number.isFinite(next[r.base]) && Number.isFinite(next[r.best]) && next[r.best] > next[r.base]) next[r.rise] = riseFor(next[r.base], next[r.best], steps);
      }
      return next;
    });
  };

  const rowView = (row: Row, draft: SeriesSettings) => {
    const keys = keysOf(row.parts);
    const diff = saved ? keys.filter((key) => !same(draft[key], saved[key]) && (key !== "levelCaps" || draft.levelCapRule === saved.levelCapRule)) : [];
    const applies = row.applies ? SETTING_META[row.applies].applies : "live";
    const off = row.dep !== undefined && !draft[row.dep];
    const inline = !row.block && row.parts.length <= 2 && !row.parts.some((part) => "pick" in part || "capRule" in part);
    const unplayable = settingsProblem(draft);
    const strongRow = keys.includes("strongFrom") || keys.includes("strongPerTeam");
    const windowsRow = keys.includes("windows") || keys.includes("catchMax");
    const rowOf = (problem: SettingsProblem) => (problem.kind === "reviveReward" ? keys.includes(problem.key) : problem.kind === "strongStarters" ? strongRow : windowsRow);
    const problem = !windowsUnderCap(draft.windows, draft.catchMax)
      ? windowsRow && w.overCap(draft.catchMax)
      : unplayable && rowOf(unplayable) && settingText.problem(unplayable);
    return (
      <div
        key={row.label}
        className={cn(
          "grid min-h-13 grid-cols-1 items-center gap-x-4 gap-y-2 py-2.5 pr-3.5",
          "pl-3.5",
          inline ? "grid-cols-[minmax(0,1fr)_auto]" : !row.block && "@min-[30rem]:grid-cols-[minmax(0,1fr)_auto]",
          diff.length > 0 && "bg-primary/10 shadow-[inset_4px_0_0_var(--primary)]",
        )}
      >
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className={cn("text-[0.9375rem] leading-snug font-bold text-white sm:text-base", off && "text-muted-foreground")}>
            {row.label}
            {applies !== "live" && <span className="ml-2 inline-block rounded-full bg-secondary px-2 py-0.5 align-middle text-[0.8125rem] text-chart-3">{settingText.applies[applies]}</span>}
          </span>
          {problem && <span className="text-[0.8125rem] font-bold text-destructive">{problem}</span>}
          {diff.length > 0 && saved && (
            <span className="flex items-center gap-0.5 text-[0.8125rem] font-bold text-primary">
              {t.was(diff.map((key) => brief(key, saved[key], saved)).join(", "))}
              {liveGames && diff.some(changesGames) && <span className="ml-1 rounded-full border border-warning px-2 text-xs font-bold text-warning">{t.changesGames}</span>}
              <button
                type="button"
                onClick={() => {
                  setDraft({ ...draft, ...Object.fromEntries([...diff, ...(diff.includes("levelCapRule") ? (["levelCaps"] as const) : [])].map((key) => [key, saved[key]])) });
                  setTicks((n) => n + 1);
                }}
                aria-label={t.undo}
                title={t.undo}
                className="grid size-7 cursor-pointer place-items-center rounded-md text-primary outline-none hover:bg-primary/20 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Undo2 aria-hidden="true" strokeWidth={2.5} className="size-4" />
              </button>
            </span>
          )}
        </span>
        <span className={cn("flex flex-wrap items-center gap-2 text-[0.9375rem] font-bold", inline ? "justify-end" : !row.block && "@min-[30rem]:justify-end")}>
          {row.parts.map((part, partIndex) => (
            <PartView key={partIndex} part={part} draft={draft} locked={off} items={catalogue.items} levels={catalogue.levels} set={set} />
          ))}
        </span>
      </div>
    );
  };

  return (
    <section aria-labelledby="series-settings" className={sectionClass}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="series-settings" className={headingClass}>
          {t.settings}
        </h2>
        {held.held && <span className="font-heading text-xl text-muted-foreground sm:text-[1.375rem]">v{held.held.version}</span>}
        {draft && (
          <span role="status" className={cn("min-w-0 font-heading text-[1.375rem] leading-none sm:text-2xl", pending ? "text-primary" : "text-muted-foreground")}>
            {pending ? t.changes(pending) : t.noChanges}
          </span>
        )}
      </div>
      {!draft && <span className="text-[0.8125rem] text-muted-foreground">{absentNote}</span>}
      {notice && <span className="text-[0.8125rem] font-bold text-warning">{notice}</span>}
      {draft && (
        <GameIconsProvider game={catalogue.game}>
        <div key={ticks} className="@container flex flex-col gap-6">
          {GROUPS.map((group) => (
            <section key={group.id} aria-labelledby={`settings-${group.id}`} className="flex flex-col gap-3">
              <h3 id={`settings-${group.id}`} className={groupClass}>
                {t.tabs[group.id]}
              </h3>
              {group.sections.map((section) => (
                <section key={section.title} aria-label={section.title} className="flex flex-col gap-1.5">
                  <h4 className={subheadingClass}>{section.title}</h4>
                  <div className="flex flex-col divide-y-2 divide-cell overflow-hidden rounded-xl border-3 bg-box">
                    {itemsOf(section.rows).map(({ parent, children }) => (
                      <div key={parent.label}>
                        {rowView(parent, draft)}
                        {children.length > 0 && children[0]!.dep !== undefined && draft[children[0]!.dep] && (
                          <div className="mx-3.5 mb-3 flex flex-col divide-y-2 divide-cell overflow-hidden rounded-lg border-2 border-cell-hi bg-ink/45">{children.map((row) => rowView(row, draft))}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </section>
          ))}
        </div>
        </GameIconsProvider>
      )}
      {held.history.length > 0 && (
        <details className="rounded-xl border-3 bg-box">
          <summary className="min-h-11 cursor-pointer list-inside px-3.5 py-2 font-heading text-xl text-subtle">{t.history}</summary>
          <ol className="m-0 flex list-none flex-col gap-1.5 px-3.5 pb-3 text-sm">
            {held.history.map((change) => (
              <li key={change.version}>
                <span className="font-bold text-white">{settingText.version(change.version)}</span>{" "}
                <span className="text-muted-foreground">
                  {new Date(change.changedAt).toLocaleString(locale)} {t.by(change.changedBy)}
                </span>
                {" · "}
                {change.version === 1 ? t.first : change.keys.map((key) => settingText.labels[key as SettingKey] ?? key).join(", ")}
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
