import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { homedir } from "node:os";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

export type Target = "local" | "production";

export type Reply = { status: number; ok: boolean; body: unknown; location?: string };

type Password = { username: string; password: string };

const siteDir = fileURLToPath(new URL("..", import.meta.url));
const PRODUCTION_URL = "https://pkmn.enbraile.vip";
const APPROVAL_WAIT_MS = 120_000;
const LISTEN_MS = 10 * 60_000;

export function loadTarget(target: Target): { url: string; password: Password | null } {
  if (target === "local") {
    const envFile = `${siteDir}.env.local`;
    if (existsSync(envFile)) process.loadEnvFile(envFile);
    const url = process.env.MCP_SITE_URL || process.env.BETTER_AUTH_URL || "http://localhost:5173";
    return { url: url.replace(/\/+$/, ""), password: { username: process.env.MCP_ADMIN_USERNAME || "admin", password: process.env.MCP_ADMIN_PASSWORD || "admin-password" } };
  }
  return { url: PRODUCTION_URL, password: null };
}

export function apiPath(path: string): string {
  const trimmed = path.trim().replace(/^\/+/, "");
  return trimmed.startsWith("api/") ? `/${trimmed}` : `/api/${trimmed}`;
}

function openBrowser(url: string) {
  const wsl = existsSync("/proc/version") && /microsoft/i.test(readFileSync("/proc/version", "utf8"));
  const [command, args] = process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["explorer.exe", [url]] : wsl ? ["explorer.exe", [url]] : ["xdg-open", [url]];
  const child = spawn(command as string, args as string[], { stdio: "ignore", detached: true });
  child.on("error", () => undefined);
  child.unref();
}

function page(title: string, text: string): string {
  return `<!doctype html><meta charset="utf-8"><title>${title}</title><body style="font-family:sans-serif;background:#111;color:#eee;display:grid;place-items:center;height:90vh"><div><h1>${title}</h1><p>${text}</p></div>`;
}

export class Site {
  private cookies = new Map<string, string>();
  private pending: Promise<void> | null = null;
  private listening: { server: Server; url: string; done: Promise<void> } | null = null;
  private readonly store: string;

  constructor(
    readonly url: string,
    private readonly password: Password | null,
  ) {
    this.store = `${homedir()}/.config/enbraile/pkmn-site-mcp/${new URL(url).host.replace(/[^A-Za-z0-9.-]/g, "_")}.json`;
    if (!password && existsSync(this.store)) {
      const saved = JSON.parse(readFileSync(this.store, "utf8")) as Record<string, string>;
      this.cookies = new Map(Object.entries(saved));
    }
  }

  get signedIn(): boolean {
    return this.cookies.size > 0;
  }

  private save() {
    if (this.password) return;
    mkdirSync(dirname(this.store), { recursive: true, mode: 0o700 });
    writeFileSync(this.store, JSON.stringify(Object.fromEntries(this.cookies)), { mode: 0o600 });
  }

  private keep(response: Response) {
    let changed = false;
    for (const line of response.headers.getSetCookie()) {
      const pair = line.split(";")[0] ?? "";
      const at = pair.indexOf("=");
      if (at <= 0) continue;
      const name = pair.slice(0, at).trim();
      const value = pair.slice(at + 1).trim();
      if (value === "" || /max-age=0/i.test(line)) changed = this.cookies.delete(name) || changed;
      else if (this.cookies.get(name) !== value) {
        this.cookies.set(name, value);
        changed = true;
      }
    }
    if (changed) this.save();
  }

