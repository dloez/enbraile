import * as z from "zod";
import { type Lang, LANGS } from "./i18n.js";
import { gameItem } from "./items.js";
import { seriesBanner } from "./series.js";
import { CARD_IDS, type CardId, cardAnchor, rulesIn } from "./series-rules.js";
import { sectionsOf, sectionText } from "./headings.js";
import { heldSettings, levelsInForce } from "./series-settings.js";

export const MIN_ANSWERS = 2;

export const MAX_ANSWERS = 6;

const said = (max: number) => z.record(z.enum(LANGS), z.string().trim().min(1).max(max));

export type Said = Record<Lang, string>;

export const examQuestionInput = z.object({
  question: said(500),
  answers: z
    .array(z.object({ text: said(300), right: z.boolean() }))
    .min(MIN_ANSWERS)
    .max(MAX_ANSWERS)
    .refine((answers) => answers.filter((answer) => answer.right).length === 1, { message: "One answer is right" }),
  why: said(1000),
  section: said(200),
});

export type ExamQuestionInput = z.infer<typeof examQuestionInput>;

export const examAnswer = z.object({ id: z.string(), text: said(300), right: z.boolean() });

export type ExamAnswer = z.infer<typeof examAnswer>;

export const examReset = z.object({ player: z.string().min(1).nullable() });

export const adminExam = z.object({
  questions: z.array(z.object({ id: z.string(), question: said(500), answers: z.array(examAnswer), why: said(1000), section: said(200) })),
  sections: z.record(z.enum(LANGS), z.array(z.object({ id: z.string(), card: z.enum(CARD_IDS).nullable(), text: z.string() }))),
  players: z.array(z.object({ id: z.string(), name: z.string(), passedAt: z.string().nullable() })),
  baseLeft: z.int(),
});

export type AdminExam = z.infer<typeof adminExam>;

export type AdminExamQuestion = AdminExam["questions"][number];

export const examPage = seriesBanner.omit({ game: true }).extend({
  owed: z.boolean(),
  questions: z.array(z.object({ id: z.string(), question: said(500), answers: z.array(examAnswer.omit({ right: true })) })),
});

export type ExamPage = z.infer<typeof examPage>;

export const examTry = z.object({ answers: z.array(z.object({ question: z.string(), answer: z.string() })).max(500) });

const shownText = z.object({ title: z.string(), text: z.string() });

const examRule = z.union([z.object({ card: z.enum(CARD_IDS) }), z.object({ text: z.record(z.enum(LANGS), shownText) })]);

export type ExamRule = z.infer<typeof examRule>;

export const examResult = z.object({
  passed: z.boolean(),
  wrong: z.array(z.object({ rule: examRule.nullable(), questions: z.array(z.object({ id: z.string(), why: said(1000) })) })),
  settings: heldSettings.nullable(),
  rewardItems: z.record(z.string(), gameItem),
  levelCaps: levelsInForce,
});

export type ExamResult = z.infer<typeof examResult>;

type RulesText = { rules: string; rulesEs: string };

const perLang = <T>(of: (lang: Lang) => T): Record<Lang, T> => Object.fromEntries(LANGS.map((lang) => [lang, of(lang)])) as Record<Lang, T>;

export function examSections(rules: RulesText, cards: boolean): AdminExam["sections"] {
  return perLang((lang) => [
    ...(cards ? CARD_IDS.map((card) => ({ id: cardAnchor(card), card, text: card })) : []),
    ...sectionsOf(rulesIn(lang, rules)).map(({ id, text }) => ({ id, card: null, text })),
  ]);
}

export function examRuleOf(section: Said, rules: RulesText, cards: boolean): ExamRule | null {
  const cardOf = (lang: Lang): CardId | undefined => (cards ? CARD_IDS.find((card) => cardAnchor(card) === section[lang]) : undefined);
  const card = cardOf(LANGS[0]);
  if (card) return LANGS.every((lang) => cardOf(lang) === card) ? { card } : null;
  const found = LANGS.flatMap((lang) => {
    const text = cardOf(lang) ? undefined : sectionText(rulesIn(lang, rules), section[lang]);
    return text ? [[lang, text] as const] : [];
  });
  return found.length === LANGS.length ? { text: Object.fromEntries(found) as Record<Lang, z.infer<typeof shownText>> } : null;
}
