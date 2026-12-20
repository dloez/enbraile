export type BadgeSet = { dir: string; gyms: number; lateGyms: boolean; tournament: string | null; icons: Record<string, string> };

const BADGE_SETS: Record<string, BadgeSet> = {
  "Pokémon Añil": { dir: "/badges/anil", gyms: 8, lateGyms: false, tournament: null, icons: { "Victory Road": "victory-road.png", "Hall of Fame": "hall-of-fame.png" } },
  "Pokémon Z": { dir: "/badges/z", gyms: 12, lateGyms: true, tournament: "Epílogo", icons: { "Cámaras de Reflexión": "camaras-de-reflexion.png", "El Arma Definitiva": "arma-definitiva.png" } },
};

export function badgeSet(game: string | null): BadgeSet | null {
  return BADGE_SETS[(game ?? "").split(" + ")[0]!.trim()] ?? null;
}
