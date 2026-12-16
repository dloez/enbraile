import { useParams } from "@tanstack/react-router";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { SeriesRulesFrame } from "@/components/page-frames";
import { readPage } from "@/components/page";
import { PixelIcon } from "@/components/pixel-icon";
import { RuleText } from "@/components/rules";
import { SCENE_LOOK, SceneArt } from "@/components/scene";
import { buttonVariants } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { api, ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Enforced, OnlyCard } from "@/rules/enforced";
import { type ExamPage as Exam, examPage, type ExamResult, examResult } from "../../shared/exam";
import { lang, messages } from "../../shared/i18n";

const t = messages({
  en: {
    failed: "Something went wrong",
    title: "Rules exam",
    lead: "Pass it to enter the series. Every answer has to be right, and you can try as many times as you like.",
    answered: (done: number, all: number) => `${done} of ${all} answered`,
    check: "Check my answers",
    wrong: (wrong: number, all: number) => `You missed ${wrong} of ${all}`,
    yours: "Your answer:",
    again: "Try again",
    passed: "You passed!",
    enter: "Enter the series",
  },
  es: {
    failed: "Algo ha fallado",
    title: "Examen de reglas",
    lead: "Apruébalo para entrar en la serie. Tienes que acertar todas las respuestas y puedes intentarlo las veces que quieras.",
    answered: (done: number, all: number) => `${done} de ${all} respondidas`,
    check: "Corregir mis respuestas",
    wrong: (wrong: number, all: number) => `Has fallado ${wrong} de ${all}`,
    yours: "Tu respuesta:",
    again: "Intentarlo otra vez",
    passed: "¡Has aprobado!",
    enter: "Entrar en la serie",
  },
});

const message = (caught: unknown) => (caught instanceof Error ? caught.message : t.failed);

const titleClass = "m-0 font-heading text-[2.125rem] font-normal outline-none sm:text-4xl";

const goClass = buttonVariants({ variant: "go", className: "min-h-13 px-6 text-[1.625rem] max-sm:w-full" });

