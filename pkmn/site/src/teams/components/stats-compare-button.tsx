import { lazy, Suspense, useState } from "react";
import { ChartBarBig } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { Slots, Stocks } from "@/teams/team";
import type { Gen } from "../../../shared/dex";
import type { Mon } from "../../../shared/mon";
import { messages } from "../../../shared/i18n";

const t = messages({
  en: { compare: "Compare stats" },
  es: { compare: "Comparar estadísticas" },
});

export type StatsSource =
  | { kind: "team"; id: string; name: string; slots: Slots; stocks: Stocks }
  | { kind: "box"; id: string; name: string; mons: readonly Mon[] };

export const slotKey = (team: string, slot: number) => `${team}:${slot}`;

export const boxKey = (box: string, index: number) => `${box}#${index}`;

const StatsCompareDialog = lazy(() => import("@/teams/components/stats-compare").then((m) => ({ default: m.StatsCompareDialog })));

export function CompareStatsButton({
  gen,
  sources,
  start,
  disabled,
  className,
}: {
  gen: Gen;
  sources: readonly StatsSource[];
  start: readonly string[] | "all";
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setLoaded(true);
          setOpen(true);
        }}
        className={buttonVariants({ className: className ?? "min-h-12" })}
      >
        <ChartBarBig className="size-4" aria-hidden="true" />
        {t.compare}
      </button>
      {loaded && (
        <Suspense fallback={null}>
          <StatsCompareDialog open={open} onClose={() => setOpen(false)} gen={gen} sources={sources} start={start} />
        </Suspense>
      )}
    </>
  );
}
