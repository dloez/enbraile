import { type Lang, locale, messages } from "../../shared/i18n";

const t = messages({
  en: {
    never: "Never synced",
    now: "Synced just now",
    minutes: (n: number) => `Synced ${n} min ago`,
    hours: (n: number) => `Synced ${n} h ago`,
    on: (date: string) => `Synced ${date}`,
  },
  es: {
    never: "Sin sincronizar",
    now: "Sincronizado ahora mismo",
    minutes: (n: number) => `Sincronizado hace ${n} min`,
    hours: (n: number) => `Sincronizado hace ${n} h`,
    on: (date: string) => `Sincronizado el ${date}`,
  },
});

export function syncedAgo(at: string | null, now: Date = new Date()): string {
  if (at === null) return t.never;
  const date = new Date(at);
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return t.now;
  if (minutes < 60) return t.minutes(minutes);
  if (minutes < 24 * 60) return t.hours(Math.floor(minutes / 60));
  return t.on(date.toLocaleDateString(locale, { day: "numeric", month: "short" }));
}

export function playTime(seconds: number | null): string {
  if (seconds === null) return "—";
  const minutes = Math.floor(seconds / 60);
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}

const COUNT_WORDS: Readonly<Record<Lang, readonly string[]>> = {
  en: ["none", "one", "two", "three", "four", "five", "six", "seven", "eight"],
  es: ["ninguno", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho"],
};

export function countWord(n: number, lang: Lang): string {
  return COUNT_WORDS[lang][n] ?? String(n);
}

export function pointsText(points: number): string {
  return points.toLocaleString(locale, { maximumFractionDigits: 2, useGrouping: false });
}

export function money(amount: number | null): string {
  return amount === null ? "—" : `₽${amount.toLocaleString(locale)}`;
}

export function ordinal(n: number, lang: Lang): string {
  if (lang === "es") return `${n}.º`;
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${suffix}`;
}
