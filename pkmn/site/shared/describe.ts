import { Dex, type Species } from "@pkmn/dex";
import { Icons, Sprites } from "@pkmn/img";
import { damageTaken } from "./chart.js";
import { packPc, STATS, tmLabel, TYPES, typeName, type Ability, type BagItem, type BagTm, type Learnable, type Mon, type MoveInfo, type Named, type Nature, type OtherForm, type PcView, type SheetIcon, type StatID, type StatLine } from "./mon.js";
import { BERRY_POCKET, fightItems, setasOf } from "./items.js";
import type { SearchHolder, SearchPage } from "./search.js";
import type { FaintedPokemon, Sheet, SheetPokemon, SheetTm, Snapshot } from "./snapshot.js";
import { dexDesc, dexName, type DexKind } from "./dex-text.js";
import { messages } from "./i18n.js";
import { standingOf } from "./dex.js";
import type { StrongLimit } from "./league.js";
import { MEGA_STONES } from "./mega-stones.js";

const gen = Dex.forGen(9);

const HAND_LABELS = messages<Record<string, string>>({
  en: { tinymushroom: "Mini Seta (Tiny Mushroom)" },
  es: { tinymushroom: "Mini Seta" },
});

function named(kind: DexKind | null, id: string, entry: { exists: boolean; id: string; name: string }): Named {
  if (entry.exists) return { id, name: kind ? dexName(kind, entry.id, entry.name) : entry.name, known: true, marked: false };
  const label = HAND_LABELS[id];
  return { id, name: label ?? id, known: false, marked: label === undefined };
}

const dexId = (id: string) => id.toLowerCase().replace(/[^a-z0-9]+/g, "");

function relabel<T extends Named>(kind: DexKind, n: T): T {
  if (!n.known) return HAND_LABELS[n.id] ? { ...n, name: HAND_LABELS[n.id] } : n;
  return { ...n, name: dexName(kind, dexId(n.id), n.name) };
}

function relabelDesc<T extends Named & { desc: string }>(kind: Exclude<DexKind, "natures">, n: T): T {
  return n.known ? { ...relabel(kind, n), desc: dexDesc(kind, dexId(n.id), n.desc) } : relabel(kind, n);
}

export function localizePc(view: PcView): PcView {
  return {
    ...view,
    mons: view.mons.map((m) => ({ ...m, nature: m.nature && relabel("natures", m.nature), abilities: m.abilities.map((a) => relabelDesc("abilities", a)), others: m.others.map((other) => ({ ...other, missing: other.missing && relabel("items", other.missing), abilities: other.abilities.map((a) => relabelDesc("abilities", a)) })) })),
    moves: Object.fromEntries(Object.entries(view.moves).map(([id, move]) => [id, relabelDesc("moves", move)])),
    items: view.items.map((item) => relabelDesc("items", item)),
    tms: view.tms.map((tm) => ({ ...tm, label: tmLabel(tm.label), move: relabel("moves", tm.move), desc: tm.move.known ? dexDesc("moves", dexId(tm.move.id), tm.desc) : tm.desc })),
  };
}

export function localizeSearch(page: SearchPage): SearchPage {
  return {
    ...page,
    moves: Object.fromEntries(Object.entries(page.moves).map(([id, name]) => [id, dexName("moves", dexId(id), name)])),
    trainers: page.trainers.map((t) => ({ ...t, mons: t.mons.map((h) => ({ ...h, abilities: h.abilities.map((a) => ({ ...a, name: dexName("abilities", dexId(a.id), a.name) })) })) })),
  };
}

export function statAt(
  stat: StatID,
  species: Pick<Species, "baseStats" | "maxHP">,
  iv: number,
  nature: Nature | null,
  level = 50,
  ev = 1,
): number {
  if (stat === "hp" && species.maxHP !== undefined) return species.maxHP;
  const core = Math.floor(((2 * species.baseStats[stat] + iv + Math.floor(ev / 4)) * level) / 100);
  if (stat === "hp") return core + level + 10;
  const value = core + 5;
  if (nature?.plus === stat) return Math.floor(value * 1.1);
  if (nature?.minus === stat) return Math.floor(value * 0.9);
  return value;
}

export function describeNature(id: string | null): Nature | null {
  if (id === null) return null;
  const entry = gen.natures.get(id);
  return {
    ...named("natures", id, entry),
    plus: entry.exists && entry.plus ? entry.plus : null,
    minus: entry.exists && entry.minus ? entry.minus : null,
  };
}

export function describeAbility(id: string, hidden = false, current: string | null = null): Ability {
  const entry = gen.abilities.get(id);
  return {
    ...named("abilities", id, entry),
    desc: entry.exists ? dexDesc("abilities", entry.id, entry.shortDesc || entry.desc) : "",
    hidden,
    current: id === current,
  };
}

