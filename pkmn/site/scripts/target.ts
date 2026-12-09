import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { requireEnv } from "../api/_lib/env.js";

const localFiles = fileURLToPath(new URL("../data/", import.meta.url));

export function requireLocal(job: string): void {
  const file = resolve(requireEnv("SQLITE_PATH"));
  const stores = [requireEnv("S3_ENDPOINT"), ...(process.env.S3_PUBLIC_ENDPOINT ? [process.env.S3_PUBLIC_ENDPOINT] : [])].map((url) => new URL(url).hostname);
  const remote = [...(file.startsWith(localFiles) && !file.slice(localFiles.length).includes(sep) ? [] : [file]), ...stores.filter((store) => store !== "localhost" && store !== "127.0.0.1")];
  if (remote.length > 0) throw new Error(`Refusing to run the ${job} on ${remote.join(" and ")}: the ${job} is for the local stack, a file in pkmn/site/data/ and a local file store`);
}
