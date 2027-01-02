import type { DoneRule, ItemSpot, MapService, MapSpotKind, SpotAsks, SpotBattle } from "../../shared/map-items.js";
import { Z_CLOSED, Z_HIDDEN, Z_SHUT, Z_SHUT_MAPS, type ZPlace } from "../../shared/z-closed.js";
import { Z_LEGENDARIES } from "../../shared/z-legendaries.js";
import { Z_DONE, Z_PORTALS, Z_QUESTS, type ZQuest } from "../../shared/z-quests.js";
import { isPlace, Z_EXTRAS } from "../../shared/z-fixed.js";
import { Z_STORY, type ZScene } from "../../shared/z-story.js";
import { isInt, RubyObject } from "./export/marshal.js";

export type Command = { code: number; indent: number; params: unknown[] };

type Script = { at: number; text: string };

type Page = { commands: Command[]; scripts: Script[]; sprite: string; trigger: number; condition: Condition };

type Condition = { self: string | null; switches: number[]; variable: { id: number; value: number } | null };

export type Change = { at: number; self?: string; selfOff?: string; switchOn?: number; switchOff?: number; variable?: number; set?: number; add?: boolean };

export type RuleSource = "page" | "self" | "switch" | "variable" | "visited" | "none";

export type ObjectSpot = Omit<ItemSpot, "x" | "y" | "event"> & { source: RuleSource; openedBy: Opens[]; gone: Opens[] };

export type Opens = { switches: number[]; variable: { id: number; value: number } | null };

const SCRIPT = 355;
const SCRIPT_MORE = 655;
const CONDITION = 111;
const SCRIPT_CONDITION = 12;
const TEXT = 101;
const SWITCHES = 121;
const VARIABLES = 122;
const SELF_SWITCH = 123;
const CHANGE_MONEY = 125;
const CHANGE_ITEMS = 126;
const SHOP = 302;
const CALL_COMMON = 117;
const MISSIONS_BOARD = 51;
const RECIPES = 926;
const RESIDENTS = 111;
const ACTION = 0;
const NEST_SPRITE = "nidoIncursion";
const MATERIALS = /^(?:cajaMateriales\d*|guijarros)$/;
const NOT_PEOPLE = /^(?:objeto|objetoMT|megapiedra|golperoca|guijarros|cajaMateriales\d*|arbolito|nidoIncursion|flecha|libro|lenteVerdad|baya.*|\d+)$/;

