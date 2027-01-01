import type { ZPlace } from "./z-closed.js";

export const Z_EXTRAS: readonly ZPlace[] = [[6, 6], [41, 23], [116, 23], [156, 45], [244, 7], [360, 50], [360, 51], [360, 52]];

export const Z_BARRED: readonly ZPlace[] = [[116, 29], [116, 30]];

export const isPlace = (places: readonly ZPlace[], map: number, event: number | null) => places.some((place) => place[0] === map && place[1] === event);
