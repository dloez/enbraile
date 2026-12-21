import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { says } from "./i18n.js";
import { readerOf } from "./reader.js";
import type { SeriesGate } from "../../shared/series.js";
import { gatesOwed } from "./series-data.js";
import { SYNC_ACTIONS_PATH, SYNC_MILESTONE_PATH, SYNC_PATH, SYNC_RELEASE_PATH, SYNC_SETTINGS_PATH, SYNC_SUBMIT_PATH } from "./sync.js";

const t = says({
  en: {
    signIn: "Sign in first",
    waiting: "Waiting for an admin",
    exam: "Pass the series' rules exam first",
    save: "Upload your save or say you start from the beginning first",
  },
  es: {
    signIn: "Inicia sesión primero",
    waiting: "A la espera de un administrador",
    exam: "Aprueba primero el examen de reglas de la serie",
    save: "Sube primero tu partida o di que empiezas desde el principio",
  },
});

function gameAsks({ req: { method, path } }: Context): boolean {
  const routes = method === "POST" ? [SYNC_PATH, SYNC_MILESTONE_PATH, SYNC_SUBMIT_PATH] : method === "GET" ? [SYNC_SETTINGS_PATH, SYNC_ACTIONS_PATH, SYNC_RELEASE_PATH] : [];
  return routes.some((route) => route.test(path));
}

export const gateRefusal = (c: Context, gate: SeriesGate) => c.json({ error: t(c)[gate], gate }, 403);

const OPEN_PATH = /^\/api\/series\/[^/]+\/(exam|rules)$/;

const SAVE_PATHS = [/^\/api\/series\/[^/]+\/save-gate$/, /^\/api\/series\/[^/]+\/trainers\/[^/]+\/(upload|upload\/part|file|snapshots)$/];

export const holdGates = createMiddleware<object, "/series/:number/*">(async (c, next) => {
  if (gameAsks(c) || OPEN_PATH.test(c.req.path)) return next();
  const reader = await readerOf(c.req.raw);
  const number = Number(c.req.param("number"));
  const owed = reader && (await gatesOwed(reader)).find((one) => one.number === number);
  if (!owed || (owed.gate === "save" && SAVE_PATHS.some((path) => path.test(c.req.path)))) return next();
  return gateRefusal(c, owed.gate);
});

export const requireAllowed = createMiddleware(async (c, next) => {
  if (c.req.path.startsWith("/api/auth/")) return next();
  if (c.req.path === "/api/health") return next();
  if (c.req.path === "/api/join" || c.req.path === "/api/me") return next();
  if (c.req.path === "/api/showdown/action.php") return next();
  if (c.req.path.startsWith("/api/showdown/players/")) return next();
  if (c.req.path === "/api/showdown/battles") return next();
  if (c.req.path === "/api/showdown/formats") return next();
  if (gameAsks(c)) return next();
  if (c.req.path === "/api/mcp" || c.req.path.startsWith("/api/oauth/")) return next();
  const reader = await readerOf(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  if (!reader.admin && !reader.allowed) return c.json({ error: t(c).waiting }, 403);
  await next();
});
