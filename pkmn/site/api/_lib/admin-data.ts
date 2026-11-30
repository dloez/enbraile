import { asc, count, desc, eq, getTableColumns, is, isNull, type SQL, and } from "drizzle-orm";
import { getTableConfig, PgTable, type PgColumn } from "drizzle-orm/pg-core";
import { Hono } from "hono";
import { requireAdmin } from "./admin.js";
import { db } from "./db.js";
import { says } from "./i18n.js";
import * as schema from "./schema.js";

const t = says({
  en: {
    noTable: "No such table",
    sealed: "This table holds sign-in secrets; its rows are not served",
    noColumn: (name: string) => `No column ${name}`,
    badValue: (name: string) => `${name} does not take that value`,
  },
  es: {
    noTable: "Esa tabla no existe",
    sealed: "Esta tabla guarda secretos de inicio de sesión; sus filas no se sirven",
    noColumn: (name: string) => `No hay columna ${name}`,
    badValue: (name: string) => `${name} no admite ese valor`,
  },
});

const SEALED_TABLES = new Set(["session", "account", "verification"]);
const HIDDEN_COLUMNS: Record<string, Set<string>> = { user: new Set(["email"]) };
const MAX_LIMIT = 200;
const MAX_JSON_LIMIT = 2;

type Route = { method: string; path: string; handler: unknown };

const tables = new Map<string, PgTable>(
  (Object.values(schema) as unknown[])
    .filter((value): value is PgTable => is(value, PgTable))
    .map((table) => [getTableConfig(table).name, table] as const),
);

function servedColumns(name: string, table: PgTable): Record<string, PgColumn> {
  const hidden = HIDDEN_COLUMNS[name] ?? new Set<string>();
  return Object.fromEntries(Object.entries(getTableColumns(table)).filter(([key]) => !hidden.has(key))) as Record<string, PgColumn>;
}

function describe(name: string, table: PgTable) {
  const config = getTableConfig(table);
  const hidden = HIDDEN_COLUMNS[name] ?? new Set<string>();
  const keyOf = new Map(Object.entries(getTableColumns(table)).map(([key, column]) => [column.name, key]));
  return {
    name,
    sealed: SEALED_TABLES.has(name),
    columns: config.columns.map((column) => ({
      key: keyOf.get(column.name),
      column: column.name,
      type: column.getSQLType(),
      notNull: column.notNull,
      primary: column.primary,
      default: column.hasDefault,
      ...(column.enumValues ? { values: column.enumValues } : {}),
      ...(hidden.has(keyOf.get(column.name) ?? "") ? { hidden: true } : {}),
    })),
    primaryKey: config.primaryKeys.flatMap((key) => key.columns.map((column) => column.name)),
    foreignKeys: config.foreignKeys.map((key) => {
      const reference = key.reference();
      return { columns: reference.columns.map((column) => column.name), table: getTableConfig(reference.foreignTable).name, references: reference.foreignColumns.map((column) => column.name) };
    }),
    unique: [
      ...config.uniqueConstraints.map((constraint) => constraint.columns.map((column) => column.name)),
      ...config.columns.filter((column) => column.isUnique).map((column) => [column.name]),
    ],
  };
}

function parseValue(column: PgColumn, raw: string): unknown {
  if (raw === "null") return null;
  switch (column.dataType) {
    case "boolean":
      if (raw === "true" || raw === "false") return raw === "true";
      return undefined;
    case "number": {
      const value = Number(raw);
      return Number.isFinite(value) ? value : undefined;
    }
    case "bigint":
      return /^-?\d+$/.test(raw) ? BigInt(raw) : undefined;
    case "date": {
      const value = new Date(raw);
      return Number.isNaN(value.getTime()) ? undefined : value;
    }
    case "string":
      return raw;
    default:
      return undefined;
  }
}

