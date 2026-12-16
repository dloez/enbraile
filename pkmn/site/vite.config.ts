import { type ChildProcess, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const apiPort = process.env.API_PORT || "8787";

const homeDir = process.env.HOME_SITE_DIR ? fileURLToPath(new URL(`${process.env.HOME_SITE_DIR.replace(/\/+$/, "")}/`, new URL("./", import.meta.url))) : undefined;

function devHome(): ChildProcess | undefined {
  if (!homeDir) return undefined;
  if (!existsSync(`${homeDir}.env.local`)) {
    console.warn(`No .env.local in ${homeDir}: home's API is not started, so nobody can sign in`);
    return undefined;
  }
  return spawn(`${homeDir}node_modules/.bin/tsx`, ["watch", "--clear-screen=false", "--env-file-if-exists=.env.local", "api/_lib/server.ts"], {
    cwd: homeDir,
    stdio: "inherit",
    env: { PATH: process.env.PATH, HOME: process.env.HOME },
  });
}

function devApi(): Plugin {
  let api: ChildProcess | undefined;
  let home: ChildProcess | undefined;
  const stop = () => {
    api?.kill();
    home?.kill();
    api = undefined;
    home = undefined;
  };
  return {
    name: "dev-api",
    apply: "serve",
    configureServer(server) {
      api = spawn(
        fileURLToPath(new URL("./node_modules/.bin/tsx", import.meta.url)),
        ["watch", "--clear-screen=false", "scripts/dev-api.ts"],
        { stdio: "inherit", env: { ...process.env, API_PORT: apiPort } },
      );
      home = devHome();
      server.httpServer?.on("close", stop);
      process.once("exit", stop);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
  build: {
    chunkSizeWarningLimit: 3300,
  },
  server: {
    fs: {
      allow: [".", "../../docs/pkmn/series"],
    },
    proxy: {
      "/api": `http://localhost:${apiPort}`,
      "/.well-known": `http://localhost:${apiPort}`,
    },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
