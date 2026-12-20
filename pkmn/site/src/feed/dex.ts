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

export type Picture = { url: string; animated: boolean };

export const EGG_SPECIES = "Egg";

export function picturesOf(species: string, shiny: boolean): Picture[] {
  if (species === EGG_SPECIES) return [{ url: Sprites.getPokemon("Pikachu", { gen: "gen5" }).url.replace(/[^/]+$/, "egg.png"), animated: false }];
  const entry = speciesOf(species);
  const name = entry.exists ? entry.name : species;
  const { url } = Sprites.getPokemon(name, { gen: "gen5", shiny });
  return [
    { url, animated: false },
    { url: url.replace("/gen5", "/ani").replace(/\.png$/, ".gif"), animated: true },
  ];
}

export function megaOf(stone: string, species: string): string {
  const evolves = itemOf(stone).megaStone;
  return (evolves && Object.values(evolves)[0]) || `${species}-Mega`;
}
