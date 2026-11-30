import { Hono } from "hono";
import { requireAdmin } from "./admin.js";

type Route = { method: string; path: string; handler: unknown };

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
    if (path.startsWith("/api/auth/") || path.startsWith("/api/cron/") || path.startsWith("/api/oauth/") || path === "/api/join" || path === "/api/mcp") return "public";
    return "signedIn";
  };
}

export function adminRoutes(routes: () => Route[]) {
  const listing = new Hono();

  listing.use(requireAdmin);

  listing.get("/", (c) => {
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

  return listing;
}
