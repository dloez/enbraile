import { Link, useParams } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/controls";
import { SeriesRulesFrame } from "@/components/page-frames";
import { readPage } from "@/components/page";
import { Rules } from "@/components/rules";
import { SCENE_LOOK, SceneArt } from "@/components/scene";
import { useMediaQuery } from "@/hooks/use-media-query";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { CARD_IDS, Enforced } from "@/rules/enforced";
import { GameInfo } from "@/rules/game-info";
import { RulesSearch } from "@/rules/search";
import { t } from "@/rules/text";
import { lang, messages } from "../../shared/i18n";
import { type SeriesRulesPage as Page, seriesRulesPage } from "../../shared/series-rules";

const plain = messages({ en: { rules: "Rules" }, es: { rules: "Reglas" } });

const titleClass = "m-0 font-heading text-[2.125rem] font-normal sm:text-4xl";

export function SeriesRulesPage() {
  const { number } = useParams({ from: "/series/$number/rules" });
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    setPage(null);
    setError(null);
    api(`/series/${encodeURIComponent(number)}/rules`, seriesRulesPage).then(setPage, (caught: unknown) => setError(caught instanceof Error ? caught.message : t.failed));
  }, [number]);

  useEffect(() => {
    if (page && window.location.hash) document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView();
  }, [page]);

  if (error) {
    return (
      <main className={cn(readPage, "py-7 sm:py-9")}>
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      </main>
    );
  }
  if (!page) return <SeriesRulesFrame />;

  const rules = lang === "es" ? page.rulesEs || page.rules : page.rules || page.rulesEs;
  const rulesTitle = page.settings ? t.sections.yours : plain.rules;
  return (
    <>
      <Header page={page} rulesTitle={rules.trim() === "" ? null : rulesTitle} />
      <main ref={main} className="flex flex-col gap-6 pt-5 pb-6 sm:gap-8 sm:pt-6">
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
            <Enforced settings={page.settings.settings} rewardItems={page.rewardItems} />
          </section>
        )}
        <Rules id="yours" rules={rules} title={rulesTitle} note={page.settings ? t.yoursNote : undefined} />
        <section id="game" aria-labelledby="game-title" className={cn(readPage, "flex-none scroll-mt-4 gap-3 pb-8 sm:gap-3.5")}>
          <h2 id="game-title" className={titleClass}>
            {t.sections.game}
          </h2>
          <GameInfo page={page} />
        </section>
      </main>
    </>
  );
}

function Header({ page, rulesTitle }: { page: Page; rulesTitle: string | null }) {
  const look = SCENE_LOOK[page.scene];
  const desktop = useMediaQuery("(min-width: 40rem)");
  const links = [page.settings && (["enforced", t.sections.enforced] as const), rulesTitle && (["yours", rulesTitle] as const), ["game", t.sections.game] as const].filter((link) => !!link);
  const name = cn("m-0 font-heading text-6xl leading-[0.8] font-normal text-white sm:text-7xl", look.title);
  return (
    <section aria-labelledby="series-title" className={cn("relative overflow-hidden", look.ground)}>
      <SceneArt scene={page.scene} width={desktop ? 360 : 98} height={desktop ? 65 : 55} />
      <div className={cn(readPage, "relative items-start gap-4.5 pt-7 pb-6 sm:gap-5.5 sm:pt-9 sm:pb-8")}>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <h1 id="series-title" className={name}>
            {page.state === "draft" ? (
              page.name
            ) : (
              <Link to="/series/$number" params={{ number: String(page.number) }} className="outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                {page.name}
              </Link>
            )}
          </h1>
          {page.state === "draft" && <span className="rounded-md border-3 border-ink bg-yellow px-2.5 font-heading text-xl text-ink sm:text-2xl">{t.draft}</span>}
        </div>
        {page.state === "draft" && <p className="m-0 rounded-md bg-ink px-2.5 py-1 text-[0.9375rem] text-foreground">{t.draftNote}</p>}
        <nav aria-label={t.sectionsLabel} className={cn("flex flex-wrap gap-2 rounded-xl border-3 p-2 sm:gap-2.5 sm:p-2.5", look.panel)}>
          {links.map(([id, label]) => (
            <a key={id} href={`#${id}`} className={cn(buttonClass, look.button)}>
              {label}
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
