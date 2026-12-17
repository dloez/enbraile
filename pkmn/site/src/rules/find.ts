import { fold } from "@/lib/search-rank";

export type Piece = readonly [text: string, marked: boolean];

export interface Hit {
  id: string;
  title: Piece[];
  under: string | null;
  excerpt: Piece[] | null;
  ranges: Range[];
  shown: Range;
}

interface Block {
  text: string;
  folded: string;
  nodes: { node: Text; start: number }[];
}

interface Part {
  id: string;
  under: string | null;
  title: Block;
  blocks: Block[];
}

const HEADING = /^H([2-6])$/;
const BLOCKS = "li, p, tr, dl > div, summary, label, h2, h3, h4, h5, h6";
const LEFT_OUT = "nav, [role=search], [aria-hidden=true]";
const LEAD = 40;
const EXCERPT = 220;

const isInline = (element: Element) => getComputedStyle(element).display === "inline";

function splits(from: Node, to: Text, block: Element): boolean {
  for (const node of [from, to]) {
    for (let at = node.parentElement; at && at !== block && !at.contains(node === from ? to : from); at = at.parentElement) if (!isInline(at)) return true;
  }
  return false;
}

function anchorOf(heading: Element): string {
  return heading.closest(`section[aria-labelledby="${CSS.escape(heading.id)}"]`)?.id || heading.id;
}

function partsOf(root: Element): Part[] {
  const parts: Part[] = [];
  const open: { level: number; title: Block }[] = [];
  const blocks = new Map<Element, Block>();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const parent = node.parentElement!;
    const leftOut = parent.closest(LEFT_OUT);
    if (leftOut && leftOut !== root && root.contains(leftOut)) continue;
    const element = parent.closest(BLOCKS) ?? parent;
    let block = blocks.get(element);
    if (!block && node.data.trim() === "") continue;
    if (!block) {
      block = { text: "", folded: "", nodes: [] };
      blocks.set(element, block);
      const level = Number(HEADING.exec(element.tagName)?.[1] ?? 0);
      if (level && element.id) {
        while (open.length && open.at(-1)!.level >= level) open.pop();
        parts.push({ id: anchorOf(element), under: open.at(-1)?.title.text ?? null, title: block, blocks: [] });
        open.push({ level, title: block });
      } else parts.at(-1)?.blocks.push(block);
    }
    const last = block.nodes.at(-1);
    if (last && splits(last.node, node, element)) block.text += " ";
    block.nodes.push({ node, start: block.text.length });
    block.text += node.data.replace(/\s/g, " ");
  }
  for (const block of blocks.values()) block.folded = fold(block.text);
  return parts;
}

const stemOf = (word: string) => (word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word);

function spans(text: string, stems: string[]): [number, number][] {
  let folded = "";
  const from: number[] = [];
  let at = 0;
  for (const char of text) {
    const plain = fold(char) || (/\p{M}/u.test(char) ? "" : " ");
    for (let i = 0; i < plain.length; i++) from.push(at);
    folded += plain;
    at += char.length;
  }
  from.push(at);
  const found: [number, number][] = [];
  for (const stem of stems) {
    for (const { 0: match, index } of folded.matchAll(new RegExp(`${stem}s?`, "g"))) found.push([from[index]!, from[index + match.length]!]);
  }
  found.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged: [number, number][] = [];
  for (const [start, end] of found) {
    const last = merged.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

function rangeOf(block: Block, [start, end]: [number, number]): Range {
  const at = (offset: number, closing: boolean) => {
    const piece = block.nodes.findLast((one) => (closing ? one.start < offset : one.start <= offset)) ?? block.nodes[0]!;
    return [piece.node, Math.min(offset - piece.start, piece.node.length)] as const;
  };
  const range = document.createRange();
  range.setStart(...at(start, false));
  range.setEnd(...at(end, true));
  return range;
}

function pieces(text: string, marks: [number, number][], from = 0, to = text.length): Piece[] {
  const out: Piece[] = [];
  let at = from;
  for (const [start, end] of marks) {
    if (end <= from || start >= to) continue;
    if (start > at) out.push([text.slice(at, start), false]);
    out.push([text.slice(Math.max(start, from), Math.min(end, to)), true]);
    at = Math.min(end, to);
  }
  if (at < to) out.push([text.slice(at, to), false]);
  return out;
}

function excerptOf(text: string, marks: [number, number][]): Piece[] {
  const first = marks[0]![0];
  const from = first <= LEAD ? 0 : text.indexOf(" ", first - LEAD) + 1 || first;
  const start = Math.min(from, first);
  const end = Math.min(text.length, start + EXCERPT);
  const shown = pieces(text, marks, start, end);
  if (start > 0) shown.unshift(["…", false]);
  if (end < text.length) shown.push(["…", false]);
  return shown;
}

export function findIn(root: Element, query: string): Hit[] {
  const phrase = fold(query);
  if (phrase.length < 2) return [];
  const stems = [...new Set(phrase.split(" ").map(stemOf))];
  const count = (block: Block) => stems.filter((stem) => block.folded.includes(stem)).length;
  const scored = partsOf(root).flatMap((part) => {
    const all = [part.title, ...part.blocks];
    if (!stems.every((stem) => all.some((block) => block.folded.includes(stem)))) return [];
    const marked = all.map((block) => ({ block, marks: count(block) ? spans(block.text, stems) : [] })).filter(({ marks }) => marks.length > 0);
    const weigh = (block: Block) => count(block) + (block.folded.includes(phrase) ? 1 : 0);
    const body = marked.filter(({ block }) => block !== part.title);
    const best = body.reduce<(typeof body)[number] | null>((top, one) => (top && weigh(top.block) >= weigh(one.block) ? top : one), null);
    const inTitle = count(part.title) === stems.length;
    const shown = inTitle || !best ? marked[0]! : best;
    const hit: Hit = {
      id: part.id,
      under: part.under,
      title: pieces(part.title.text, spans(part.title.text, stems)),
      excerpt: best && excerptOf(best.block.text, best.marks),
      ranges: marked.flatMap(({ block, marks }) => marks.map((mark) => rangeOf(block, mark))),
      shown: rangeOf(shown.block, shown.marks[0]!),
    };
    return [{ hit, score: inTitle ? 2 : best && count(best.block) === stems.length ? 1 : 0 }];
  });
  return scored.sort((a, b) => b.score - a.score).map(({ hit }) => hit);
}
