import { useState } from "react";
import { cn } from "@/lib/utils";
import { locale, messages } from "../../shared/i18n";
import { SHINY_SCALE } from "../../shared/series-settings";

const t = messages({
  en: {
    oneIn: "1 in",
    never: "never",
    pace: "Wild battles a stretch",
    perRun: "Shinies a run",
    atLeastOne: "At least one",
    atCap: (cap: number) => `Reach the cap of ${cap}`,
    paces: ["light", "series 1", "dense"],
  },
  es: {
    oneIn: "1 entre",
    never: "nunca",
    pace: "Combates salvajes por tramo",
    perRun: "Shinies por partida",
    atLeastOne: "Al menos uno",
    atCap: (cap: number) => `Llegan al límite de ${cap}`,
    paces: ["ligero", "serie 1", "denso"],
  },
});

const PACES = [24, 40, 55] as const;

const STRETCHES = 13;

const LADDER_MOST = 8;

export const RISES = {
  wild: { base: "wildShinyBase", rise: "wildShinyRise", best: "wildShinyMax", on: "wildShinyRiseOn" },
  egg: { base: "eggShinyBase", rise: "eggShinyRise", best: "eggShinyMax", on: "eggShinyRiseOn" },
} as const;

export type RiseKind = keyof typeof RISES;

export function reachOf(base: number, best: number, rise: number): number {
  return rise > 0 && best > base ? Math.ceil((best - base) / rise) : 1;
}

export function riseFor(base: number, best: number, steps: number): number {
  return best > base ? Math.ceil((best - base) / steps) : 0;
}

export function oneIn(raw: number): number | null {
  return raw > 0 ? Math.round(SHINY_SCALE / raw) : null;
}

function rate(raw: number): string {
  const n = oneIn(raw);
  return n === null ? t.never : `1/${n.toLocaleString(locale)}`;
}

export function OddsField({ label, value, disabled, onChange }: { label: string; value: number; disabled?: boolean; onChange: (raw: number) => void }) {
  const [text, setText] = useState(Number.isFinite(value) && value > 0 ? String(oneIn(value)) : "");
  const n = Number(text);
  const invalid = text.trim() === "" || !Number.isInteger(n) || n < 1 || n > SHINY_SCALE;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="text-muted-foreground">{t.oneIn}</span>
      <input
        aria-label={label}
        inputMode="numeric"
        value={text}
        disabled={disabled}
        aria-invalid={invalid}
        onChange={(event) => {
          setText(event.target.value);
          const next = Number(event.target.value);
          onChange(event.target.value.trim() !== "" && Number.isInteger(next) && next >= 1 && next <= SHINY_SCALE ? Math.round(SHINY_SCALE / next) : Number.NaN);
        }}
        className="h-10 w-20 rounded-[9px] border-2 border-cell-hi bg-ink px-2 text-right font-sans text-[1.0625rem] leading-none font-bold text-white tabular-nums outline-none focus:border-primary focus:ring-3 focus:ring-ring/30 disabled:border-cell disabled:text-muted-foreground aria-invalid:border-destructive"
      />
    </span>
  );
}

function steps(base: number, rise: number, best: number, on: boolean): number[] {
  if (![base, rise, best].every(Number.isFinite)) return [];
  if (!on || rise <= 0 || best <= base) return [base];
  const out: number[] = [];
  for (let k = 0; k < LADDER_MOST; k++) {
    const at = Math.min(base + rise * k, best);
    out.push(at);
    if (at >= best) break;
  }
  return out;
}

export function ladderText(base: number, rise: number, best: number): string {
  const ladder = steps(base, rise, best, true);
  return ladder.map((at, k) => `${k === ladder.length - 1 ? `${k}+` : k} → ${rate(at)}`).join(", ");
}

export function ShinyLadder({ base, rise, best, on }: { base: number; rise: number; best: number; on: boolean }) {
  const ladder = steps(base, rise, best, on);
  if (ladder.length < 2) return null;
  const top = Math.max(...ladder);
  return (
    <span className="grid w-full gap-1.5" style={{ gridTemplateColumns: `repeat(${ladder.length}, minmax(0, 1fr))` }}>
        {ladder.map((at, k) => (
          <span key={k} className="flex flex-col gap-1">
            <span className="flex h-14 items-end rounded-md bg-ink">
              <span className="w-full rounded-md bg-yellow" style={{ height: `${Math.max(8, (at / top) * 100)}%` }} />
            </span>
            <span className="text-center text-[0.9375rem] font-bold text-white tabular-nums">{rate(at)}</span>
            <span className="text-center text-[0.8125rem] text-muted-foreground">{k === ladder.length - 1 ? `${k}+` : k}</span>
          </span>
        ))}
    </span>
  );
}

type Run = { perRun: number; atLeastOne: number; atCap: number };

function simulate(base: number, rise: number, best: number, on: boolean, cap: number, pace: number): Run {
  let states = new Map<string, number>([["0,0", 1]]);
  const add = (map: Map<string, number>, g: number, n: number, p: number) => map.set(`${g},${n}`, (map.get(`${g},${n}`) ?? 0) + p);
  for (let stretch = 0; stretch < STRETCHES; stretch++) {
    if (stretch > 0) {
      const next = new Map<string, number>();
      for (const [key, p] of states) {
        const [g, n] = key.split(",").map(Number) as [number, number];
        add(next, Math.min(g + 1, STRETCHES), n, p);
      }
      states = next;
    }
    for (let battle = 0; battle < pace; battle++) {
      const next = new Map<string, number>();
      for (const [key, p] of states) {
        const [g, n] = key.split(",").map(Number) as [number, number];
        if (n >= cap) {
          add(next, g, n, p);
          continue;
        }
        const r = Math.min(base + (on ? rise * g : 0), Math.max(best, base)) / SHINY_SCALE;
        add(next, 0, n + 1, p * r);
        add(next, g, n, p * (1 - r));
      }
      states = next;
    }
  }
  let perRun = 0;
  let atLeastOne = 0;
  let atCap = 0;
  for (const [key, p] of states) {
    const n = Number(key.split(",")[1]);
    perRun += n * p;
    if (n >= 1) atLeastOne += p;
    if (n >= cap) atCap += p;
  }
  return { perRun, atLeastOne, atCap };
}

const percent = (p: number) => `${Math.round(p * 100)}%`;

export function ShinyEstimate({ base, rise, best, on, cap }: { base: number; rise: number; best: number; on: boolean; cap: number }) {
  if (![base, rise, best, cap].every(Number.isFinite) || cap < 1) return null;
  const runs = PACES.map((pace) => simulate(base, rise, best, on, cap, pace));
  const rows: [string, (run: Run) => string][] = [
    [t.perRun, (run) => run.perRun.toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })],
    [t.atLeastOne, (run) => percent(run.atLeastOne)],
    [t.atCap(cap), (run) => percent(run.atCap)],
  ];
  return (
    <table className="w-full border-collapse text-[0.9375rem] tabular-nums">
      <thead>
        <tr className="text-[0.8125rem] text-muted-foreground">
          <th className="pb-1 text-left font-normal">{t.pace}</th>
          {PACES.map((pace, at) => (
            <th key={pace} className="pb-1 text-right font-normal">
              <span className="block font-bold text-white">{pace}</span>
              <span className="whitespace-nowrap">{t.paces[at]}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label} className="border-t-2 border-cell">
            <th className="py-1.5 text-left font-bold text-white">{label}</th>
            {runs.map((run, at) => (
              <td key={at} className={cn("py-1.5 text-right font-bold", at === 1 ? "text-yellow" : "text-white")}>
                {value(run)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
