import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";
import { COMPRESSIBLE_CONTENT_TYPE_REGEX } from "hono/compress";
import { createMiddleware } from "hono/factory";

const THRESHOLD = 1024;
const BROTLI_QUALITY = 5;
const GZIP_LEVEL = 6;

const brotli = promisify(brotliCompress);
const gzipped = promisify(gzip);

function encodingFor(header: string | undefined): "br" | "gzip" | null {
  const offered = new Map<string, number>();
  for (const part of (header ?? "").split(",")) {
    const [name = "", ...params] = part.trim().toLowerCase().split(";");
    const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
    offered.set(name, q ? Number(q.slice(2)) || 0 : 1);
  }
  const weight = (name: string) => offered.get(name) ?? offered.get("*") ?? 0;
  if (weight("br") > 0 && weight("br") >= weight("gzip")) return "br";
  return weight("gzip") > 0 ? "gzip" : null;
}

function addVary(headers: Headers) {
  const vary = headers.get("vary");
  if (vary === "*" || (vary && /(?:^|,)\s*accept-encoding\s*(?:,|$)/i.test(vary))) return;
  headers.set("vary", vary ? `${vary}, Accept-Encoding` : "Accept-Encoding");
}

export const compressAnswers = createMiddleware(async (c, next) => {
  await next();
  const res = c.res;
  if (c.req.method === "HEAD" || c.req.path === "/api/health" || res.status < 200 || res.status === 204 || res.status === 206 || res.status >= 300) return;
  if (!res.body || res.headers.has("content-encoding") || /(?:^|,)\s*no-transform\s*(?:,|$)/i.test(res.headers.get("cache-control") ?? "")) return;
  if (!COMPRESSIBLE_CONTENT_TYPE_REGEX.test(res.headers.get("content-type") ?? "")) return;
  const length = Number(res.headers.get("content-length") ?? Number.NaN);
  if (length < THRESHOLD) return;
  addVary(res.headers);
  const encoding = encodingFor(c.req.header("accept-encoding"));
  if (!encoding) return;
  const body = Buffer.from(await res.arrayBuffer());
  const small = body.length < THRESHOLD;
  const sent = small
    ? body
    : encoding === "br"
      ? await brotli(body, { params: { [constants.BROTLI_PARAM_QUALITY]: BROTLI_QUALITY, [constants.BROTLI_PARAM_SIZE_HINT]: body.length } })
      : await gzipped(body, { level: GZIP_LEVEL });
  c.res = new Response(new Uint8Array(sent), { status: res.status, headers: res.headers });
  c.res.headers.set("content-length", String(sent.length));
  if (small) return;
  c.res.headers.set("content-encoding", encoding);
  const etag = c.res.headers.get("etag");
  if (etag && !etag.startsWith("W/")) c.res.headers.set("etag", `W/${etag}`);
});