function abilityList(p: Pick<SheetPokemon, "ability" | "abilities">): Ability[] {
  const list = [
    ...(p.abilities?.base ?? []).map((id) => describeAbility(id, false, p.ability)),
    ...(p.abilities?.hidden ?? []).map((id) => describeAbility(id, true, p.ability)),
  ];
  if (p.ability !== null && !list.some((a) => a.id === p.ability)) list.unshift(describeAbility(p.ability, false, p.ability));
  return list;
}

function learnable(p: SheetPokemon): Learnable | null {
  if (!p.moves) return null;
  return {
    current: p.moves.current.map(describeMove),
    relearner: p.moves.relearner.map(describeMove).sort((a, b) => (p.moves?.levels?.[a.id] ?? 0) - (p.moves?.levels?.[b.id] ?? 0)),
    tms: p.moves.tms.map(describeMove),
    levels: p.moves.levels ?? null,
  };
}

export function defensesOf(types: readonly string[], abilities: readonly Ability[]): Record<string, number> {
  const current = abilities.find((a) => a.current) ?? abilities[0];
  return Object.fromEntries(TYPES.map((attack) => [attack, damageTaken(9, attack, types, current?.id ?? null)]));
}

function statLines(entry: Species, p: SheetPokemon, nat: Nature | null): StatLine[] {
  return STATS.map((stat) => ({
    stat,
    base: entry.baseStats[stat],
    iv: p.ivs?.[stat] ?? null,
    ev: p.evs?.[stat] ?? null,
    current: p.ivs && p.evs && p.level !== null ? statAt(stat, entry, p.ivs[stat], nat, p.level, p.evs[stat]) : null,
    fight: p.ivs ? statAt(stat, entry, p.ivs[stat], nat) : null,
    low: statAt(stat, entry, 0, nat),
    high: statAt(stat, entry, 31, nat),
  }));
}

function formName(entry: Species): string {
  if (!entry.exists) return "";
  return (entry.forme || entry.baseForme || "").replace(/-/g, " ");
}

function iconOf(item: { exists: boolean; name: string }): SheetIcon | null {
  if (!item.exists) return null;
  const { left, top, url } = Icons.getItem(item.name);
  return { left, top, url };
}

function otherForm(entry: Species, abilities: Ability[], stone: string | null, p: SheetPokemon, nat: Nature | null): OtherForm {
  const types = [...entry.types];
  return { stone, stoneIcon: stone === null ? null : iconOf(gen.items.get(stone)), missing: null, form: formName(entry), species: named(null, entry.id, entry), types, abilities, defenses: defensesOf(types, abilities), stats: statLines(entry, p, nat) };
}

const UNSHOWN_FORMS: ReadonlySet<string> = new Set(["Unown", "Minior"]);

function formsOf(p: SheetPokemon, base: Species, nat: Nature | null): OtherForm[] {
  if (base.requiredItems) return [];
  return (p.forms ?? []).flatMap((form) => {
    const entry = gen.species.get(form.species);
    if (!entry.exists || entry.id === base.id || entry.battleOnly || entry.requiredItems || UNSHOWN_FORMS.has(entry.baseSpecies)) return [];
    if (entry.gender && p.gender !== null && entry.gender !== p.gender) return [];
    return [otherForm(entry, abilityList(form), null, p, nat)];
  });
}

function megaOf(stone: string, base: Species, gender: SheetPokemon["gender"]): Species {
  const becomes = gen.items.get(stone).megaStone ?? {};
  const own = gen.species.get(becomes[base.name] ?? Object.values(becomes)[0] ?? "");
  if (gender === null || !own.gender || own.gender === gender) return own;
  return Object.values(becomes).map((name) => gen.species.get(name)).find((entry) => entry.gender === gender) ?? own;
}

const stonesOf = new Map<string, string[]>();
for (const stone of Object.values(MEGA_STONES)) {
  const [holder] = Object.keys(gen.items.get(stone).megaStone ?? {});
  if (!holder) continue;
  const species = gen.species.get(holder).baseSpecies;
  stonesOf.set(species, [...(stonesOf.get(species) ?? []), stone]);
}

function megasOf(p: SheetPokemon, base: Species, nat: Nature | null): OtherForm[] {
  if (!p.megas) return [];
  const drawn = new Map(p.megas.map(({ showdown, ability }) => [showdown, ability]));
  return [...new Set([...(stonesOf.get(base.baseSpecies) ?? []), ...drawn.keys()])].flatMap((stone) => {
    const entry = megaOf(stone, base, p.gender);
    if (!entry.exists) return [];
    const ability = drawn.get(stone);
    if (ability !== undefined) return [otherForm(entry, [describeAbility(ability, false, ability)], stone, p, nat)];
    return [{ ...otherForm(entry, [], stone, p, nat), missing: named("items", stone, gen.items.get(stone)) }];
  });
}

