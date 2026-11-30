import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

export type Target = "local" | "production";

export type Reply = { status: number; ok: boolean; body: unknown; location?: string };

const siteDir = fileURLToPath(new URL("..", import.meta.url));

const envFiles: Record<Target, string> = {
  local: ".env.local",
  production: ".env.mcp-production.local",
};

export function loadTarget(target: Target): { url: string; username: string; password: string; envFile: string } {
  const envFile = `${siteDir}${envFiles[target]}`;
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  else if (target === "production") throw new Error(`${envFile} is missing: it names MCP_SITE_URL, MCP_ADMIN_USERNAME and MCP_ADMIN_PASSWORD for production`);
  const local = target === "local";
  const url = process.env.MCP_SITE_URL || (local ? process.env.BETTER_AUTH_URL || "http://localhost:5173" : "");
  const username = process.env.MCP_ADMIN_USERNAME || (local ? "admin" : "");
  const password = process.env.MCP_ADMIN_PASSWORD || (local ? "admin-password" : "");
  if (!url || !username || !password) throw new Error(`Set MCP_SITE_URL, MCP_ADMIN_USERNAME and MCP_ADMIN_PASSWORD in ${envFile}`);
  if (!local && !url.startsWith("https://")) throw new Error("The production target only talks to an https:// site");
  return { url: url.replace(/\/+$/, ""), username, password, envFile };
}

export function apiPath(path: string): string {
  const trimmed = path.trim().replace(/^\/+/, "");
  return trimmed.startsWith("api/") ? `/${trimmed}` : `/api/${trimmed}`;
}

export class Site {
  private cookies = new Map<string, string>();

  constructor(
    readonly url: string,
    private readonly username: string,
    private readonly password: string,
  ) {}

  private keep(response: Response) {
    for (const line of response.headers.getSetCookie()) {
      const pair = line.split(";")[0] ?? "";
      const at = pair.indexOf("=");
      if (at <= 0) continue;
      const name = pair.slice(0, at).trim();
      const value = pair.slice(at + 1).trim();
      if (value === "" || /max-age=0/i.test(line)) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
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

  async signIn(): Promise<void> {
    this.cookies.clear();
    const response = await this.reach(`${this.url}/api/auth/sign-in/username`, {
      method: "POST",
      headers: this.headers(true),
      body: JSON.stringify({ username: this.username, password: this.password }),
    });
    if (!response.ok) throw new Error(`Admin sign-in as ${this.username} at ${this.url} failed: ${response.status} ${await response.text()}`);
    this.keep(response);
    if (this.cookies.size === 0) throw new Error(`Admin sign-in at ${this.url} set no cookie`);
  }

  async call(method: string, path: string, query?: Record<string, string>, body?: unknown): Promise<Reply> {
    if (this.cookies.size === 0) await this.signIn();
    let reply = await this.send(method, path, query, body);
    if (reply.status === 401) {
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
