export const SHOWDOWN_GENS = [6, 7, 8, 9] as const;

export type ShowdownGen = (typeof SHOWDOWN_GENS)[number];

export const SHOWDOWN_GAME_TYPES = ["singles", "doubles"] as const;

export type ShowdownGameType = (typeof SHOWDOWN_GAME_TYPES)[number];

export const SHOWDOWN_CLAUSES = ["species", "sleep", "ohko", "evasion", "endless"] as const;

export type ShowdownClause = (typeof SHOWDOWN_CLAUSES)[number];

export const CLAUSE_RULES: Readonly<Record<ShowdownClause, string>> = {
  species: "Species Clause",
  sleep: "Sleep Clause Mod",
  ohko: "OHKO Clause",
  evasion: "Evasion Moves Clause",
  endless: "Endless Battle Clause",
};

export const SHOWDOWN_GIMMICKS = ["mega", "zMove", "dynamax", "tera"] as const;

export type ShowdownGimmick = (typeof SHOWDOWN_GIMMICKS)[number];

export const GIMMICK_GENS: Readonly<Record<ShowdownGimmick, readonly ShowdownGen[]>> = { mega: [6, 7], zMove: [7], dynamax: [8], tera: [9] };

export const GIMMICK_RULES: Readonly<Record<Exclude<ShowdownGimmick, "mega">, string>> = { zMove: "Z-Move Clause", dynamax: "Dynamax Clause", tera: "Terastal Clause" };

export const MEGA_BAN_RULE = "Mega Clause";

export const megaAbilityLine = (ability: string) => `Pokeball: ${ability}`;

export const megaAbilityOf = (set: { pokeball?: string }) => set.pokeball ?? "";

export const SHOWDOWN_TEAM = 6;

export const leastBrought = (gameType: ShowdownGameType) => (gameType === "doubles" ? 2 : 1);

export type SeriesShowdown = {
  gen: ShowdownGen;
  gameType: ShowdownGameType;
  brought: number | null;
  clauses: Record<ShowdownClause, boolean>;
  gimmicks: Record<ShowdownGimmick, boolean>;
};

export const DEFAULT_SHOWDOWN: SeriesShowdown = {
  gen: 9,
  gameType: "singles",
  brought: null,
  clauses: { species: true, sleep: true, ohko: true, evasion: true, endless: false },
  gimmicks: { mega: true, zMove: true, dynamax: true, tera: false },
};

export type ShowdownMode = "open" | "closed";

export const SHOWDOWN_GAME_KINDS = ["closed", "open", "cup", "cupOpen"] as const;

export type ShowdownGameKind = (typeof SHOWDOWN_GAME_KINDS)[number];

export type ShowdownKind = ShowdownGameKind | "friendly";

export const cupKindOf = (mode: ShowdownMode): ShowdownGameKind => (mode === "open" ? "cupOpen" : "cup");

export const SHOWDOWN_SECTION = "Enbraile";

export const SHOWDOWN_OPEN_RULE = "Force Open Team Sheets";

export const SHOWDOWN_FRIENDLY_MOST = 8;

const KIND_NAMES: Readonly<Record<ShowdownKind, string>> = { closed: "Liga", open: "Liga abierta", cup: "Copa", cupOpen: "Copa abierta", friendly: "Amistoso" };

export const gimmickApplies = (gimmick: ShowdownGimmick, gen: ShowdownGen) => GIMMICK_GENS[gimmick].includes(gen);

export function megaBanned(showdown: SeriesShowdown): boolean {
  return gimmickApplies("mega", showdown.gen) && !showdown.gimmicks.mega;
}

export const showdownMod = (showdown: SeriesShowdown) => `gen${showdown.gen}`;

export const showdownBase = (showdown: SeriesShowdown) => `[Gen ${showdown.gen}] ${showdown.gameType === "doubles" ? "Doubles " : ""}Custom Game`;

