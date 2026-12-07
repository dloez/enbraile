import { createMiddleware } from "hono/factory";
import { says } from "./i18n.js";
import { readerOf } from "./reader.js";

const t = says({
  en: {
    signIn: "Sign in first",
    adminsOnly: "Admins only",
  },
  es: {
    signIn: "Inicia sesión primero",
    adminsOnly: "Solo para administradores",
  },
});

export const requireAdmin = createMiddleware(async (c, next) => {
  const reader = await readerOf(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  if (!reader.admin) return c.json({ error: t(c).adminsOnly }, 403);
  await next();
});
