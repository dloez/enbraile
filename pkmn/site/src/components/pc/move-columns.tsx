import { ArrowDown, ArrowUp } from "lucide-react";
import type { Sort, SortKey } from "@/components/pc/move-sort";
import { cn } from "@/lib/utils";
import { messages } from "../../../shared/i18n";

const t = messages({
  en: { sortBy: (name: string) => `Sort by ${name}`, category: "Category", pow: "Pow", power: "Power", acc: "Acc", accuracy: "Accuracy" },
  es: { sortBy: (name: string) => `Ordenar por ${name}`, category: "Categoría", pow: "Pot", power: "Potencia", acc: "Prec", accuracy: "Precisión" },
});

export function ColumnNames({ sort, onSort }: { sort: Sort; onSort: (key: SortKey) => void }) {
  const columns: [SortKey, string, string][] = [
    ["category", t.category, t.category],
    ["power", t.pow, t.power],
    ["accuracy", t.acc, t.accuracy],
  ];
  return (
    <>
      {columns.map(([key, short, full]) => {
        const on = sort?.key === key;
        const Arrow = sort?.dir === "asc" ? ArrowUp : ArrowDown;
        return (
          <button
            key={key}
            type="button"
            aria-label={t.sortBy(full)}
            aria-pressed={on}
            onClick={() => onSort(key)}
            className={cn(
              "flex w-full cursor-pointer flex-col items-center gap-0.5 rounded-md border-none px-0.5 pt-1 pb-0.5 font-heading text-[1.3125rem] leading-none whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              on ? "bg-face text-primary" : "bg-transparent text-muted-foreground hover:bg-face hover:text-foreground",
            )}
          >
            {short}
            <Arrow aria-hidden="true" className={cn("size-3 flex-none", !on && "invisible")} strokeWidth={3} />
          </button>
        );
      })}
    </>
  );
}