export function describePokemon(p: SheetPokemon, index: number, limit: StrongLimit | null, fainted = false, spreadHidden = false): Mon {
  const entry = gen.species.get(p.species);
  const types = p.types.map(typeName);
  const showdownTypes = entry.exists ? [...entry.types] : null;
  const nat = describeNature(p.nature);
  const list = abilityList(p);
  return {
    index,
    species: named(null, p.species, entry),
    nickname: p.nickname,
    level: p.level,
    gender: p.gender,
    shiny: p.shiny,
    nature: nat,
    types,
    showdownTypes,
    mismatch: showdownTypes !== null && showdownTypes.join("/") !== types.join("/"),
    filterTypes: showdownTypes ?? types,
    abilities: list,
    defenses: defensesOf(types, list),
    ivs: p.ivs,
    stats: entry.exists ? statLines(entry, p, nat) : null,
    sprite: entry.exists
      ? Sprites.getPokemon(entry.name, {
          gen: "gen5",
          shiny: p.shiny,
          gender: p.gender === "F" ? "F" : undefined,
        }).url
      : null,
    learnable: learnable(p),
    free: false,
    fainted,
    spreadHidden,
    form: formName(entry),
    others: [...formsOf(p, entry, nat), ...megasOf(p, entry, nat)],
    personalId: p.personalId ?? null,
    standing: standingOf(p.species, limit),
    levelCap: null,
  };
}

export function describeHolders(pokemon: readonly SheetPokemon[], names: Record<string, string>, limit: StrongLimit | null): SearchHolder[] {
  const name = (id: string) => {
    names[id] ??= gen.moves.get(id).exists ? gen.moves.get(id).name : id;
    return id;
  };
  return pokemon.map((p, index) => {
    const entry = gen.species.get(p.species);
    return {
      index,
      species: named(null, p.species, entry),
      nickname: p.nickname,
      level: p.level,
      shiny: p.shiny,
      personalId: p.personalId ?? null,
      standing: standingOf(p.species, limit),
      filterTypes: entry.exists ? [...entry.types] : p.types.map(typeName),
      sprite: entry.exists ? Sprites.getPokemon(entry.name, { gen: "gen5", shiny: p.shiny, gender: p.gender === "F" ? "F" : undefined }).url : null,
      abilities: abilityList(p).map((a) => ({ id: a.id, name: a.name, hidden: a.hidden, current: a.current })),
      moves: p.moves ? { current: p.moves.current.map(name), relearner: p.moves.relearner.map(name), tms: p.moves.tms.map(name), levels: p.moves.levels ?? null } : null,
    };
  });
}

export function describeItem(i: { item: string; quantity: number; game?: string | null; pocket?: number | null }): BagItem {
  const entry = gen.items.get(i.item);
  const berry = i.pocket === undefined || i.pocket === null ? entry.exists && entry.isBerry : i.pocket === BERRY_POCKET;
  return {
    ...named("items", i.item, entry),
    game: i.game ?? null,
    quantity: i.quantity,
    desc: entry.exists ? dexDesc("items", entry.id, entry.shortDesc || entry.desc) : "",
    pocket: berry ? "berries" : "items",
    icon: iconOf(entry),
  };
}

export function describeTm(t: SheetTm): BagTm {
  const entry = gen.moves.get(t.move);
  const label = tmLabel(t.item);
  if (!entry.exists) {
    return { label, move: named("moves", t.move, entry), type: null, category: null, power: null, accuracy: null, desc: "" };
  }
  return {
    label,
    move: named("moves", t.move, entry),
    type: entry.type,
    category: entry.category,
    power: entry.basePower || null,
    accuracy: entry.accuracy === true ? null : entry.accuracy,
    desc: dexDesc("moves", entry.id, entry.shortDesc || entry.desc),
  };
}

export function describeMove(id: string): MoveInfo {
  const entry = gen.moves.get(id);
  if (!entry.exists) return { ...named("moves", id, entry), type: null, category: null, power: null, accuracy: null, desc: "" };
  return {
    ...named("moves", id, entry),
    type: entry.type,
    category: entry.category,
    power: entry.basePower || null,
    accuracy: entry.accuracy === true ? null : entry.accuracy,
    desc: dexDesc("moves", entry.id, entry.shortDesc || entry.desc),
  };
}

function describeFainted(list: readonly FaintedPokemon[], from: number, limit: StrongLimit | null, spreadHidden: boolean): Mon[] {
  return list.flatMap((p, at) => (p.species === null ? [] : [describePokemon({ ...p, species: p.species }, from + at, limit, true, spreadHidden)]));
}

export function describePc(
  sheet: Sheet & { fainted?: readonly FaintedPokemon[]; trainer?: Snapshot["trainer"] },
  pockets: readonly number[],
  limit: StrongLimit | null,
  spreadHidden = false,
): PcView {
  const living = sheet.pokemon.map((p, index) => describePokemon(p, index, limit, false, spreadHidden));
  return packPc(
    [...living, ...describeFainted(sheet.fainted ?? [], living.length, limit, spreadHidden)],
    fightItems(sheet.items, pockets).map(describeItem),
    sheet.tms.map(describeTm),
    setasOf(sheet.items),
    sheet.trainer?.money ?? null,
  );
}
