import { createMiddleware } from "hono/factory";
import { says } from "./i18n.js";
import { readerOf } from "./reader.js";
import { SYNC_ACTIONS_PATH, SYNC_MILESTONE_PATH, SYNC_PATH, SYNC_RELEASE_PATH, SYNC_SETTINGS_PATH, SYNC_SUBMIT_PATH } from "./sync.js";

const t = says({
  en: {
    signIn: "Sign in first",
    waiting: "Waiting for an admin",
  },
  es: {
    signIn: "Inicia sesión primero",
    waiting: "A la espera de un administrador",
  },
});

export const requireAllowed = createMiddleware(async (c, next) => {
  if (c.req.path.startsWith("/api/auth/")) return next();
  if (c.req.path === "/api/health") return next();
  if (c.req.path === "/api/join" || c.req.path === "/api/me") return next();
  if (c.req.path === "/api/showdown/action.php") return next();
  if (c.req.path.startsWith("/api/showdown/players/")) return next();
  if (c.req.path === "/api/showdown/battles") return next();
  if (c.req.path === "/api/showdown/formats") return next();
  if (c.req.method === "POST" && (SYNC_PATH.test(c.req.path) || SYNC_MILESTONE_PATH.test(c.req.path) || SYNC_SUBMIT_PATH.test(c.req.path))) return next();
  if (c.req.method === "GET" && (SYNC_SETTINGS_PATH.test(c.req.path) || SYNC_ACTIONS_PATH.test(c.req.path) || SYNC_RELEASE_PATH.test(c.req.path))) return next();
  if (c.req.path === "/api/mcp" || c.req.path.startsWith("/api/oauth/")) return next();
  const reader = await readerOf(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  if (!reader.admin && !reader.allowed) return c.json({ error: t(c).waiting }, 403);
  await next();
});
