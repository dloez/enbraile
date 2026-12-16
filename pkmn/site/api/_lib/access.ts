import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { says } from "./i18n.js";
import { readerOf } from "./reader.js";
import { examsOwed } from "./series-data.js";
import { SYNC_ACTIONS_PATH, SYNC_MILESTONE_PATH, SYNC_PATH, SYNC_RELEASE_PATH, SYNC_SETTINGS_PATH, SYNC_SUBMIT_PATH } from "./sync.js";

const t = says({
  en: {
    signIn: "Sign in first",
    waiting: "Waiting for an admin",
    exam: "Pass the series' rules exam first",
  },
  es: {
    signIn: "Inicia sesión primero",
    waiting: "A la espera de un administrador",
    exam: "Aprueba primero el examen de reglas de la serie",
  },
});

function gameAsks({ req: { method, path } }: Context): boolean {
  const routes = method === "POST" ? [SYNC_PATH, SYNC_MILESTONE_PATH, SYNC_SUBMIT_PATH] : method === "GET" ? [SYNC_SETTINGS_PATH, SYNC_ACTIONS_PATH, SYNC_RELEASE_PATH] : [];
  return routes.some((route) => route.test(path));
}

export const examRefusal = (c: Context) => c.json({ error: t(c).exam, gate: "exam" }, 403);

const EXAM_PATH = /^\/api\/series\/[^/]+\/exam$/;

export const holdGates = createMiddleware<object, "/series/:number/*">(async (c, next) => {
  if (gameAsks(c) || EXAM_PATH.test(c.req.path)) return next();
  const reader = await readerOf(c.req.raw);
  const number = Number(c.req.param("number"));
  if (reader && (await examsOwed(reader)).some((one) => one.number === number)) return examRefusal(c);
  await next();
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
