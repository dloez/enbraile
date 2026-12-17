import { Dex, toID } from "@pkmn/dex";
import { parsePaste, type PokemonSet } from "@/analysis/paste";
import { canLearn, displayName, STATS } from "../../shared/mon";
import { MOVE_RULE_LABELS, type MoveRule } from "../../shared/pool";
import { describeItem, describeMove } from "../../shared/describe";
import { ANY_ABILITIES, ANY_SPECIES_IDS, NATURES, speciesAbilities } from "@/teams/dex";
import { emptySlots, freeSet, itemsLeft, MAX_TEAM_SIZE, setasLeft, naturePrice, TEAM_SIZE, MOVE_SLOTS, type FreeMember, type Member, type OwnMember, type Stocks } from "@/teams/team";
import { describeMember } from "../../shared/species";
import { EV_TOTAL, MAX_EV, MAX_IV, MAX_LEVEL, memberNickname, type TeamSlots } from "../../shared/team";
import type { StatsTable } from "@pkmn/dex";
import { messages } from "../../shared/i18n";

export { LEAGUE_EVS, showdownMember, showdownTeam } from "../../shared/showdown-team";

const t = messages({
  en: {
    unknownNature: (name: string, nature: string) => `${name}'s ${nature} Nature: not a nature Showdown knows`,
    unknownItem: (name: string, item: string) => `${name}'s ${item}: not an item the site can give`,
    notItsAbility: (name: string, ability: string) => `${name}'s ${ability}: not one of its abilities`,
    unknownAbility: (name: string, ability: string) => `${name}'s ${ability}: not an ability the site can give`,
    unknownMove: (name: string, move: string) => `${name}'s ${move}: not a move Showdown knows`,
    unknownSpecies: (species: string) => `${species}: not a species the site can give`,
    allOnTeam: (species: string) => `${species}: every one in the team's sources is already on the team`,
    notInSources: (species: string) => `${species}: not in the team's sources`,
    noAbilityChange: (name: string, ability: string) => `${name}'s ${ability}: the game did not let abilities be changed yet`,
    noMint: (name: string, nature: string) => `${name}'s ${nature} Nature: no mint of it left in its bag, and none it can buy`,
    noneLeft: (name: string, item: string) => `${name}'s ${item}: none left in its bag`,
    noSetas: (name: string, ability: string) => `${name}'s ${ability}: not enough Mini Setas left`,
    unlearnable: (name: string, move: string) => `${name}'s ${move}: it can't learn it in this game`,
    ruled: (name: string, move: string, rule: string) => `${name}'s ${move}: not allowed by this team's moves, "${rule}"`,
  },
  es: {
    unknownNature: (name: string, nature: string) => `Naturaleza ${nature} de ${name}: Showdown no conoce esa naturaleza`,
    unknownItem: (name: string, item: string) => `${item} de ${name}: la web no puede dar ese objeto`,
    notItsAbility: (name: string, ability: string) => `${ability} de ${name}: no es una de sus habilidades`,
    unknownAbility: (name: string, ability: string) => `${ability} de ${name}: la web no puede dar esa habilidad`,
    unknownMove: (name: string, move: string) => `${move} de ${name}: Showdown no conoce ese movimiento`,
    unknownSpecies: (species: string) => `${species}: la web no puede dar esa especie`,
    allOnTeam: (species: string) => `${species}: todos los de las fuentes del equipo ya están en el equipo`,
    notInSources: (species: string) => `${species}: no está en las fuentes del equipo`,
    noAbilityChange: (name: string, ability: string) => `${ability} de ${name}: el juego aún no dejaba cambiar habilidades`,
    noMint: (name: string, nature: string) => `Naturaleza ${nature} de ${name}: no queda menta de ella en su mochila ni puede comprarla`,
    noneLeft: (name: string, item: string) => `${item} de ${name}: no queda ninguno en su mochila`,
    noSetas: (name: string, ability: string) => `${ability} de ${name}: no quedan Mini Setas suficientes`,
    unlearnable: (name: string, move: string) => `${move} de ${name}: no puede aprenderlo en esta partida`,
    ruled: (name: string, move: string, rule: string) => `${move} de ${name}: no lo permiten los movimientos de este equipo, «${rule}»`,
  },
});

const gen = Dex.forGen(9);

function moveId(name: string): string {
  const id = toID(name.split(" / ")[0]);
  return id.startsWith("hiddenpower") ? "hiddenpower" : id;
}

export interface ReadTeam {
  slots: TeamSlots;
  added: number;
  free: string[];
  left: string[];
}

export interface AnyPokemon {
  species: ReadonlySet<string>;
}

export const EVERY_SPECIES: AnyPokemon = { species: new Set(gen.species.all().map((entry) => entry.id)) };

export const ANY_POKEMON: AnyPokemon = { species: ANY_SPECIES_IDS };

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, Math.round(value)));

function capped(evs: StatsTable): StatsTable {
  const out = { ...evs };
  let total = 0;
  for (const stat of STATS) {
    out[stat] = clamp(out[stat], 0, Math.min(MAX_EV, EV_TOTAL - total));
    total += out[stat];
  }
  return out;
}

