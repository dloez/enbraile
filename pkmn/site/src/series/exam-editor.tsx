import { useEffect, useState } from "react";
import { formFieldClass, riskClass, smallButton } from "@/components/controls";
import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { SelectField } from "@/components/select-field";
import { buttonVariants } from "@/components/ui/button";
import { setAt } from "@/lib/admin-format";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { t as rulesText } from "@/rules/text";
import { type AdminExam, adminExam, type AdminExamQuestion, examQuestionInput, type ExamQuestionInput, MAX_ANSWERS, MIN_ANSWERS, type Said } from "../../shared/exam";
import { lang, type Lang, messages } from "../../shared/i18n";
import type { AdminSeries } from "../../shared/series";

const t = messages({
  en: {
    failed: "Something went wrong",
    title: "Rules exam",
    note: "Questions are saved one by one, in any state of the series, and changing them clears no pass. The rule sections come from the saved rules and settings.",
    languages: { en: "in English", es: "in Spanish" },
    question: "Question",
    answer: (n: number) => `Answer ${n}`,
    right: (n: number) => `Answer ${n} is the right one`,
    rightOne: "Mark the right answer.",
    why: "Why, shown after a wrong answer",
    section: "Rule section it teaches",
    pick: "Pick a section",
    addAnswer: "Add answer",
    removeAnswer: (n: number) => `Remove answer ${n}`,
    needs: "Every text goes in Spanish and English, with one right answer and a rule section.",
    save: "Save question",
    cancel: "Cancel",
    add: "Add question",
    edit: "Edit",
    remove: "Delete",
    confirmRemove: "Confirm delete",
    noSection: "Its rule section is no longer in the rules",
    base: (n: number) => (n === 1 ? "The repository has 1 base question for this series that isn't here." : `The repository has ${n} base questions for this series that aren't here.`),
    addBase: (n: number): string => (n === 1 ? "Add it" : "Add them"),
    passes: "Passes",
    passedOn: (date: string) => `Passed on ${date}`,
    notPassed: "Not passed yet",
    reset: "Reset",
    resetAll: "Reset everyone",
    confirmReset: "Confirm reset",
  },
  es: {
    failed: "Algo ha fallado",
    title: "Examen de reglas",
    note: "Las preguntas se guardan una a una, en cualquier estado de la serie, y cambiarlas no borra ningún aprobado. Las secciones salen de las reglas y los ajustes guardados.",
    languages: { en: "en inglés", es: "en español" },
    question: "Pregunta",
    answer: (n: number) => `Respuesta ${n}`,
    right: (n: number) => `La respuesta ${n} es la correcta`,
    rightOne: "Marca la respuesta correcta.",
    why: "El porqué, que se muestra al fallar",
    section: "Sección de las reglas que enseña",
    pick: "Elige una sección",
    addAnswer: "Añadir respuesta",
    removeAnswer: (n: number) => `Quitar la respuesta ${n}`,
    needs: "Todos los textos van en español y en inglés, con una respuesta correcta y una sección de las reglas.",
    save: "Guardar pregunta",
    cancel: "Cancelar",
    add: "Añadir pregunta",
    edit: "Editar",
    remove: "Borrar",
    confirmRemove: "Confirmar borrado",
    noSection: "Su sección ya no está en las reglas",
    base: (n: number) => (n === 1 ? "El repositorio tiene 1 pregunta base de esta serie que no está aquí." : `El repositorio tiene ${n} preguntas base de esta serie que no están aquí.`),
    addBase: (n: number): string => (n === 1 ? "Añadirla" : "Añadirlas"),
    passes: "Aprobados",
    passedOn: (date: string) => `Aprobó el ${date}`,
    notPassed: "Aún no ha aprobado",
    reset: "Reiniciar",
    resetAll: "Reiniciar a todos",
    confirmReset: "Confirmar reinicio",
  },
});

const WRITTEN: readonly Lang[] = ["es", "en"];

const blank = (): Said => ({ en: "", es: "" });

const emptyQuestion = (): ExamQuestionInput => ({ question: blank(), answers: [0, 1, 2].map((at) => ({ text: blank(), right: at === 0 })), why: blank(), section: blank() });

const areaClass = cn(formFieldClass, "h-auto w-full resize-y border-2 py-2 text-[0.9375rem] font-semibold");

