type Sent = { id: string; at: Date };

type GameMark = { count: number; time: number };

export function gameMarkOf(id: string): GameMark | null {
  const match = /(?:^|\.)(\d+)-([0-9a-z]+)$/.exec(id);
  return match ? { count: Number(match[1]), time: Number.parseInt(match[2]!, 36) } : null;
}

export function undoneBySave<E extends Sent>(events: readonly E[], state: { at: Date; count: number | null }): E[] {
  const marked = events.flatMap((event) => {
    const mark = gameMarkOf(event.id);
    return mark ? [{ event, ...mark }] : [];
  });
  const behind = ({ event, count }: (typeof marked)[number]) => state.count !== null && event.at <= state.at && count > state.count;
  const repeated = new Set(marked.map((one) => one.count)).size < marked.length;
  if (!repeated && !marked.some(behind)) return [];
  const latest = marked.toSorted((a, b) => b.time - a.time || b.count - a.count);
  const undone: E[] = [];
  let lowest = Number.POSITIVE_INFINITY;
  for (const one of latest) {
    if (one.count >= lowest || behind(one)) undone.push(one.event);
    lowest = Math.min(lowest, one.count);
  }
  return undone.reverse();
}