function freeFromSet(set: PokemonSet, species: string, name: string, left: string[]): FreeMember {
  const abilities = speciesAbilities(species);
  const all = [...abilities.base, ...abilities.hidden];
  const nature = NATURES.find((n) => n.id === toID(set.nature));
  const member: FreeMember = {
    free: true,
    species,
    item: null,
    ability: all[0] ?? null,
    ...freeSet(),
    level: clamp(set.level, 1, MAX_LEVEL),
    nature: nature?.id ?? freeSet().nature,
    evs: capped(set.evs),
    ivs: { ...set.ivs },
    moves: Array.from({ length: MOVE_SLOTS }, () => null),
  };
  for (const stat of STATS) member.ivs[stat] = clamp(member.ivs[stat], 0, MAX_IV);
  const nickname = memberNickname.safeParse(set.nickname);
  if (nickname.success && nickname.data !== name) member.nickname = nickname.data;
  if (!nature) left.push(t.unknownNature(name, set.nature));
  if (set.item) {
    const item = describeItem({ item: toID(set.item), quantity: 1 });
    if (!item.known) left.push(t.unknownItem(name, set.item));
    else member.item = item.id;
  }
  if (set.ability) {
    const ability = ANY_ABILITIES.find((a) => a.id === toID(set.ability));
    if (ability) member.ability = ability.id;
    else left.push(t.unknownAbility(name, set.ability));
  }
  readMoves(set, member, name, left);
  return member;
}

function readMoves(set: PokemonSet, member: Member, name: string, left: string[]) {
  let at = 0;
  for (const pasted of set.moves) {
    const move = describeMove(moveId(pasted));
    if (!move.known) left.push(t.unknownMove(name, pasted));
    else if (!member.moves.includes(move.id) && at < MOVE_SLOTS) member.moves[at++] = move.id;
  }
}

export function readShowdownTeam(text: string, stocks: Stocks, any: AnyPokemon | null, rule: MoveRule): ReadTeam {
  const sets = parsePaste(text, MAX_TEAM_SIZE);
  const slots = emptySlots(MAX_TEAM_SIZE);
  const left: string[] = [];
  const free: string[] = [];
  const used = new Set<string>();
  const all = [...stocks].flatMap(([source, stock]) => stock.mons.map((mon) => ({ source, stock, mon })));
  let added = 0;

  const addFree = (set: PokemonSet, id: string) => {
    const species = describeMember(id, set.species);
    slots[added] = freeFromSet(set, id, species.name, left);
    free.push(species.name);
    added += 1;
  };

  for (const set of sets) {
    const id = toID(set.species);
    const same = all.filter(({ source, mon }) => mon.species.id === id && !used.has(`${source}:${mon.index}`));
    const found = same.find(({ mon }) => set.nickname !== "" && mon.nickname === set.nickname) ?? same[0];
    if (!found) {
      if (any?.species.has(id)) {
        addFree(set, id);
        continue;
      }
      left.push(
        any
          ? t.unknownSpecies(set.species)
          : all.some(({ mon }) => mon.species.id === id)
            ? t.allOnTeam(set.species)
            : t.notInSources(set.species),
      );
      continue;
    }
    const { source, stock, mon } = found;
    const problems: string[] = [];
    const name = displayName(mon);
    const member: OwnMember = {
      source,
      index: mon.index,
      species: mon.species.id,
      item: null,
      ability: null,
      nature: null,
      moves: Array.from({ length: MOVE_SLOTS }, () => null),
    };

    if (set.natureGiven) {
      const nature = NATURES.find((n) => n.id === toID(set.nature));
      if (!nature) problems.push(t.unknownNature(name, set.nature));
      else if (nature.id !== mon.nature?.id) {
        const price = naturePrice(slots, stocks, source, added, nature.id);
        if (price.by === "mint" || price.affordable) member.nature = nature.id;
        else problems.push(t.noMint(name, nature.name));
      }
    }

    if (set.item) {
      const item = describeItem({ item: toID(set.item), quantity: 1 });
      if (!item.known) problems.push(t.unknownItem(name, set.item));
      else if (itemsLeft(stock, slots, source, item.id) <= 0) problems.push(t.noneLeft(name, item.name));
      else member.item = item.id;
    }

    if (set.ability) {
      const ability = mon.abilities.find((a) => a.id === toID(set.ability));
      if (!ability) problems.push(t.notItsAbility(name, set.ability));
      else if (!ability.current && !stock.costs.abilityChange) problems.push(t.noAbilityChange(name, ability.name));
      else if (!ability.current) {
        member.ability = ability.id;
        if (setasLeft(slots.with(added, member), stocks, source) < 0) problems.push(t.noSetas(name, ability.name));
      }
    }

    readMoves(set, member, name, problems);
    for (const id of member.moves) {
      if (id === null) continue;
      if (canLearn(mon, id, "any") === "no") problems.push(t.unlearnable(name, describeMove(id).name));
      else if (canLearn(mon, id, rule) === "no") problems.push(t.ruled(name, describeMove(id).name, MOVE_RULE_LABELS[rule]));
    }
    if (problems.length > 0 && any?.species.has(id)) {
      addFree(set, id);
      continue;
    }
    left.push(...problems);
    used.add(`${source}:${mon.index}`);
    const nickname = memberNickname.safeParse(set.nickname);
    if (nickname.success && nickname.data !== mon.nickname && nickname.data !== mon.species.name) member.nickname = nickname.data;

    slots[added] = member;
    added += 1;
  }

  return { slots: slots.slice(0, Math.max(TEAM_SIZE, added)), added, free, left };
}
