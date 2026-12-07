import { prefetch } from "@/lib/api";
import { loadDexText } from "@/i18n/dex";
import { lang } from "../shared/i18n";

document.documentElement.lang = lang;

prefetch("/me");
prefetch("/series");
prefetch("/series/owed");

await loadDexText();
await import("./boot");
