import type { Context } from "hono";
import { Hono } from "hono";
import { forget, HomeUnavailable, homeUrl, sessionCookies } from "./home.js";
import { clientAddress } from "./limits.js";

const RELAYED = new Set(["POST /sign-in/social", "POST /sign-in/username", "POST /sign-out", "GET /dev/sign-in"]);

const FORWARDED = ["cookie", "origin", "referer", "content-type", "accept", "accept-language", "user-agent"];

async function relay(c: Context): Promise<Response> {
  const url = new URL(c.req.url);
  const path = url.pathname.replace(/^\/api\/auth/, "");
  if (!RELAYED.has(`${c.req.method} ${path}`)) return c.json({ error: "Not found" }, 404);
  const headers = new Headers();
  for (const name of FORWARDED) {
    const value = c.req.header(name);
    if (value) headers.set(name, value);
  }
  const address = clientAddress(c);
  if (address) headers.set("x-forwarded-for", address);
  let response: Response;
  try {
    response = await fetch(homeUrl(`/api/auth${path}${url.search}`), {
      method: c.req.method,
      headers,
      body: c.req.method === "GET" ? undefined : await c.req.arrayBuffer(),
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    throw new HomeUnavailable(error instanceof Error ? error.message : String(error));
  }
  if (path === "/sign-out") forget(`cookie:${sessionCookies(c.req.header("cookie"))}`);
  const out = new Headers();
  for (const name of ["content-type", "location", "cache-control"]) {
    const value = response.headers.get(name);
    if (value) out.set(name, value);
  }
  for (const cookie of response.headers.getSetCookie()) out.append("set-cookie", cookie);
  return new Response(response.body, { status: response.status, headers: out });
}

export const signIn = new Hono();

signIn.on(["GET", "POST"], "/*", relay);
