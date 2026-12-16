import { useDeferredValue, useEffect, useRef } from "react";
import { buttonClass } from "@/components/controls";
import { SeriesRulesFrame } from "@/components/page-frames";
import { readPage } from "@/components/page";
import { Rules } from "@/components/rules";
import { cn } from "@/lib/utils";
import { Enforced, OnlyCard } from "@/rules/enforced";
import { GameInfo } from "@/rules/game-info";
import { RulesSearch } from "@/rules/search";
import { t } from "@/rules/text";
import { useSeries } from "@/series/series-context";
import { lang, messages } from "../../shared/i18n";
import { CARD_IDS, rulesIn } from "../../shared/series-rules";

const plain = messages({ en: { rules: "Rules" }, es: { rules: "Reglas" } });

const titleClass = "m-0 font-heading text-[2.125rem] font-normal sm:text-4xl";

export function SeriesRulesPage() {
  const main = useRef<HTMLElement>(null);
  const { rules: page, rulesError: error, readRules } = useSeries();
  const whole = useDeferredValue(page !== null, false);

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
  const links = [page.settings && (["enforced", t.sections.enforced] as const), rules.trim() !== "" && (["yours", rulesTitle] as const), ["game", t.sections.game] as const].filter((link) => !!link);
  return (
      <main ref={main} className="flex flex-col gap-6 pt-5 pb-6 sm:gap-8 sm:pt-6">
        <div className={cn(readPage, "flex-none gap-3")}>
          {page.state === "draft" && <p className="m-0 self-start rounded-md bg-ink px-2.5 py-1 text-[0.9375rem] text-foreground">{t.draftNote}</p>}
          <nav aria-label={t.sectionsLabel} className="flex flex-wrap gap-2 sm:gap-2.5">
            {links.map(([id, label]) => (
              <a key={id} href={`#${id}`} className={buttonClass}>
                {label}
              </a>
            ))}
          </nav>
        </div>
        <RulesSearch within={main} />
        {page.settings && (
          <section id="enforced" aria-labelledby="enforced-title" className={cn(readPage, "flex-none scroll-mt-4 gap-3 sm:gap-3.5")}>
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h2 id="enforced-title" className={titleClass}>
                {t.sections.enforced}
              </h2>
              <span className="font-heading text-xl text-muted-foreground">{t.version(page.settings.version)}</span>
            </div>
            <p className="m-0 max-w-[75ch] text-subtle">{t.enforcedNote}</p>
            <p className="m-0 max-w-[75ch] rounded-lg border-3 border-yellow px-3.5 py-2.5 font-bold text-white">{t.mayChange}</p>
            <nav aria-label={t.sections.enforced} className="flex flex-wrap gap-x-4 gap-y-1 text-[0.9375rem]">
              {CARD_IDS.map((id) => (
                <a key={id} href={`#rule-${id}`} className="py-1 font-bold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                  {t.cards[id]}
                </a>
              ))}
            </nav>
            <OnlyCard value={whole ? null : CARD_IDS[0]}>
              <Enforced settings={page.settings.settings} rewardItems={page.rewardItems} levelCaps={page.levelCaps} />
            </OnlyCard>
          </section>
        )}
        {(whole || !page.settings) && <Rules id="yours" rules={rules} title={rulesTitle} note={page.settings ? t.yoursNote : undefined} />}
        {whole && (
          <section id="game" aria-labelledby="game-title" className={cn(readPage, "flex-none scroll-mt-4 gap-3 pb-8 sm:gap-3.5")}>
            <h2 id="game-title" className={titleClass}>
              {t.sections.game}
            </h2>
            <GameInfo page={page} />
          </section>
        )}
      </main>
  );
}
