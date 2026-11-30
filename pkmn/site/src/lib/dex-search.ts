import { Dex } from "@pkmn/dex";
import { Sprites } from "@pkmn/img";
import names from "@/i18n/es/names.json";
import { available } from "../../shared/dex";
import { lang } from "../../shared/i18n";
import { best, fold } from "@/lib/search-rank";

export type HitKind = "pokemon" | "move" | "item" | "ability";

export type Hit = { key: string; kind: HitKind; id: string; name: string; alt: string | null; url: string; sprite: string | null };

type Entry = Hit & { keys: string[] };

const slug = (text: string) => fold(text.replace(/[’'.:]/g, "")).replace(/ /g, "-");

const wikidex = (name: string) => `https://www.wikidex.net/index.php?search=${encodeURIComponent(name)}`;

const gen = Dex.forGen(9);

function entry(kind: HitKind, id: string, english: string, spanish: string | undefined, url: string, sprite: string | null): Entry {
  const es = spanish ?? english;
  const name = lang === "es" ? es : english;
  const other = lang === "es" ? english : es;
  return { key: `${kind}:${id}`, kind, id, name, alt: other === name ? null : other, url, sprite, keys: [...new Set([fold(english), fold(es)])] };
}

function build(): Entry[] {
  const list: Entry[] = [];
  for (const species of gen.species.all()) {
    if (!available(species) || species.name !== species.baseSpecies) continue;
    list.push(entry("pokemon", species.id, species.name, undefined, `https://pokemondb.net/pokedex/${slug(species.name)}`, Sprites.getPokemon(species.name, { gen: "gen5" }).url));
  }
  for (const move of gen.moves.all()) {
    if (!available(move)) continue;
    const es = names.moves[move.id as keyof typeof names.moves] as string | undefined;
    list.push(entry("move", move.id, move.name, es, wikidex(es ?? move.name), null));
  }
  for (const item of gen.items.all()) {
    if (!available(item)) continue;
    const es = names.items[item.id as keyof typeof names.items] as string | undefined;
    list.push(entry("item", item.id, item.name, es, wikidex(es ?? item.name), null));
  }
  for (const ability of gen.abilities.all()) {
    if (!available(ability) || ability.id === "noability") continue;
    const es = names.abilities[ability.id as keyof typeof names.abilities] as string | undefined;
    list.push(entry("ability", ability.id, ability.name, es, wikidex(es ?? ability.name), null));
  }
  return list;
}

let index: Entry[] | null = null;

export function searchDex(text: string, limit = 8): Hit[] {
  index ??= build();
  return best(index, text, limit).map((hit) => ({ key: hit.key, kind: hit.kind, id: hit.id, name: hit.name, alt: hit.alt, url: hit.url, sprite: hit.sprite }));
}
