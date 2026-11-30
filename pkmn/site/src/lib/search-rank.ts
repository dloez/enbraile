export const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function rank(keys: readonly string[], query: string): number {
  let best = 0;
  for (const key of keys) {
    if (key === query) return 4;
    if (key.startsWith(query)) best = Math.max(best, 3);
    else if (key.includes(` ${query}`)) best = Math.max(best, 2);
    else if (key.includes(query)) best = Math.max(best, 1);
  }
  return best;
}

export function best<T extends { keys: readonly string[]; name: string }>(list: readonly T[], text: string, limit: number): T[] {
  const query = fold(text);
  if (!query) return [];
  const scored: { item: T; score: number }[] = [];
  for (const item of list) {
    const score = rank(item.keys, query);
    if (score > 0) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score || a.item.name.length - b.item.name.length || a.item.name.localeCompare(b.item.name));
  return scored.slice(0, limit).map(({ item }) => item);
}
