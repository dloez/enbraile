export interface Heading {
  line: number;
  depth: number;
  text: string;
}

function slug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
}

export function headingIds(): (text: string) => string {
  const taken = new Map<string, number>();
  return (text) => {
    const base = slug(text) || "section";
    const n = taken.get(base) ?? 0;
    taken.set(base, n + 1);
    return n === 0 ? base : `${base}-${n}`;
  };
}

export function hasId(depth: number): boolean {
  return depth === 2 || depth === 3;
}

export function headingsOf(markdown: string): Heading[] {
  let fenced = false;
  return markdown.split("\n").flatMap((text, line) => {
    if (/^\s*(```|~~~)/.test(text)) fenced = !fenced;
    const match = !fenced && /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(text);
    return match ? [{ line, depth: match[1].length, text: match[2].replace(/[*_`]/g, "") }] : [];
  });
}
