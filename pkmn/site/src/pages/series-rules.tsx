import { TriangleAlert } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef } from "react";
import { SeriesRulesFrame } from "@/components/page-frames";
import { readPage } from "@/components/page";
import { Rules } from "@/components/rules";
import { cn } from "@/lib/utils";
import { Band } from "@/rules/band";
import { Enforced, OnlyCard } from "@/rules/enforced";
import { gameEntries, GameInfo } from "@/rules/game-info";
import { type Entry, RulesSidebar } from "@/rules/sidebar";
import { t } from "@/rules/text";
import { badgeSet } from "@/series/badge-sets";
import { useSeries } from "@/series/series-context";
import { sectionsOf } from "../../shared/headings";
import { lang, messages } from "../../shared/i18n";
import { CARD_IDS, cardAnchor, rulesIn, type SeriesRulesPage as Page } from "../../shared/series-rules";

const plain = messages({ en: { rules: "Rules" }, es: { rules: "Reglas" } });

function entriesOf(page: Page): Entry[] {
  const rules = rulesIn(lang, page);
  return [
    ...(page.settings ? [{ id: "enforced", text: t.sections.enforced, level: 1 } as const, ...CARD_IDS.map((id) => ({ id: cardAnchor(id), text: t.cards[id], level: 2 }) as const)] : []),
    ...(rules.trim() !== "" ? [{ id: "yours", text: page.settings ? t.sections.yours : plain.rules, level: 1 } as const, ...sectionsOf(rules).map(({ id, text, depth }) => ({ id, text, level: depth === 2 ? 2 : 3 }) as const)] : []),
    { id: "game", text: t.sections.game, level: 1 },
    ...gameEntries(page),
  ];
}

export function SeriesRulesPage() {
  const main = useRef<HTMLDivElement>(null);
  const { rules: page, rulesError: error, readRules } = useSeries();
  const whole = useDeferredValue(page !== null, false);

  const entries = useMemo(() => (page ? entriesOf(page) : []), [page]);

  useEffect(readRules, [readRules]);

  useEffect(() => {
    if (whole && window.location.hash) document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView();
  }, [whole]);

  if (error && !page) {
    return (
      <main className={cn(readPage, "py-7 sm:py-9")}>
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      </main>
    );
  }
  if (!page) return <SeriesRulesFrame />;

  const rules = rulesIn(lang, page);
  const rulesTitle = page.settings ? t.sections.yours : plain.rules;
  return (
    <main className="flex flex-1 flex-col">
      {(page.settings || page.state === "draft") && (
        <div className={cn(readPage, "flex-none gap-2 py-5 sm:py-6")}>
          {page.settings && (
            <div role="note" className="flex items-center gap-3.5 rounded-2xl border-3 border-warning bg-warning-soft px-4 py-3.5 text-warning-ink sm:gap-4.5 sm:px-6">
              <TriangleAlert aria-hidden="true" className="size-8 flex-none text-warning sm:size-10" />
              <div className="flex min-w-0 flex-col gap-1 leading-snug">
                <p className="m-0 text-lg font-extrabold sm:text-xl">{t.mayChange}</p>
                <p className="m-0 text-base font-bold">{t.mayChangeHow}</p>
              </div>
            </div>
          )}
          {page.state === "draft" && <p className="m-0 self-start rounded-md bg-ink px-2.5 py-1 text-[0.9375rem] text-foreground">{t.draftNote}</p>}
        </div>
      )}
      <div className="relative flex flex-1 flex-col">
        <div className="pointer-events-none absolute inset-0 z-10 mx-auto w-full max-w-344">
          <RulesSidebar page={page} entries={entries} within={main} ready={whole} />
        </div>
        <div ref={main} className="flex flex-1 flex-col">
          {page.settings && (
            <Band id="enforced" title={t.sections.enforced} aside={t.version(page.settings.version)}>
              <OnlyCard value={whole ? null : CARD_IDS[0]}>
                <Enforced settings={page.settings.settings} rewardItems={page.rewardItems} levelCaps={page.levelCaps} badges={badgeSet(page.game?.name ?? null)} />
              </OnlyCard>
            </Band>
          )}
          {(whole || !page.settings) && rules.trim() !== "" && (
            <Band id="yours" title={rulesTitle}>
              <Rules rules={rules} />
            </Band>
          )}
          {whole && (
            <Band id="game" title={t.sections.game}>
              <GameInfo page={page} />
            </Band>
          )}
        </div>
      </div>
    </main>
  );
}