  private headers(json: boolean): Record<string, string> {
    const headers: Record<string, string> = { origin: this.url, accept: "application/json", "accept-language": "en" };
    if (json) headers["content-type"] = "application/json";
    if (this.cookies.size > 0) headers.cookie = [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
    return headers;
  }

  private async reach(url: string, init: RequestInit): Promise<Response> {
    try {
      return await fetch(url, init);
    } catch (error) {
      const local = /\/\/(localhost|127\.0\.0\.1)[:/]/.test(this.url);
      throw new Error(`Could not reach ${this.url}${local ? ": start the site with npm run dev in pkmn/site" : ""} (${error instanceof Error ? error.message : String(error)})`);
    }
  }

  private async post(path: string, body: unknown): Promise<Response> {
    const response = await this.reach(`${this.url}${path}`, { method: "POST", headers: this.headers(true), body: JSON.stringify(body) });
    this.keep(response);
    return response;
  }

  private async passwordSignIn(password: Password) {
    this.cookies.clear();
    const response = await this.post("/api/auth/sign-in/username", { username: password.username, password: password.password });
    if (!response.ok) throw new Error(`Admin sign-in as ${password.username} at ${this.url} failed: ${response.status} ${await response.text()}`);
    if (this.cookies.size === 0) throw new Error(`Admin sign-in at ${this.url} set no cookie`);
  }

  private async listen(): Promise<{ url: string; done: Promise<void> }> {
    if (this.listening) return this.listening;
    const verifier = randomBytes(32).toString("base64url");
    const pkce = createHash("sha256").update(verifier).digest("base64url");
    const nonce = randomBytes(24).toString("base64url");
    let finish: (error?: Error) => void = () => undefined;
    const done = new Promise<void>((resolve, reject) => {
      finish = (error) => (error ? reject(error) : resolve());
    });
    done.catch(() => undefined);
    const server = createServer(async (request, response) => {
      const asked = new URL(request.url ?? "/", "http://127.0.0.1");
      if (asked.pathname !== "/callback") {
        response.writeHead(404).end();
        return;
      }
      const code = asked.searchParams.get("code");
      if (!code || asked.searchParams.get("nonce") !== nonce) {
        response.writeHead(400, { "content-type": "text/html; charset=utf-8" }).end(page("Sign-in refused", "This sign-in link is not the one Claude Code opened. Ask it to sign in again."));
        return;
      }
      try {
        this.cookies.clear();
        const reply = await this.post("/api/auth/mcp/token", { code, verifier });
        if (!reply.ok || this.cookies.size === 0) throw new Error(`The site refused the sign-in code: ${reply.status} ${await reply.text()}`);
        response.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(page("Claude Code is signed in", "You can close this tab."));
        finish();
      } catch (error) {
        response.writeHead(500, { "content-type": "text/html; charset=utf-8" }).end(page("Sign-in failed", error instanceof Error ? error.message : String(error)));
        finish(error instanceof Error ? error : new Error(String(error)));
      }
      server.close();
      this.listening = null;
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as { port: number }).port;
    const url = `${this.url}/admin/mcp?${new URLSearchParams({ port: String(port), pkce, nonce })}`;
    const timer = setTimeout(() => {
      server.close();
      this.listening = null;
      finish(new Error("The browser sign-in expired; call a tool again to open a new one"));
    }, LISTEN_MS);
    timer.unref();
    this.listening = { server, url, done };
    console.error(`Sign in to ${this.url} at ${url}`);
    if (process.env.MCP_OPEN_BROWSER !== "0") openBrowser(url);
    return this.listening;
  }

  private async browserSignIn() {
    const { url, done } = await this.listen();
    let timer: NodeJS.Timeout | undefined;
    const waited = new Promise<"late">((resolve) => {
      timer = setTimeout(() => resolve("late"), APPROVAL_WAIT_MS);
    });
    const outcome = await Promise.race([done.then(() => "done" as const), waited]);
    clearTimeout(timer);
    if (outcome === "late") throw new Error(`Sign in at ${url} in your browser and press Allow, then call the tool again. The link stays open for ten minutes.`);
  }

  private async signIn() {
    this.pending ??= (this.password ? this.passwordSignIn(this.password) : this.browserSignIn()).finally(() => {
      this.pending = null;
    });
    await this.pending;
  }

  async signOut(): Promise<string> {
    if (this.cookies.size > 0) await this.post("/api/auth/sign-out", {}).catch(() => undefined);
    this.cookies.clear();
    if (existsSync(this.store)) rmSync(this.store);
    return `Signed out of ${this.url}`;
  }

  async call(method: string, path: string, query?: Record<string, string>, body?: unknown): Promise<Reply> {
    if (this.cookies.size === 0) await this.signIn();
    let reply = await this.send(method, path, query, body);
    if (reply.status === 401) {
      this.cookies.clear();
      this.save();
      await this.signIn();
      reply = await this.send(method, path, query, body);
    }
    return reply;
  }

  private async send(method: string, path: string, query?: Record<string, string>, body?: unknown): Promise<Reply> {
    const search = query && Object.keys(query).length > 0 ? `?${new URLSearchParams(query)}` : "";
    const response = await this.reach(`${this.url}${apiPath(path)}${search}`, {
      method,
      headers: this.headers(body !== undefined),
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "manual",
    });
    this.keep(response);
    const location = response.headers.get("location") ?? undefined;
    const type = response.headers.get("content-type") ?? "";
    let parsed: unknown;
    if (type.includes("json")) parsed = await response.json().catch(() => null);
    else if (type.startsWith("text/") || type === "") parsed = await response.text();
    else parsed = `<${type}, ${response.headers.get("content-length") ?? "?"} bytes>`;
    return { status: response.status, ok: response.ok, body: parsed, ...(location ? { location } : {}) };
  }
}
