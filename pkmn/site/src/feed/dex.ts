import { Dex } from "@pkmn/dex";
import { Sprites } from "@pkmn/img";
import { MEGA_STONES } from "../../shared/mega-stones";

const GAME_SPECIES: Readonly<Record<string, string>> = { "Código Cero": "Type: Null" };

export function speciesOf(name: string) {
  return Dex.species.get(GAME_SPECIES[name] ?? name);
}

export function itemOf(name: string) {
  return Dex.items.get(MEGA_STONES[name] ?? name);
}

export function sprite(species: string, shiny = false): string {
  const entry = speciesOf(species);
  return Sprites.getPokemon(entry.exists ? entry.name : species, { gen: "gen5", shiny }).url;
}

export function megaOf(stone: string, species: string): string {
  const evolves = itemOf(stone).megaStone;
  return (evolves && Object.values(evolves)[0]) || `${species}-Mega`;
}