export function showdownClauses(showdown: SeriesShowdown): string[] {
  const gimmicks = (["zMove", "dynamax", "tera"] as const).filter((gimmick) => gimmickApplies(gimmick, showdown.gen) && !showdown.gimmicks[gimmick]);
  return [...SHOWDOWN_CLAUSES.filter((clause) => showdown.clauses[clause]).map((clause) => CLAUSE_RULES[clause]), ...gimmicks.map((gimmick) => GIMMICK_RULES[gimmick])];
}

const pickedRule = (size: number) => `Picked Team Size = ${size}`;

export function leagueRules(showdown: SeriesShowdown): string[] {
  return [showdownBase(showdown), ...showdownClauses(showdown), ...(showdown.brought === null ? [] : [pickedRule(showdown.brought)])];
}

export function cupShowdown(showdown: SeriesShowdown, brought: number): SeriesShowdown {
  return { ...showdown, brought: Math.max(leastBrought(showdown.gameType), Math.min(brought, SHOWDOWN_TEAM)) };
}

export function showdownFormatName(seriesNumber: number, showdown: SeriesShowdown, kind: ShowdownKind): string {
  return `[Gen ${showdown.gen}] Serie ${seriesNumber} ${KIND_NAMES[kind]}${showdown.gameType === "doubles" ? " (Doubles)" : ""}`;
}

export type ShowdownFormatEntry = { name: string; section: string; mod: string; gameType: ShowdownGameType; ruleset: string[]; megaBanned: boolean };

export function seriesFormats(seriesNumber: number, showdown: SeriesShowdown, cupBrought: number | null): ShowdownFormatEntry[] {
  const closed = leagueRules(showdown);
  const open = [...closed, SHOWDOWN_OPEN_RULE];
  const friendly = [...open.filter((rule) => !rule.startsWith("Picked Team Size")), `!! Max Team Size = ${SHOWDOWN_FRIENDLY_MOST}`, pickedRule(showdown.brought ?? SHOWDOWN_TEAM)];
  const entry = (kind: ShowdownKind, ruleset: string[]): ShowdownFormatEntry => ({
    name: showdownFormatName(seriesNumber, showdown, kind),
    section: SHOWDOWN_SECTION,
    mod: showdownMod(showdown),
    gameType: showdown.gameType,
    ruleset,
    megaBanned: megaBanned(showdown),
  });
  const cup = cupBrought === null ? null : leagueRules(cupShowdown(showdown, cupBrought));
  return [entry("closed", closed), entry("open", open), ...(cup ? [entry("cup", cup), entry("cupOpen", [...cup, SHOWDOWN_OPEN_RULE])] : []), entry("friendly", friendly)];
}

export function broughtOf(showdown: SeriesShowdown, six: number): number {
  return showdown.brought === null ? six : Math.min(six, showdown.brought);
}

export const SHOWDOWN_SERVER_ID = "enbraile";

export const SHOWDOWN_KEY_ALGORITHM = "RSA-SHA256";

export const SHOWDOWN_KEY_ID = "1";

const NAME_LENGTH = 18;

export function toID(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function showdownName(name: string): string {
  return name.replace(/[|,;]+/g, "").trim().slice(0, NAME_LENGTH).trim();
}

export function showdownBattleRoom(matchId: string, game: number, seriesNumber: number, showdown: SeriesShowdown, kind: ShowdownGameKind): string {
  return `battle-${toID(showdownFormatName(seriesNumber, showdown, kind))}-${toID(matchId)}g${game}`;
}

export const SITE_ROOM = /^battle-gen[0-9]serie([0-9]+)(?:liga|copa)(?:abierta)?(?:doubles)?-([a-z0-9]+)g([0-9]+)$/;

export const SHOWDOWN_SETTINGS = {
  modchat: /^(off|autoconfirmed|trusted|[+%@*#~])$/,
  slowchat: /^(off|[0-9]{1,2})$/,
  capsfilter: /^(on|off)$/,
  stretchfilter: /^(on|off)$/,
  emojifilter: /^(on|off)$/,
  linkfilter: /^(on|off)$/,
} as const;

export type ShowdownSetting = keyof typeof SHOWDOWN_SETTINGS;

export const SHOWDOWN_REASON_MOST = 600;

export const SHOWDOWN_ANNOUNCE_MOST = 1000;
