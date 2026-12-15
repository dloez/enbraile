import { rm } from "node:fs/promises";
import { build } from "esbuild";

const output = "dist-api";

await rm(output, { recursive: true, force: true });

await build({
  entryPoints: { server: "api/_lib/server.ts", sweep: "scripts/sweep.ts", "item-maps": "scripts/item-maps.ts" },
  bundle: true,
  minify: true,
  splitting: true,
  platform: "node",
  format: "esm",
  target: "node24",
  outdir: output,
  outExtension: { ".js": ".mjs" },
  external: ["better-sqlite3"],
  legalComments: "none",
  banner: { js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);' },
  logLevel: "warning",
});