export function ExamEditor({
  series,
  settingsVersion,
  onQuestions,
  sectionClass,
  headingClass,
}: {
  series: AdminSeries;
  settingsVersion: number | null;
  onQuestions: (count: number) => void;
  sectionClass: string;
  headingClass: string;
}) {
  const [exam, setExam] = useState<AdminExam | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const path = `/admin/series/${series.id}/exam`;

  useEffect(() => {
    api(path, adminExam).then(setExam, (caught: unknown) => setError(caught instanceof Error ? caught.message : t.failed));
  }, [path, series.rules, series.rulesEs, series.state, series.playerIds.join(), settingsVersion]);

  async function send(to: string, method: string, body?: unknown) {
    setBusy(true);
    setError(null);
    setAsking(null);
    try {
      const next = await api(`${path}${to}`, adminExam, { method, body });
      setExam(next);
      setEditing(null);
      onQuestions(next.questions.length);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t.failed);
    }
    setBusy(false);
  }

  const risk = (key: string, label: string, confirm: string, act: () => Promise<void>) => (
    <button type="button" disabled={busy} onClick={() => (asking === key ? void act() : setAsking(key))} className={riskClass(asking === key)}>
      {asking === key ? confirm : label}
    </button>
  );

  const found = (question: AdminExamQuestion) => WRITTEN.every((one) => exam?.sections[one].some((section) => section.id === question.section[one]));
  const form = (question?: AdminExamQuestion) => (
    <QuestionForm
      first={question ?? emptyQuestion()}
      sections={exam!.sections}
      busy={busy}
      onCancel={() => setEditing(null)}
      onSave={(input) => void (question ? send(`/questions/${question.id}`, "PUT", input) : send("/questions", "POST", input))}
    />
  );

  return (
    <section aria-labelledby="series-exam" className={sectionClass}>
      <div className="flex items-baseline gap-3">
        <h2 id="series-exam" className={headingClass}>
          {t.title}
        </h2>
        {exam && <span className="font-heading text-xl text-muted-foreground sm:text-[1.375rem]">{exam.questions.length}</span>}
      </div>
      <span className="text-[0.8125rem] text-muted-foreground">{t.note}</span>
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
      {exam && (
        <>
          {exam.baseLeft > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-xl bg-box px-3.5 py-2.5">
              <p className="m-0 min-w-56 flex-1 text-[0.9375rem] text-subtle">{t.base(exam.baseLeft)}</p>
              <button type="button" disabled={busy || editing !== null} onClick={() => void send("/base", "POST")} className={buttonVariants({ className: "min-h-10.5 px-4 text-[1.375rem]" })}>
                {t.addBase(exam.baseLeft)}
              </button>
            </div>
          )}
          {exam.questions.length > 0 && (
            <ol className="m-0 flex list-none flex-col gap-2 p-0">
              {exam.questions.map((question, index) => (
                <li key={question.id} className="rounded-xl border-3 border-cell bg-box px-3 py-2.5">
                  {editing === question.id ? (
                    form(question)
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="w-5 flex-none text-center font-heading text-xl text-faint">{index + 1}</span>
                      <span className="flex min-w-48 flex-1 flex-col gap-0.5">
                        <span className="font-bold text-white">{question.question[lang]}</span>
                        <span className={cn("text-[0.8125rem] font-bold", found(question) ? "text-muted-foreground" : "text-warning")}>
                          {found(question) ? sectionLabel(exam.sections[lang], question.section[lang]) : t.noSection}
                        </span>
                      </span>
                      <button type="button" disabled={busy} onClick={() => setEditing(question.id)} className={cn(smallButton, "border-cell-hi bg-transparent text-foreground hover:bg-cell")}>
                        {t.edit}
                      </button>
                      {risk(question.id, t.remove, t.confirmRemove, () => send(`/questions/${question.id}`, "DELETE"))}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
          {editing === "new" ? (
            <div className="rounded-xl border-3 border-cell bg-box px-3 py-2.5">{form()}</div>
          ) : (
            <button
              type="button"
              onClick={() => setEditing("new")}
              className="flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl border-3 border-dashed border-cell-hi font-heading text-[1.375rem] text-subtle outline-none hover:border-primary hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-2xl"
            >
              <PixelIcon name="plus" className="size-3.5" />
              {t.add}
            </button>
          )}
          {series.state !== "draft" && exam.players.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="m-0 font-heading text-2xl font-normal">{t.passes}</h3>
                {exam.players.some((player) => player.passedAt) && risk("everyone", t.resetAll, t.confirmReset, () => send("/reset", "POST", { player: null }))}
              </div>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {exam.players.map((player) => (
                  <li key={player.id} className="flex min-h-15 flex-wrap items-center gap-3 rounded-xl border-3 border-cell bg-box px-3 py-2">
                    <PlayerBadge name={player.name} colour={playerColour(player.name)} size="xs" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-heading text-[1.375rem] leading-none sm:text-[1.625rem]">{player.name}</span>
                      <span className={cn("text-xs font-bold sm:text-[0.8125rem]", player.passedAt ? "text-green" : "text-muted-foreground")}>{player.passedAt ? t.passedOn(setAt(player.passedAt)) : t.notPassed}</span>
                    </span>
                    {player.passedAt && risk(player.id, t.reset, t.confirmReset, () => send("/reset", "POST", { player: player.id }))}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}

type Sections = AdminExam["sections"];

function sectionLabel(sections: Sections[Lang], id: string): string {
  const section = sections.find((one) => one.id === id);
  return section ? (section.card ? rulesText.cards[section.card] : section.text) : "";
}

function pickSection(sections: Sections, section: Said, language: Lang, id: string): Said {
  const card = sections[language].find((one) => one.id === id)?.card;
  const next = { ...section, [language]: id };
  for (const other of WRITTEN.filter((one) => one !== language)) {
    const held = sections[other].find((one) => one.id === section[other]);
    if (card) next[other] = id;
    else if (sections[other].length === sections[language].length) next[other] = sections[other][sections[language].findIndex((one) => one.id === id)]!.id;
    else if (!held || held.card) next[other] = "";
  }
  return next;
}

function QuestionForm({ first, sections, busy, onSave, onCancel }: { first: ExamQuestionInput; sections: Sections; busy: boolean; onSave: (input: ExamQuestionInput) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState<ExamQuestionInput>(() => ({ question: first.question, answers: first.answers.map(({ text, right }) => ({ text, right })), why: first.why, section: first.section }));
  const complete = examQuestionInput.safeParse(draft);
  const change = (patch: Partial<ExamQuestionInput>) => setDraft({ ...draft, ...patch });
  const setAnswer = (at: number, text: Said) => change({ answers: draft.answers.map((answer, index) => (index === at ? { ...answer, text } : answer)) });
  const without = (at: number) => {
    const answers = draft.answers.filter((_, index) => index !== at);
    change({ answers: answers.some((answer) => answer.right) ? answers : answers.map((answer, index) => ({ ...answer, right: index === 0 })) });
  };
  const pair = (label: string, value: Said, onChange: (next: Said) => void, rows: number) => (
    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
      {WRITTEN.map((language) => (
        <textarea
          key={language}
          lang={language}
          rows={rows}
          aria-label={`${label}, ${t.languages[language]}`}
          placeholder={`${label}, ${t.languages[language]}`}
          value={value[language]}
          onChange={(event) => onChange({ ...value, [language]: event.target.value })}
          className={areaClass}
        />
      ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      {pair(t.question, draft.question, (question) => change({ question }), 2)}
      <span className="text-[0.8125rem] text-muted-foreground">{t.rightOne}</span>
      {draft.answers.map((answer, at) => (
        <div key={at} className="flex items-center gap-2.5">
          <input
            type="radio"
            aria-label={t.right(at + 1)}
            checked={answer.right}
            onChange={() => change({ answers: draft.answers.map((one, index) => ({ ...one, right: index === at })) })}
            className="size-5 flex-none cursor-pointer accent-primary"
          />
          {pair(t.answer(at + 1), answer.text, (text) => setAnswer(at, text), 1)}
          <button
            type="button"
            aria-label={t.removeAnswer(at + 1)}
            title={t.removeAnswer(at + 1)}
            disabled={draft.answers.length <= MIN_ANSWERS}
            onClick={() => without(at)}
            className="grid size-9 flex-none cursor-pointer place-items-center rounded-lg text-destructive outline-none enabled:hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-35"
          >
            <PixelIcon name="cross" className="size-3" />
          </button>
        </div>
      ))}
      {draft.answers.length < MAX_ANSWERS && (
        <button type="button" onClick={() => change({ answers: [...draft.answers, { text: blank(), right: false }] })} className={cn(smallButton, "self-start border-cell-hi bg-transparent text-foreground hover:bg-cell")}>
          {t.addAnswer}
        </button>
      )}
      {pair(t.why, draft.why, (why) => change({ why }), 3)}
      <div className="grid gap-2 sm:grid-cols-2">
        {WRITTEN.map((language) => {
          const known = sections[language].some((section) => section.id === draft.section[language]);
          return (
            <div key={language} className="flex min-w-0 flex-col gap-1">
              <span className="text-[0.8125rem] font-bold text-muted-foreground">
                {t.section}, {t.languages[language]}
              </span>
              <SelectField
                label={`${t.section}, ${t.languages[language]}`}
                value={known ? draft.section[language] : ""}
                all={t.pick}
                onChange={(id) => change({ section: id ? pickSection(sections, draft.section, language, id) : { ...draft.section, [language]: "" } })}
                options={sections[language].map((section) => ({ value: section.id, label: section.card ? rulesText.cards[section.card] : section.text }))}
                className="w-full justify-between"
              />
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" disabled={busy || !complete.success} onClick={() => complete.success && onSave(complete.data)} className={buttonVariants({ variant: "go" })}>
          {t.save}
        </button>
        <button type="button" disabled={busy} onClick={onCancel} className={buttonVariants()}>
          {t.cancel}
        </button>
        {!complete.success && <span className="min-w-48 flex-1 text-[0.8125rem] text-muted-foreground">{t.needs}</span>}
      </div>
    </div>
  );
}