function accessOf(routes: Route[]): (method: string, path: string) => "admin" | "signedIn" | "public" {
  const prefixes: string[] = [];
  const exact = new Set<string>();
  for (const route of routes) {
    if (route.handler !== requireAdmin) continue;
    if (route.method === "ALL" && route.path.endsWith("/*")) prefixes.push(route.path.slice(0, -1));
    else exact.add(`${route.method} ${route.path}`);
  }
  return (method, path) => {
    if (exact.has(`${method} ${path}`) || prefixes.some((prefix) => path.startsWith(prefix) || `${path}/` === prefix)) return "admin";
    if (path.startsWith("/api/auth/") || path.startsWith("/api/cron/") || path === "/api/join") return "public";
    return "signedIn";
  };
}

export function adminData(routes: () => Route[]) {
  const data = new Hono();

  data.use(requireAdmin);

  data.get("/routes", (c) => {
    const all = routes();
    const access = accessOf(all);
    const seen = new Set<string>();
    const listed = all
      .filter((route) => route.method !== "ALL" && route.handler !== requireAdmin)
      .filter((route) => {
        const key = `${route.method} ${route.path}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((route) => ({ method: route.method, path: route.path, access: access(route.method, route.path) }));
    return c.json(listed);
  });

  data.get("/tables", async (c) => {
    const listed = await Promise.all(
      [...tables].map(async ([name, table]) => {
        const [row] = await db.select({ rows: count() }).from(table);
        return { ...describe(name, table), rows: row?.rows ?? 0 };
      }),
    );
    return c.json(listed.sort((a, b) => a.name.localeCompare(b.name)));
  });

  data.get("/tables/:name", async (c) => {
    const name = c.req.param("name");
    const table = tables.get(name);
    if (!table) return c.json({ error: t(c).noTable }, 404);
    if (SEALED_TABLES.has(name)) return c.json({ error: t(c).sealed }, 403);
    const columns = servedColumns(name, table);
    const query = c.req.query();

    const conditions: SQL[] = [];
    for (const [param, raw] of Object.entries(query)) {
      if (!param.startsWith("where.")) continue;
      const key = param.slice("where.".length);
      const column = columns[key];
      if (!column) return c.json({ error: t(c).noColumn(key) }, 400);
      const value = parseValue(column, raw);
      if (value === undefined) return c.json({ error: t(c).badValue(key) }, 400);
      conditions.push(value === null ? isNull(column) : eq(column, value));
    }

    const named = query.columns ? query.columns.split(",").map((key) => key.trim()).filter(Boolean) : undefined;
    for (const key of named ?? []) if (!columns[key]) return c.json({ error: t(c).noColumn(key) }, 400);
    const picked = named ?? Object.keys(columns).filter((key) => columns[key]?.dataType !== "json");
    const omitted = named ? [] : Object.keys(columns).filter((key) => columns[key]?.dataType === "json");
    const withJson = picked.some((key) => columns[key]?.dataType === "json");
    const selection = Object.fromEntries(picked.map((key) => [key, columns[key] as PgColumn]));

    const orders: SQL[] = [];
    for (const term of (query.order ?? "").split(",").map((part) => part.trim()).filter(Boolean)) {
      const descending = term.startsWith("-");
      const key = descending ? term.slice(1) : term;
      const column = columns[key];
      if (!column) return c.json({ error: t(c).noColumn(key) }, 400);
      orders.push(descending ? desc(column) : asc(column));
    }

    const limit = Math.min(Math.max(Number.parseInt(query.limit ?? "20", 10) || 20, 1), withJson ? MAX_JSON_LIMIT : MAX_LIMIT);
    const offset = Math.max(Number.parseInt(query.offset ?? "0", 10) || 0, 0);
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [total] = await db.select({ rows: count() }).from(table).where(where);
    const rows = await db.select(selection).from(table).where(where).orderBy(...orders).limit(limit).offset(offset);
    return c.json({ table: name, total: total?.rows ?? 0, limit, offset, ...(omitted.length > 0 ? { omitted } : {}), rows }, 200);
  });

  return data;
}