export function ExamPage() {
  const { number } = useParams({ strict: false });
  const path = `/series/${encodeURIComponent(number ?? "")}/exam`;
  const [exam, setExam] = useState<Exam | null>(null);
  const [given, setGiven] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ExamResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  async function take() {
    try {
      const page = await api(path, examPage);
      setExam(page);
      setGiven({});
      setResult(null);
      if (!page.owed) await authClient.refresh();
    } catch (caught) {
      setError(message(caught));
    }
  }

  useEffect(() => {
    void take();
  }, [path]);

  useEffect(() => {
    if (!result) return;
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [result]);

  async function check(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setResult(await api(path, examResult, { body: { answers: Object.entries(given).map(([question, answer]) => ({ question, answer })) } }));
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) await take();
      setError(message(caught));
    }
    setBusy(false);
  }

  async function again() {
    setBusy(true);
    setError(null);
    await take();
    window.scrollTo({ top: 0 });
    setBusy(false);
  }

  const alert = error && (
    <p role="alert" className="m-0 text-destructive">
      {error}
    </p>
  );
  if (!exam) return error ? <main className={cn(readPage, "py-7 sm:py-9")}>{alert}</main> : <SeriesRulesFrame />;

  const all = exam.questions.length;
  const done = Object.keys(given).length;
  return (
    <>
      <Header exam={exam} />
      <main className={cn(readPage, "flex-none gap-5 pt-5 pb-10 sm:gap-6 sm:pt-6 sm:pb-14")}>
        {result?.passed ? (
          <>
            <h2 ref={heading} tabIndex={-1} className={cn(titleClass, "flex items-center gap-3 text-green")}>
              <PixelIcon name="check" className="size-6" />
              {t.passed}
            </h2>
            <button type="button" onClick={() => void authClient.refresh()} className={cn(goClass, "self-start")}>
              {t.enter}
            </button>
          </>
        ) : result ? (
          <>
            <h2 ref={heading} tabIndex={-1} className={titleClass}>
              {t.wrong(result.wrong.reduce((sum, group) => sum + group.questions.length, 0), all)}
            </h2>
            <Wrong exam={exam} given={given} result={result} />
            {alert}
            <button type="button" disabled={busy} onClick={() => void again()} className={cn(goClass, "self-start")}>
              {t.again}
            </button>
          </>
        ) : (
          <form onSubmit={(event) => void check(event)} className="flex flex-col gap-5 sm:gap-6">
            <div className="flex flex-col gap-1.5">
              <h2 className={titleClass}>{t.title}</h2>
              <p className="m-0 max-w-[75ch] text-subtle">{t.lead}</p>
            </div>
            {error && alert}
            {exam.questions.map((question, index) => (
              <fieldset key={question.id} className="m-0 flex min-w-0 flex-col gap-3 rounded-2xl border-3 bg-card px-4.5 py-4.5 sm:px-6 sm:py-5.5">
                <legend className="sr-only">{question.question[lang]}</legend>
                <p aria-hidden="true" className="m-0 flex gap-3 text-lg font-bold text-white sm:text-xl">
                  <span className="font-heading text-2xl leading-none text-muted-foreground sm:text-[1.75rem]">{index + 1}</span>
                  {question.question[lang]}
                </p>
                <div className="flex flex-col gap-2">
                  {question.answers.map((answer) => (
                    <label
                      key={answer.id}
                      className={cn(
                        "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-3 px-3.5 py-2 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                        given[question.id] === answer.id ? "border-primary bg-accent text-white" : "border-cell bg-box hover:border-primary",
                      )}
                    >
                      <input
                        type="radio"
                        name={question.id}
                        checked={given[question.id] === answer.id}
                        onChange={() => setGiven({ ...given, [question.id]: answer.id })}
                        className="size-4.5 flex-none accent-primary outline-none"
                      />
                      <span className="min-w-0">{answer.text[lang]}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <button type="submit" disabled={busy || done < all} className={goClass}>
                {t.check}
              </button>
              <span className="font-heading text-xl text-muted-foreground tabular-nums">{t.answered(done, all)}</span>
            </div>
          </form>
        )}
      </main>
    </>
  );
}

function Header({ exam }: { exam: Exam }) {
  const look = SCENE_LOOK[exam.scene];
  const desktop = useMediaQuery("(min-width: 40rem)");
  return (
    <section aria-labelledby="series-title" className={cn("relative overflow-hidden", look.ground)}>
      <SceneArt scene={exam.scene} width={desktop ? 360 : 98} height={desktop ? 65 : 55} />
      <div className={cn(readPage, "relative items-start pt-9 pb-14 sm:pt-12 sm:pb-18")}>
        <h1 id="series-title" className={cn("m-0 font-heading text-6xl leading-[0.8] font-normal text-white sm:text-7xl", look.title)}>
          {exam.name}
        </h1>
      </div>
    </section>
  );
}

function Wrong({ exam, given, result }: { exam: Exam; given: Record<string, string>; result: ExamResult }) {
  return result.wrong.map(({ rule, questions }) => (
    <div key={questions[0]!.id} className="flex flex-col gap-3">
      {questions.map(({ id, why }) => {
        const asked = exam.questions.find((question) => question.id === id);
        const picked = asked?.answers.find((answer) => answer.id === given[id]);
        return (
          <section key={id} aria-labelledby={`wrong-${id}`} className="flex flex-col gap-2 rounded-2xl border-3 border-destructive/50 bg-card px-4.5 py-4 sm:px-6 sm:py-5">
            <h3 id={`wrong-${id}`} className="m-0 text-lg font-bold text-white sm:text-xl">
              {asked?.question[lang]}
            </h3>
            <p className="m-0 flex items-baseline gap-2 text-destructive">
              <PixelIcon name="cross" className="size-3 flex-none" />
              <span>
                {t.yours} {picked?.text[lang]}
              </span>
            </p>
            <p className="m-0 max-w-[75ch] text-base leading-relaxed sm:text-lg">{why[lang]}</p>
          </section>
        );
      })}
      {rule && "card" in rule && result.settings && (
        <OnlyCard.Provider value={rule.card}>
          <Enforced settings={result.settings.settings} rewardItems={result.rewardItems} />
        </OnlyCard.Provider>
      )}
      {rule && "text" in rule && (
        <section aria-label={rule.text[lang].title} className="rounded-2xl border-3 bg-card px-4.5 pt-4.5 pb-1 text-base leading-relaxed sm:px-6 sm:pt-5.5 sm:pb-2.5 sm:text-lg">
          <h3 className="m-0 mb-2 font-heading text-3xl font-normal text-primary">{rule.text[lang].title}</h3>
          <RuleText text={rule.text[lang].text} />
        </section>
      )}
    </div>
  ));
}
