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

export interface Section extends Heading {
  id: string;
}

export function sectionsOf(markdown: string): Section[] {
  const next = headingIds();
  return headingsOf(markdown)
    .filter(({ depth }) => hasId(depth))
    .map((heading) => ({ ...heading, id: next(heading.text) }));
}

export function sectionText(markdown: string, id: string): { title: string; text: string } | undefined {
  const section = sectionsOf(markdown).find((one) => one.id === id);
  if (!section) return undefined;
  const end = headingsOf(markdown).find((heading) => heading.line > section.line && heading.depth <= section.depth);
  return { title: section.text, text: markdown.split("\n").slice(section.line + 1, end?.line).join("\n").trim() };
}
