import { hasId, headingIds, headingsOf } from "../../shared/headings";

export interface Rulebook {
  rules?: string;
  rulesEs?: string;
}

const FILES = import.meta.glob<string>("../../../../docs/pkmn/series/*/reference/rules{,.es}.md", { query: "?raw", import: "default", eager: true });

const REPOSITORY = "https://github.com/dloez/enbraile/blob/main/";

const PLAYER_PART = "Player Rules";

export function playerRules(file: string, source: string): string {
  const headings = headingsOf(file);
  const part = headings.find((heading) => heading.text === PLAYER_PART);
  const end = part && headings.find((heading) => heading.line > part.line && heading.depth <= part.depth);
  const lines = file.split("\n");
  const [from, to, raised] = part ? [part.line + 1, end?.line ?? lines.length, 1] : [0, lines.length, 0];

  const fileId = headingIds();
  const shownId = headingIds();
  const sections = new Map<string, string>();
  for (const heading of headings) {
    const id = fileId(heading.text);
    if (heading.line < from || heading.line >= to) continue;
    if (hasId(heading.depth - raised)) sections.set(id, shownId(heading.text));
    lines[heading.line] = lines[heading.line]!.slice(raised);
  }

  const link = (href: string) => {
    if (/^[a-z][a-z\d+.-]*:/i.test(href)) return href;
    const url = new URL(href, source);
    const section = url.href.split("#")[0] === source ? sections.get(decodeURIComponent(url.hash.slice(1))) : undefined;
    return section ? `#${section}` : url.href;
  };
  return lines
    .slice(from, to)
    .join("\n")
    .replace(/(`+)[^`\n][^\n]*?\1|\]\(([^()\s]+)/g, (whole, _code: string | undefined, href: string | undefined) => (href ? `](${link(href)}` : whole))
    .trim();
}

const RULEBOOKS = new Map<number, Rulebook>();

for (const [path, file] of Object.entries(FILES)) {
  const [, source, number, spanish] = /(docs\/pkmn\/series\/(\d+)\/reference\/rules(\.es)?\.md)$/.exec(path)!;
  const text = playerRules(file, REPOSITORY + source);
  RULEBOOKS.set(Number(number), { ...RULEBOOKS.get(Number(number)), ...(spanish ? { rulesEs: text } : { rules: text }) });
}

export function rulebookOf(series: number): Rulebook | undefined {
  return RULEBOOKS.get(series);
}
