type Shape = string | Shape[] | { [key: string]: Shape };

const MAP_KEYS = 40;
const SAMPLE = 25;
const DEPTH = 14;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isObjectShape(shape: Shape): shape is { [key: string]: Shape } {
  return typeof shape === "object" && !Array.isArray(shape);
}

function countRange(a: string, b: string): string {
  const numbers = [a, b].flatMap((label) => (label.match(/\d+/g) ?? []).map(Number));
  if (numbers.length === 0) return a;
  const low = Math.min(...numbers);
  const high = Math.max(...numbers);
  return low === high ? `<${low} items>` : `<${low}–${high} items>`;
}

function merge(a: Shape, b: Shape): Shape {
  if (JSON.stringify(a) === JSON.stringify(b)) return a;
  if (a === "null" && typeof b === "object") return Array.isArray(b) ? [`${String(b[0])} or null`, b[1] as Shape] : { ...b, "<or>": "null" };
  if (b === "null" && typeof a === "object") return merge(b, a);
  if (a === "[]" && Array.isArray(b)) return merge(["<0 items>", b[1] as Shape], b);
  if (b === "[]" && Array.isArray(a)) return merge(a, ["<0 items>", a[1] as Shape]);
  if (isObjectShape(a) && isObjectShape(b) && !("<keys>" in a) && !("<keys>" in b)) {
    const merged: { [key: string]: Shape } = {};
    const bare = (key: string) => key.replace(/\?$/, "");
    const aKeys = new Map(Object.keys(a).map((key) => [bare(key), key]));
    const bKeys = new Map(Object.keys(b).map((key) => [bare(key), key]));
    for (const key of new Set([...aKeys.keys(), ...bKeys.keys()])) {
      const fromA = aKeys.get(key);
      const fromB = bKeys.get(key);
      const optional = !fromA || !fromB || fromA.endsWith("?") || fromB.endsWith("?");
      const value = fromA && fromB ? merge(a[fromA] as Shape, b[fromB] as Shape) : ((fromA ? a[fromA] : b[fromB as string]) as Shape);
      merged[optional ? `${key}?` : key] = value;
    }
    return merged;
  }
  if (Array.isArray(a) && Array.isArray(b) && a.length === 2 && b.length === 2) {
    return [countRange(String(a[0]), String(b[0])), merge(a[1] as Shape, b[1] as Shape)];
  }
  if (typeof a === "string" && typeof b === "string") return [...new Set([...a.split(" | "), ...b.split(" | ")])].join(" | ");
  return `${typeof a === "string" ? a : Array.isArray(a) ? "array" : "object"} | ${typeof b === "string" ? b : Array.isArray(b) ? "array" : "object"}`;
}

function mergeAll(values: unknown[], depth: number): Shape {
  const sample = values.length <= SAMPLE ? values : [...values.slice(0, SAMPLE - 5), ...values.slice(-5)];
  return sample.map((value) => shapeOf(value, depth)).reduce((a, b) => merge(a, b));
}

export function shapeOf(value: unknown, depth = 0): Shape {
  if (value === null) return "null";
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    if (depth >= DEPTH) return `<${value.length} items>`;
    return [`<${value.length} items>`, mergeAll(value, depth + 1)];
  }
  if (isRecord(value)) {
    const keys = Object.keys(value);
    if (depth >= DEPTH) return `<object, ${keys.length} keys>`;
    if (keys.length > MAP_KEYS) return { "<keys>": `${keys.length}, e.g. ${keys.slice(0, 5).join(", ")}`, "<value>": mergeAll(Object.values(value), depth + 1) };
    return Object.fromEntries(keys.map((key) => [key, shapeOf(value[key], depth + 1)]));
  }
  return typeof value;
}

export function select(value: unknown, path: string | undefined): unknown {
  if (!path) return value;
  let current: unknown[] = [value];
  let spread = false;
  for (const segment of path.split(".").filter(Boolean)) {
    const next: unknown[] = [];
    for (const item of current) {
      if (segment === "*") {
        spread = true;
        if (Array.isArray(item)) next.push(...item);
        else if (isRecord(item)) next.push(...Object.values(item));
      } else if (Array.isArray(item) && /^-?\d+$/.test(segment)) {
        next.push(item.at(Number(segment)));
      } else if (isRecord(item)) {
        next.push(item[segment]);
      } else {
        next.push(undefined);
      }
    }
    current = next;
  }
  return spread ? current : current[0];
}

export function render(value: unknown, view: "json" | "shape", maxChars: number): string {
  const text = view === "shape" ? JSON.stringify(shapeOf(value), null, 1) : JSON.stringify(value, (_, item) => (typeof item === "bigint" ? item.toString() : item));
  if (text === undefined) return "undefined";
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars)}\n…truncated at ${maxChars} of ${text.length} characters. Narrow it with select (e.g. "rows.0" or "items.*.name"), view "shape", or a larger maxChars.`;
}
