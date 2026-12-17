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

export type Picture = { url: string; pixelated: boolean; scale: number };

const FULL_SIZE = 100;

const LEAST_SCALE = 0.45;

export function picturesOf(species: string, shiny: boolean, fullSize = FULL_SIZE): Picture[] {
  const entry = speciesOf(species);
  const name = entry.exists ? entry.name : species;
  return (["ani", "gen5"] as const).map((gen) => {
    const { url, w, h } = Sprites.getPokemon(name, { gen, shiny });
    return { url, pixelated: !url.endsWith(".gif"), scale: Math.min(1, Math.max(LEAST_SCALE, Math.max(w, h) / fullSize)) };
  });
}

export function megaOf(stone: string, species: string): string {
  const evolves = itemOf(stone).megaStone;
  return (evolves && Object.values(evolves)[0]) || `${species}-Mega`;
}
