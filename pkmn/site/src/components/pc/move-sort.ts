import type { MoveInfo } from "../../../shared/mon";

export type SortKey = "category" | "power" | "accuracy";
export type Sort = { key: SortKey; dir: "asc" | "desc" } | null;

const CATEGORY_ORDER: Record<string, number> = { Physical: 0, Special: 1, Status: 2 };
const FIRST_DIR: Record<SortKey, "asc" | "desc"> = { category: "asc", power: "desc", accuracy: "desc" };

function sortValue(move: MoveInfo, key: SortKey): number | null {
  if (key === "category") return move.category ? (CATEGORY_ORDER[move.category] ?? 3) : null;
  if (key === "power") return move.power;
  return move.type ? (move.accuracy ?? 101) : null;
}

export function sortRows<T extends { move: MoveInfo }>(rows: readonly T[], sort: Sort): T[] {
  if (!sort) return [...rows];
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = sortValue(a.move, sort.key);
    const y = sortValue(b.move, sort.key);
    if (x === y) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    return (x - y) * sign;
  });
}

export function nextSort(sort: Sort, key: SortKey): Sort {
  if (sort?.key !== key) return { key, dir: FIRST_DIR[key] };
  if (sort.dir === FIRST_DIR[key]) return { key, dir: sort.dir === "asc" ? "desc" : "asc" };
  return null;
}
