import { Dex } from "@pkmn/dex";
import { ArrowLeftRight, Ban, Check, Lock } from "lucide-react";
import { MonSprite } from "@/components/pc/mon-sprite";
import { knownSpriteOfName } from "@/analysis/sprite";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";

const t = messages({
  en: {
    yourPc: "In your PC",
    pcOf: (name: string) => `In ${name}'s PC`,
    evolving: "If you evolve one",
    evolvingOf: "By evolving one",
    from: (name: string) => `Evolve ${name}`,
    missing: "Not in the PC",
    settled: "Done or gone",
    done: "Done",
    gone: "No longer available",
    waiting: "Not yet available",
    noMatch: "No trade matches",
  },
  es: {
    yourPc: "En tu PC",
    pcOf: (name: string) => `En el PC de ${name}`,
    evolving: "Si evolucionas uno",
    evolvingOf: "Evolucionando uno",
    from: (name: string) => `Evoluciona a ${name}`,
    missing: "No están en el PC",
    settled: "Hechos o perdidos",
    done: "Hecho",
    gone: "Ya no está disponible",
    waiting: "Aún no disponible",
    noMatch: "Ningún intercambio coincide",
  },
});

export type TradeRow = {
  map: number;
  pin: string;
  species: string;
  name: string;
  where: string;
  state: "open" | "waiting" | "done" | "gone";
  held: boolean;
  from: string | null;
};

const STATE_ICON = { done: Check, gone: Ban, waiting: Lock };

function Row({ row, picked, onPick }: { row: TradeRow; picked: boolean; onPick: () => void }) {
  const entry = Dex.species.get(row.species);
  const over = row.state === "done" || row.state === "gone";
  const lit = row.held && !over;
  const from = over ? null : row.from;
  const Icon = row.state === "open" ? null : STATE_ICON[row.state];
  return (
    <button
      type="button"
      aria-current={picked ? "true" : undefined}
      onClick={onPick}
      className={cn(
        "flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-transparent px-2 py-1 text-left outline-none hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50",
        lit && "border-spot-trade/50 bg-spot-trade/10",
        from && "border-dashed border-spot-trade/50",
        picked && "border-primary bg-accent",
      )}
    >
      <span className={cn("grid size-11 flex-none place-items-center rounded-md bg-box", over && "opacity-50")}>
        <MonSprite mon={{ sprite: entry.exists ? knownSpriteOfName(entry.name) : null }} className="size-10 object-contain" />
      </span>
      <span className={cn("flex min-w-0 flex-1 flex-col leading-tight", over && "opacity-50")}>
        <span className={cn("truncate font-bold", lit && "text-spot-trade")}>{row.name}</span>
        {from && <span className="truncate text-sm text-spot-trade">{t.from(from)}</span>}
        <span className="truncate text-sm text-muted-foreground">{row.where}</span>
      </span>
      {Icon && row.state !== "open" && <Icon aria-label={t[row.state]} className="size-4 flex-none text-muted-foreground" />}
    </button>
  );
}

export function MapTrades({
  rows,
  trainer,
  picked,
  onPick,
}: {
  rows: TradeRow[];
  trainer: { name: string; you: boolean } | null;
  picked: { map: number; key: string } | null;
  onPick: (row: TradeRow) => void;
}) {
  const over = (row: TradeRow) => row.state === "done" || row.state === "gone";
  const groups = trainer
    ? [
        { key: "held", title: trainer.you ? t.yourPc : t.pcOf(trainer.name), rows: rows.filter((row) => row.held && !over(row)) },
        { key: "evolving", title: trainer.you ? t.evolving : t.evolvingOf, rows: rows.filter((row) => row.from !== null && !over(row)) },
        { key: "missing", title: t.missing, rows: rows.filter((row) => !row.held && row.from === null && !over(row)) },
        { key: "settled", title: t.settled, rows: rows.filter(over) },
      ].filter((group) => group.rows.length > 0)
    : [{ key: "all", title: null, rows }];
  return (
    <div className="min-h-48 flex-1 overflow-y-auto border-t-3 p-1.5">
      {rows.length === 0 && <p className="m-0 px-2 py-3 text-muted-foreground">{t.noMatch}</p>}
      {groups.map((group) => (
        <section key={group.key} aria-label={group.title ?? undefined}>
          {group.title && (
            <h2 className="m-0 flex items-center gap-1.5 px-2 pt-2.5 pb-1 font-sans text-sm font-bold tracking-wide text-muted-foreground uppercase">
              {(group.key === "held" || group.key === "evolving") && <ArrowLeftRight aria-hidden="true" className="size-3.5 text-spot-trade" />}
              <span className="flex-1">{group.title}</span>
              <span className="tabular-nums">{group.rows.length}</span>
            </h2>
          )}
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {group.rows.map((row) => (
              <li key={`${row.map}:${row.pin}:${row.species}`}>
                <Row row={row} picked={picked?.map === row.map && picked.key === row.pin} onPick={() => onPick(row)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