const TRAINER_BATTLE = /\bpbTrainerBattle\(\s*PBTrainers::(\w+)\s*,\s*"((?:[^"\\]|\\.)*)"\s*,\s*_I\("(?:[^"\\]|\\.)*"\)\s*(?:,\s*(?:true|false)\s*,\s*(\d+))?/g;
const CREATED_TRAINER = /\bcreateTrainer\(\s*[\w:]+\s*,\s*"((?:[^"\\]|\\.)*)"/g;
const CUSTOM_BATTLE = /\bcustomTrainerBattle\(/;
const TRADE_EXPERT = /\btradeExpert\(/;
const REMOVE_LEAD = /\bpbRemovePokemonAt\(/;
const ADD_POKEMON = /\bpb(?:AddPokemon|AddToParty)(?:Silent)?\(/;
const PARTY_SPECIES = /\$Trainer\.(?:pokemonParty|party)\[\d\]\.species\s*==\s*PBSpecies::(\w+)/g;
const HAS_TYPE = /\bpbHasType\?\(\s*(?:PBTypes::|:)(\w+)\s*\)/g;
const FORM_CHANGE = /\.form\s*=/;
const UNNAMED: ReadonlySet<MapSpotKind> = new Set(["trainer", "questItem", "door", "encounter", "boss", "money"]);
const HARVEST = /^(?:golperoca|arbolito)$/;
const WILD_BATTLE = /\bpbWildBattle\(\s*(?:PBSpecies::|:)(\w+)/;
const Z_BOSS = "AURETOSK";
const CANDIES = /\$PokemonBag\.pbStoreItem\(\s*:RARECANDY\b/;
const BOSS_FIGHT = /\bpbBossFight\(/;
const GIVES_ITEM = /\b(?:pbItemBall|pbReceiveItem)\(/;
const ITEM_COUNT = /\$PokemonBag\.pbQuantity\(\s*PBItems::(\w+)\s*\)\s*(>=?)\s*(\d+)/g;
const TAKES_ITEM = /\$PokemonBag\.pbDeleteItem\(\s*(?::|PBItems::)(\w+)/g;
const CAUGHT = /\$Trainer\.pokedexOwned(?:\(\))?\s*>=\s*(\d+)/;
const STORES_ITEM = /\$PokemonBag\.pbStoreItem\(/;
const SEALED_DOOR = /\$PokemonBag\.pbDeleteItem\(\s*(?::|PBItems::)LLAVEMERCURICA\b/;
const RIDDLES = /\bpbTrainerBattle\(\s*PBTrainers::REYACERTIJOS\b/;
const TAKES = /\$PokemonBag\.pbDeleteItem\(/;
const ACTS = /\b(?:pbTrainerBattle|customTrainerBattle|tradeExpert|pbBossFight)\(|\$PokemonBag\.pbStoreItem\(/;
const BLACKJACK = /\bBlackjack\b/;
const MART = /\bpbPokemonMart\(/;
const SERVICES: readonly [MapService, RegExp][] = [
  ["relearner", /\bpbRelearnMoveScreen\(/],
  ["abilities", /\bpbChangeAbility\b/],
  ["dayCare", /\bpbDayCare(?:Deposit|Withdraw|GenerateEgg)\b/],
];
const SET_SELF = /\bpbSetSelfSwitch\(\s*(@event_id|\d+)\s*,\s*"([A-Z])"\s*,\s*true\s*\)/g;
const SET_SWITCH = /\$game_switches\[(\d+)\]\s*=\s*true\b/g;
const UNKNOWN = "???";
const SPEAKER = /^(?:\\c\[\d+\])?<b>([^<:]{1,30}):<\/b>/;

function objectOf(value: unknown): RubyObject | null {
  return value instanceof RubyObject ? value : null;
}

function commandsOf(page: RubyObject): Command[] {
  const list = page.get("list");
  if (!Array.isArray(list)) return [];
  return list.flatMap((value) => {
    const held = objectOf(value);
    const code = held?.get("code");
    const indent = held?.get("indent");
    const params = held?.get("parameters");
    if (!held || !isInt(code)) return [];
    return [{ code, indent: isInt(indent) ? indent : 0, params: Array.isArray(params) ? params : [] }];
  });
}

function scriptsOf(commands: Command[]): Script[] {
  const out: Script[] = [];
  let open: Script | null = null;
  commands.forEach((command, at) => {
    const first = command.params[0];
    if (command.code === SCRIPT_MORE && open && typeof first === "string") {
      open.text += `\n${first}`;
      return;
    }
    open = null;
    if (command.code === SCRIPT && typeof first === "string") {
      open = { at, text: first };
      out.push(open);
    } else if (command.code === CONDITION && first === SCRIPT_CONDITION && typeof command.params[1] === "string") {
      out.push({ at, text: command.params[1] });
    }
  });
  return out;
}

function conditionOf(page: RubyObject, map: number, event: number): Condition {
  const held = objectOf(page.get("condition"));
  const on = (name: string) => held?.get(name) === true;
  const self = held?.get("self_switch_ch");
  const switches = [on("switch1_valid") ? held?.get("switch1_id") : null, on("switch2_valid") ? held?.get("switch2_id") : null].filter(isInt);
  const id = held?.get("variable_id");
  const value = held?.get("variable_value");
  return {
    self: on("self_switch_valid") && typeof self === "string" ? `${map}:${event}:${self}` : null,
    switches,
    variable: on("variable_valid") && isInt(id) && isInt(value) ? { id, value } : null,
  };
}

export function pagesOf(event: RubyObject, map: number, id: number): Page[] {
  const pages = event.get("pages");
  if (!Array.isArray(pages)) return [];
  return pages.flatMap((value) => {
    const page = objectOf(value);
    if (!page) return [];
    const commands = commandsOf(page);
    const sprite = objectOf(page.get("graphic"))?.get("character_name");
    const trigger = page.get("trigger");
    return [{ commands, scripts: scriptsOf(commands), sprite: typeof sprite === "string" ? sprite : "", trigger: isInt(trigger) ? trigger : ACTION, condition: conditionOf(page, map, id) }];
  });
}

export function changesIn(commands: Command[], map: number, event: number): Change[] {
  const out: Change[] = [];
  for (let at = 0; at < commands.length; at += 1) {
    const { code, params } = commands[at]!;
    const [a, b, c, d, e] = params;
    if (code === SELF_SWITCH && typeof a === "string") out.push(b === 0 ? { at, self: `${map}:${event}:${a}` } : { at, selfOff: `${map}:${event}:${a}` });
    else if (code === SWITCHES && isInt(a) && isInt(b)) for (let id = a; id <= b; id += 1) out.push(c === 0 ? { at, switchOn: id } : { at, switchOff: id });
    else if (code === VARIABLES && isInt(a) && isInt(b)) {
      for (let id = a; id <= b; id += 1) out.push(c === 0 && d === 0 && isInt(e) ? { at, variable: id, set: e } : { at, variable: id, add: true });
    } else if ((code === SCRIPT || code === SCRIPT_MORE) && typeof a === "string") {
      for (const found of a.matchAll(SET_SELF)) out.push({ at, self: `${map}:${found[1] === "@event_id" ? event : Number(found[1])}:${found[2]}` });
      for (const found of a.matchAll(SET_SWITCH)) out.push({ at, switchOn: Number(found[1]) });
    }
  }
  return out;
}

function ruleOf(pages: Page[], pageAt: number, at: number, map: number, event: number): { done: DoneRule | null; source: RuleSource } {
  const commands = pages[pageAt]!.commands;
  const all = changesIn(commands, map, event);
  const reset = new Set(all.flatMap((change) => (change.selfOff ? [change.selfOff] : change.switchOff !== undefined ? [`s${change.switchOff}`] : change.set === 0 ? [`v${change.variable}`] : [])));
  const changes = all.filter((change) => !(change.self && reset.has(change.self)) && !(change.switchOn !== undefined && reset.has(`s${change.switchOn}`)) && !(change.variable !== undefined && reset.has(`v${change.variable}`)));
  const selves = new Set(changes.flatMap((change) => (change.self ? [change.self] : [])));
  const switches = new Set(changes.flatMap((change) => (change.switchOn !== undefined ? [change.switchOn] : [])));
  const variables = new Set(changes.flatMap((change) => (change.variable !== undefined ? [change.variable] : [])));
  for (const later of pages.slice(pageAt + 1)) {
    const { condition } = later;
    if (condition.self && selves.has(condition.self)) return { done: { self: condition.self }, source: "page" };
    const id = condition.switches.find((held) => switches.has(held));
    if (id !== undefined) return { done: { switch: id }, source: "page" };
    if (condition.variable && variables.has(condition.variable.id)) return { done: { variable: condition.variable.id, value: condition.variable.value }, source: "page" };
  }
  const after = changes.filter((change) => change.at >= at);
  const self = after.find((change) => change.self)?.self ?? changes.filter((change) => change.self && change.at < at).at(-1)?.self;
  if (self) return { done: { self }, source: "self" };
  const on = after.find((change) => change.switchOn !== undefined)?.switchOn;
  if (on !== undefined) return { done: { switch: on }, source: "switch" };
  const set = after.find((change) => change.set !== undefined && change.set > 0);
  if (set?.variable !== undefined && set.set !== undefined) return { done: { variable: set.variable, value: set.set }, source: "variable" };
  return { done: null, source: "none" };
}

function unquote(text: string): string {
  return text.replace(/\\(.)/g, "$1").trim();
}

function speakerOf(page: Page): string | undefined {
  for (const command of page.commands) {
    const first = command.params[0];
    if (command.code !== TEXT || typeof first !== "string") continue;
    const found = SPEAKER.exec(first);
    if (found) return found[1]!.trim();
  }
  return undefined;
}

function speaksOf(pages: Page[], pattern: RegExp): boolean {
  return pages.some((page) => page.commands.some(({ code, params }) => code === TEXT && typeof params[0] === "string" && pattern.test(params[0])));
}

function distinct<T>(values: T[], key: (value: T) => string): T[] {
  return [...new Map(values.map((value) => [key(value), value])).values()];
}

type Found = { kind: MapSpotKind; pageAt: number; at: number; repeatable?: boolean; label?: string; asks?: SpotAsks; service?: MapService; free?: boolean; amount?: number; battles?: SpotBattle[]; rewardAt?: number; opensFrom?: number };

function firstScript(pages: Page[], pattern: RegExp): { pageAt: number; at: number } | null {
  for (const [pageAt, page] of pages.entries()) {
    const script = page.scripts.find((held) => pattern.test(held.text));
    if (script) return { pageAt, at: script.at };
  }
  return null;
}

function firstCommand(pages: Page[], test: (command: Command) => boolean): { pageAt: number; at: number } | null {
  for (const [pageAt, page] of pages.entries()) {
    const at = page.commands.findIndex(test);
    if (at >= 0) return { pageAt, at };
  }
  return null;
}

function speciesAsked(text: string): { id: string; name: string }[] {
  return distinct(
    [...text.matchAll(PARTY_SPECIES)].map((found) => ({ id: found[1]!, name: found[1]! })),
    (held) => held.id,
  );
}

function itemsAsked(text: string): { id: string; name: string; count: number }[] {
  const taken = new Set([...text.matchAll(TAKES_ITEM)].map((held) => held[1]!));
  return distinct(
    [...text.matchAll(ITEM_COUNT)].flatMap((held) => {
      const id = held[1]!;
      const count = Number(held[3]) + (held[2] === ">" ? 1 : 0);
      return taken.has(id) && count > 0 ? [{ id, name: id, count }] : [];
    }),
    (held) => held.id,
  );
}

function switchesSet(page: Page): Set<number> {
  return new Set(changesIn(page.commands, 0, 0).flatMap((change) => (change.switchOn !== undefined ? [change.switchOn] : [])));
}

function rewards(page: Page): boolean {
  return page.scripts.some((script) => GIVES_ITEM.test(script.text) || ADD_POKEMON.test(script.text)) || page.commands.some((command) => command.code === CHANGE_ITEMS && command.params[1] === 0);
}

function jobOf(pages: Page[]): Found | null {
  const first = pages[0];
  if (!first || first.sprite === "" || NOT_PEOPLE.test(first.sprite)) return null;
  if (first.condition.switches.length || first.condition.variable || first.condition.self || rewards(first)) return null;
  const accepted = switchesSet(first);
  if (!accepted.size) return null;
  const own = new Set(pages.flatMap((page) => [...switchesSet(page)]));
  const rewardAt = pages.findIndex((page, at) => at > 0 && rewards(page) && page.condition.switches.some((id) => !own.has(id)));
  if (rewardAt < 0) return null;
  const at = first.commands.findIndex((command) => command.code === SWITCHES && accepted.has(command.params[0] as number));
  return { kind: "mission", pageAt: 0, at: Math.max(at, 0), rewardAt };
}

function residentOf(pages: Page[], all: string): Found | null {
  const moves = firstCommand(pages, (command) => command.code === VARIABLES && command.params[0] === RESIDENTS && command.params[2] === 1);
  if (!moves) return null;
  const items = itemsAsked(all);
  return { kind: "mission", pageAt: 0, at: 0, rewardAt: moves.pageAt, ...(items.length ? { asks: { items } } : {}) };
}

function encounterOf(pages: Page[]): Found | null {
  const boss = firstScript(pages, BOSS_FIGHT);
  if (boss) return pages[boss.pageAt]!.sprite === "" && pages[boss.pageAt]!.trigger === ACTION ? null : { kind: "boss", ...boss };
  const wild = firstScript(pages, WILD_BATTLE);
  if (!wild || pages[wild.pageAt]!.trigger !== ACTION) return null;
  const species = WILD_BATTLE.exec(pages[wild.pageAt]!.scripts.find((script) => script.at === wild.at)!.text)![1]!;
  if (species === Z_BOSS) return { kind: "boss", ...wild };
  const free = Z_LEGENDARIES.has(species);
  return free || pages.length > 1 ? { kind: "encounter", ...wild, ...(free ? { free } : {}) } : null;
}

function questItemOf(pages: Page[]): Found | null {
  const item = firstScript(pages, GIVES_ITEM);
  if (!item) return null;
  const page = pages[item.pageAt]!;
  return page.trigger === ACTION && !HARVEST.test(page.sprite) ? { kind: "questItem", ...item } : null;
}

function moneyOf(pages: Page[]): Found | null {
  if (pages.some((page) => page.sprite !== "") || pages[0]?.trigger !== ACTION) return null;
  const gain = firstCommand(pages, ({ code, params }) => code === CHANGE_MONEY && params[0] === 0 && params[1] === 0 && isInt(params[2]) && params[2] > 0);
  return gain ? { kind: "money", ...gain, amount: pages[gain.pageAt]!.commands[gain.at]!.params[2] as number } : null;
}

function doorOf(pages: Page[], all: string): Found | null {
  const opened = firstScript(pages, SEALED_DOOR);
  return opened && pages.every((page) => page.sprite === "") ? { kind: "door", ...opened, asks: { items: itemsAsked(all) } } : null;
}

function found(pages: Page[]): Found | null {
  const all = pages.flatMap((page) => page.scripts.map((script) => script.text)).join("\n");
  const trainer = firstScript(pages, /\bpbTrainerBattle\(|\bcustomTrainerBattle\(/);
  if (trainer) {
    const battles = distinct(
      [...all.matchAll(TRAINER_BATTLE)].map((held) => ({ type: held[1]!, name: unquote(held[2]!), party: Number(held[3] ?? 0) })),
      (held) => `${held.type}|${held.name}|${held.party}`,
    );
    if (RIDDLES.test(all)) return { kind: "riddle", ...trainer, battles, opensFrom: 0 };
    const created = CUSTOM_BATTLE.test(all) ? [...all.matchAll(CREATED_TRAINER)].map((held) => unquote(held[1]!)) : [];
    const names = distinct([...battles.map((held) => held.name), ...created], (name) => name);
    return { kind: "trainer", ...trainer, label: names.slice(0, 3).join(" / ") || undefined, ...(battles.length ? { battles } : {}) };
  }
  const prodigy = firstScript(pages, TRADE_EXPERT);
  if (prodigy) return { kind: "prodigy", ...prodigy, asks: { any: true } };
  if (REMOVE_LEAD.test(all) && ADD_POKEMON.test(all)) {
    const trade = firstScript(pages, REMOVE_LEAD)!;
    const species = speciesAsked(all);
    return { kind: "trade", ...trade, asks: species.length ? { species } : { any: true } };
  }
  const types = distinct([...all.matchAll(HAS_TYPE)].map((held) => held[1]!), (type) => type);
  const shown = speciesAsked(all);
  if ((types.length || shown.length) && !FORM_CHANGE.test(all)) {
    const mission = firstScript(pages, /\bpbHasType\?|\.species\s*==\s*PBSpecies::/)!;
    return { kind: "mission", ...mission, asks: { ...(types.length ? { types } : {}), ...(shown.length ? { species: shown } : {}) } };
  }
  const job = jobOf(pages);
  if (job) return job;
  const gift = firstScript(pages, ADD_POKEMON);
  if (gift) return { kind: "giftPokemon", ...gift };
  if (MATERIALS.test(pages[0]?.sprite ?? "")) {
    const materials = firstScript(pages.slice(0, 1), GIVES_ITEM);
    if (materials) return { kind: "materials", ...materials };
  }
  const recipe = firstCommand(pages, (command) => command.code === VARIABLES && command.params[0] === RECIPES && command.params[2] === 1);
  if (recipe) return { kind: "recipe", ...recipe };
  if (pages.some((page) => page.sprite === NEST_SPRITE)) {
    const nest = firstScript(pages, BOSS_FIGHT) ?? firstScript(pages, GIVES_ITEM);
    if (nest) return { kind: "nest", ...nest };
  }
  const person = pages.some((page) => page.sprite !== "" && !NOT_PEOPLE.test(page.sprite));
  const service = SERVICES.some(([, pattern]) => pattern.test(all));
  const caught = person ? firstScript(pages, CAUGHT) : null;
  if (caught && (GIVES_ITEM.test(all) || STORES_ITEM.test(all))) {
    return { kind: "mission", ...caught, asks: { caught: Number(CAUGHT.exec(all)![1]) } };
  }
  const items = person && !service && GIVES_ITEM.test(all) ? itemsAsked(all) : [];
  if (items.length) {
    const mission = firstScript(pages, TAKES)!;
    return { kind: "mission", ...mission, asks: { items } };
  }
  if (person) {
    const item = firstScript(pages, GIVES_ITEM) ?? firstScript(pages, STORES_ITEM) ?? firstCommand(pages, (command) => command.code === CHANGE_ITEMS && command.params[1] === 0);
    if (item) return { kind: "giftItem", ...item, ...(speaksOf(pages, BLACKJACK) ? { label: "Blackjack" } : {}) };
  }
  const mart = firstScript(pages, MART) ?? firstCommand(pages, (command) => command.code === SHOP);
  if (mart) return { kind: "mart", ...mart, repeatable: true };
  for (const [service, pattern] of SERVICES) {
    const held = firstScript(pages, pattern);
    if (held) return { kind: "service", ...held, service, repeatable: true };
  }
  const board = firstCommand(pages, (command) => command.code === CALL_COMMON && command.params[0] === MISSIONS_BOARD);
  if (board) return { kind: "service", ...board, service: "missions", repeatable: true };
  const candies = firstScript(pages, CANDIES);
  if (candies) return { kind: "service", ...candies, service: "candies", repeatable: true };
  return encounterOf(pages) ?? questItemOf(pages) ?? residentOf(pages, all) ?? doorOf(pages, all) ?? moneyOf(pages);
}

function questGone(pages: Page[]): Opens[] {
  const own = new Set(pages.flatMap((page) => [...switchesSet(page)]));
  return pages.slice(1).flatMap((page) => {
    const { self, switches, variable } = page.condition;
    const empty = page.sprite === "" && page.commands.every((command) => command.code === 0);
    return empty && !self && (switches.length || variable) && !switches.some((id) => own.has(id)) ? [{ switches, variable }] : [];
  });
}

function questSpot(pages: Page[], quest: ZQuest): ObjectSpot | null {
  const first = pages[0];
  if (!first) return null;
  const state = { done: quest.done, source: "switch" as const, openedBy: [quest.after ?? opensOf(first)], gone: questGone(pages) };
  const held = found(pages);
  if (held?.battles) return { kind: held.kind, ...(held.label ? { label: held.label } : {}), battles: held.battles, ...state };
  const label = quest.label ?? speakerOf(first) ?? pages.map(speakerOf).find((name) => name !== undefined);
  const items = itemsAsked(pages.flatMap((page) => page.scripts.map((script) => script.text)).join("\n"));
  const asks = quest.asks ?? (items.length ? { items } : undefined);
  return { kind: "mission", ...(label ? { label } : {}), ...(asks ? { asks } : {}), ...state };
}

function storySpot(pages: Page[], scene: ZScene): ObjectSpot | null {
  if (!pages.length) return null;
  const label = pages.map(speakerOf).find((name) => name !== undefined && name !== UNKNOWN);
  return { kind: "story", ...(label ? { label } : {}), done: scene.done, source: "self" in scene.done ? "self" : "switch" in scene.done ? "switch" : "variable", openedBy: [scene.after ?? { switches: [], variable: null }], gone: [] };
}

export function objectOfEvent(pages: Page[], map: number, event: number): ObjectSpot | null {
  const scene = Z_STORY.find((one) => one.map === map && one.event === event);
  if (scene) return storySpot(pages, scene);
  const quest = Z_QUESTS.find((one) => one.map === map && one.event === event);
  if (quest) return questSpot(pages, quest);
  const portal = Z_PORTALS.find((one) => one.map === map && one.event === event);
  if (portal) return pages[0] ? { kind: "portal", label: portal.label, asks: portal.asks, done: { visited: portal.to }, source: "visited", openedBy: [opensOf(pages[0])], gone: [] } : null;
  const held = found(pages);
  if (!held) return null;
  const known = Z_DONE.find((one) => one.map === map && one.events.includes(event));
  const rule = known
    ? { done: known.done, source: "self" in known.done ? ("self" as const) : ("switch" as const) }
    : held.repeatable
      ? { done: null, source: "none" as const }
      : held.rewardAt !== undefined
        ? ruleOf(pages, held.rewardAt, 0, map, event)
        : ruleOf(pages, held.pageAt, held.at, map, event);
  const label = held.label ?? (UNNAMED.has(held.kind) ? undefined : speakerOf(pages[held.pageAt]!) ?? (held.rewardAt !== undefined ? speakerOf(pages[held.rewardAt]!) : undefined));
  return {
    kind: held.kind,
    ...(label ? { label } : {}),
    ...(held.asks ? { asks: held.asks } : {}),
    ...(held.service ? { service: held.service } : {}),
    ...(held.free || (held.kind === "encounter" && isPlace(Z_EXTRAS, map, event)) ? { free: true } : {}),
    ...(held.amount ? { amount: held.amount } : {}),
    ...(held.battles ? { battles: held.battles } : {}),
    done: rule.done,
    source: rule.source,
    openedBy: openedBy(pages, held.opensFrom ?? held.pageAt, rule.done, map, event),
    gone: held.repeatable ? [] : goneOf(pages, held.pageAt, rule.done, map, event),
  };
}

export function opensOf(page: Page): Opens {
  return { switches: page.condition.switches, variable: page.condition.variable };
}

function makesDone(page: Page, done: DoneRule, map: number, event: number): boolean {
  const changes = changesIn(page.commands, map, event);
  if ("visited" in done) return false;
  if ("self" in done) return changes.some((change) => change.self === done.self);
  if ("switch" in done) return changes.some((change) => change.switchOn === done.switch);
  return changes.some((change) => change.variable === done.variable);
}

function startAt(pages: Page[], pageAt: number): number {
  const { switches, variable, self } = pages[pageAt]!.condition;
  if (self || variable || switches.length !== 1) return pageAt;
  const before = pages.findIndex((page, at) => at < pageAt && page.trigger === ACTION && switchesSet(page).has(switches[0]!));
  return before < 0 ? pageAt : startAt(pages, before);
}

export function openedBy(pages: Page[], pageAt: number, done: DoneRule | null, map: number, event: number): Opens[] {
  const alike = done ? pages.flatMap((page, at) => (at !== pageAt && !page.condition.self && makesDone(page, done, map, event) ? [opensOf(page)] : [])) : [];
  return [opensOf(pages[startAt(pages, pageAt)]!), ...alike];
}

function acts(page: Page): boolean {
  return rewards(page) || page.scripts.some((script) => ACTS.test(script.text)) || page.commands.some((command) => command.code === VARIABLES && command.params[0] === RECIPES);
}

export function goneOf(pages: Page[], pageAt: number, done: DoneRule | null, map: number, event: number): Opens[] {
  const last = pages.findLastIndex((page, at) => at === pageAt || acts(page) || (done !== null && makesDone(page, done, map, event)));
  return pages.flatMap((page, at) => {
    if (at <= pageAt) return [];
    const empty = page.sprite === "" && page.commands.every((command) => command.code === 0);
    const { self, switches, variable } = page.condition;
    return (empty || at > last) && !self && (switches.length || variable) ? [{ switches, variable }] : [];
  });
}

function placed(places: readonly ZPlace[], map: number, event: number): boolean {
  return places.some(([held, id]) => held === map && id === event);
}

export function zShut(pages: Page[], map: number, event: number): boolean {
  if (Z_SHUT_MAPS.includes(map) || placed(Z_CLOSED, map, event) || placed(Z_HIDDEN, map, event)) return true;
  const live = pages.filter((page) => page.commands.length > 1);
  return Object.entries(Z_SHUT).some(([id, places]) => placed(places, map, event) && live.every((page) => page.condition.switches.includes(Number(id))));
}

export function itemRuleOf(pages: Page[], map: number, event: number): { done: DoneRule | null; source: RuleSource } {
  const ball = firstScript(pages.slice(0, 1), /\bpbItemBall\b/);
  return ball ? ruleOf(pages, ball.pageAt, ball.at, map, event) : { done: null, source: "none" };
}
