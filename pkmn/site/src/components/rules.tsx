import type { ReactElement, ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { hasId, headingIds } from "../../shared/headings";

interface MdNode {
  type: string;
  depth?: number;
  value?: string;
  children?: MdNode[];
  data?: { hProperties?: Record<string, string> };
}

const SOURCE = "https://github.com/dloez/enbraile/blob/main/docs/pkmn/series/1/reference/rules.md";

function target(href: string | undefined): { href: string | undefined; away: boolean } {
  if (!href || href.startsWith("#")) return { href, away: false };
  if (/^[a-z]+:/i.test(href)) return { href, away: true };
  return { href: new URL(href, SOURCE).href, away: true };
}

function textOf(node: MdNode): string {
  return node.value ?? (node.children ?? []).map(textOf).join("");
}

function markHeadings() {
  return (tree: MdNode) => {
    const next = headingIds();
    const walk = (node: MdNode) => {
      if (node.type === "heading" && node.depth && hasId(node.depth)) {
        node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id: next(textOf(node)) } };
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

function RuleLink({ children, href }: { children?: ReactNode; href?: string }) {
  const link = target(href);
  return (
    <a href={link.href} target={link.away ? "_blank" : undefined} rel={link.away ? "noreferrer" : undefined} className="text-primary underline underline-offset-2">
      {children}
    </a>
  );
}

const RULES: Components = {
  h1: ({ children }) => <h3 className="m-0 mb-3 font-heading text-4xl font-normal text-white">{children}</h3>,
  h2: ({ children, id }) => <h4 id={id} className="scroll-mt-4 m-0 mt-5 mb-1 font-heading text-[1.5625rem] font-normal text-[color:var(--band,var(--primary))] first:mt-0 sm:text-3xl">{children}</h4>,
  h3: ({ children, id }) => <h5 id={id} className="scroll-mt-4 m-0 mt-4 mb-1 font-heading text-2xl font-normal text-[color:var(--band,var(--primary))]">{children}</h5>,
  h4: ({ children }) => <h6 className="m-0 mt-3 mb-1 font-heading text-xl font-normal text-subtle">{children}</h6>,
  p: ({ children }) => <p className="m-0 mb-3">{children}</p>,
  ul: ({ children }) => <ul className="m-0 mb-3 list-disc pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="m-0 mb-3 list-decimal pl-5">{children}</ol>,
  li: ({ children }) => <li className="mb-1.5">{children}</li>,
  a: RuleLink,
  strong: ({ children }) => <strong className="font-extrabold text-white">{children}</strong>,
  code: ({ children }) => <code className="rounded-sm bg-muted px-1 text-base">{children}</code>,
  blockquote: ({ children }) => <blockquote className="m-0 mb-3 border-l-3 border-cell-hi pl-3.5 text-subtle">{children}</blockquote>,
  table: ({ children }) => (
    <div className="mb-3 overflow-x-auto break-inside-avoid">
      <table className="w-full border-collapse text-base">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b-3 px-2 py-1 text-left font-bold">{children}</th>,
  td: ({ children }) => <td className="border-b px-2 py-1 align-top">{children}</td>,
  hr: () => <hr className="my-4 border-t-3 border-cell" />,
};

const ANCHORLESS: Components = {
  ...RULES,
  a: ({ children, href }) => (target(href).away ? <RuleLink href={href}>{children}</RuleLink> : <>{children}</>),
};

export function RuleText({ text }: { text: string }) {
  return (
    <Markdown remarkPlugins={[remarkGfm]} skipHtml components={ANCHORLESS}>
      {text}
    </Markdown>
  );
}

const bodies = new Map<string, ReactElement>();

export function rulesBody(rules: string): ReactElement {
  const held = bodies.get(rules);
  if (held) return held;
  const body = Markdown({ remarkPlugins: [remarkGfm, markHeadings], skipHtml: true, components: RULES, children: rules });
  bodies.clear();
  bodies.set(rules, body);
  return body;
}

export function Rules({ rules }: { rules: string }) {
  return <div className="min-w-0 rounded-2xl border-3 bg-card px-4.5 pt-4.5 pb-1 text-base leading-relaxed sm:px-8 sm:py-6.5 sm:text-lg">{rulesBody(rules)}</div>;
}
