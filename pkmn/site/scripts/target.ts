import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { requireEnv } from "../api/_lib/env.js";

export const previewBucket = "pkmn-site-preview-enbraile";

const localFiles = fileURLToPath(new URL("../data/", import.meta.url));

export function localOrPreview(variable: string, job: string): boolean {
  const file = resolve(requireEnv("SQLITE_PATH"));
  const store = new URL(requireEnv("S3_ENDPOINT")).hostname;
  const remote = [...(file.startsWith(localFiles) && !file.slice(localFiles.length).includes(sep) ? [] : [file]), ...(store === "localhost" || store === "127.0.0.1" ? [] : [store])];
  if (remote.length === 0) return false;
  if (process.env[variable] !== "preview" || requireEnv("S3_BUCKET") !== previewBucket) {
    throw new Error(`Refusing to run the ${job} on ${remote.join(" and ")}: the ${job} is for the local stack, a file in pkmn/site/data/ and a local file store, or for the preview environment with ${variable}=preview and the ${previewBucket} bucket`);
  }
  return true;
}
