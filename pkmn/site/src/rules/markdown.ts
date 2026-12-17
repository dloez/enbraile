const LEFT_OUT = "nav, button, fieldset, svg, img, [aria-hidden=true]";

const clean = (text: string | null) => (text ?? "").replace(/\s+/g, " ").trim();

function paragraphOf(element: Element): string {
  const whole = clean(element.textContent);
  const label = element.firstElementChild?.tagName === "STRONG" ? clean(element.firstElementChild.textContent) : "";
  return label && whole.startsWith(label) && whole !== label ? `**${label}:** ${whole.slice(label.length).trim()}` : whole;
}

function rowOf(row: Element): string {
  const cells = [...row.children].map((cell) => clean(cell.textContent)).filter((cell) => cell !== "");
  const whole = clean(row.textContent);
  if (cells.length < 2 || cells.join("").replace(/\s/g, "") !== whole.replace(/\s/g, "")) return whole;
  return `${cells[0]}: ${cells.slice(1).join(", ")}`;
}

export function markdownOf(root: Element): string {
  const blocks: string[] = [];
  const walk = (element: Element) => {
    const told = element.getAttribute("data-copy");
    if (told !== null) {
      if (told !== "") blocks.push(told);
      return;
    }
    if (element.matches(LEFT_OUT)) return;
    const heading = /^H([1-6])$/.exec(element.tagName);
    if (heading) blocks.push(`${"#".repeat(Number(heading[1]))} ${clean(element.textContent)}`);
    else if (element.tagName === "SUMMARY") blocks.push(`**${clean(element.textContent)}**`);
    else if (element.tagName === "P") blocks.push(paragraphOf(element));
    else if (element.matches("ul, ol, dl")) blocks.push([...element.children].map((row) => `- ${rowOf(row)}`).join("\n"));
    else for (const child of element.children) walk(child);
  };
  walk(root);
  return blocks.join("\n\n");
}
