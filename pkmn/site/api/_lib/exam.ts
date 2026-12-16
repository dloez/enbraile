import { and, asc, count, eq, isNull } from "drizzle-orm";
import { type Context, Hono } from "hono";
import { type AdminExam, adminExam, type ExamPage, examQuestionInput, type ExamQuestionInput, examReset, type ExamResult, examRuleOf, examSections, examTry } from "../../shared/exam.js";
import { LANGS } from "../../shared/i18n.js";
import { requireAdmin } from "./admin.js";
import { type BaseQuestion, baseExamOf } from "./base-exam.js";
import { body } from "./body.js";
import { db, folded, type Reader, write } from "./db.js";
import { says } from "./i18n.js";
import { examQuestion, series, seriesPlayer, user } from "./schema.js";
import { findListed, type FullSeriesRow, gameOf, gatesOwed, type Viewer, viewer } from "./series-data.js";
import { heldOf, levelCapsOf, rewardItemsOf } from "./settings.js";

const t = says({
  en: {
    signIn: "Sign in first",
    noSeries: "No such series",
    noExam: "This series has no exam",
    notOwed: "You have no exam to take in this series",
    everyQuestion: "Answer every question",
    changed: "The questions changed: take the exam again",
    incomplete: "A question needs its text, 2 to 6 answers with one of them right, why, and a rule section, all in Spanish and English",
    noSection: "That rule section is not on this series' rules page in Spanish and English",
    noBase: "Every question of the base set is already in this series",
    baseSections: "The base set teaches rule sections this series does not have: load its rulebook, choose its game and save first",
    noQuestion: "No such question",
    lastQuestion: "A series with the exam keeps at least one question",
    notPlayer: "Not a player of this series",
  },
  es: {
    signIn: "Inicia sesión primero",
    noSeries: "Esa serie no existe",
    noExam: "Esta serie no tiene examen",
    notOwed: "No tienes ningún examen pendiente en esta serie",
    everyQuestion: "Responde a todas las preguntas",
    changed: "Las preguntas han cambiado: repite el examen",
    incomplete: "Una pregunta necesita su texto, de 2 a 6 respuestas con una correcta, el porqué y una sección de las reglas, todo en español y en inglés",
    noSection: "Esa sección no está en la página de reglas de esta serie en español y en inglés",
    noBase: "Esta serie ya tiene todas las preguntas de la base",
    baseSections: "Las preguntas de la base enseñan secciones que esta serie no tiene: carga su reglamento, elige su juego y guarda antes",
    noQuestion: "Esa pregunta no existe",
    lastQuestion: "Una serie con examen conserva al menos una pregunta",
    notPlayer: "No es jugador de esta serie",
  },
});

const questionsOf = (seriesId: string, tx: Reader = db) => tx.select().from(examQuestion).where(eq(examQuestion.seriesId, seriesId)).orderBy(asc(examQuestion.createdAt), asc(examQuestion.id)).all();

function shuffled<T>(list: readonly T[]): T[] {
  const left = [...list];
  return list.map(() => left.splice(Math.floor(Math.random() * left.length), 1)[0]!);
}

async function owes(reader: Viewer, seriesId: string): Promise<boolean> {
  return (await gatesOwed(reader)).some((one) => one.gate === "exam" && one.id === seriesId);
}

export const exams = new Hono();

exams.get("/:number/exam", async (c) => {
  c.header("cache-control", "private, no-store");
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const row = await findListed(c.req.param("number"), reader);
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  if (!row.examGate) return c.json({ error: t(c).noExam }, 404);
  const owed = await owes(reader, row.id);
  const page: ExamPage = {
    number: row.number,
    name: row.name,
    scene: row.scene,
    state: row.state,
    hidden: row.hidden,
    owed,
    questions: owed ? shuffled(questionsOf(row.id)).map(({ id, question, answers }) => ({ id, question, answers: shuffled(answers).map((answer) => ({ id: answer.id, text: answer.text })) })) : [],
  };
  return c.json(page);
});

exams.post("/:number/exam", async (c) => {
  const reader = await viewer(c.req.raw);
  if (!reader) return c.json({ error: t(c).signIn }, 401);
  const listed = await findListed(c.req.param("number"), reader);
  if (!listed) return c.json({ error: t(c).noSeries }, 404);
  if (!listed.examGate) return c.json({ error: t(c).noExam }, 404);
  if (!(await owes(reader, listed.id))) return c.json({ error: t(c).notOwed }, 409);
  const input = await body(c.req.raw, examTry);
  if (!input) return c.json({ error: t(c).everyQuestion }, 400);
  const given = new Map(input.answers.map((one) => [one.question, one.answer]));
  const graded = write((tx) => {
    const questions = questionsOf(listed.id, tx);
    const known = questions.filter((one) => one.answers.some((answer) => answer.id === given.get(one.id)));
    if (questions.length === 0 || known.length !== questions.length || given.size !== questions.length) return null;
    const wrong = questions.filter((one) => one.answers.find((answer) => answer.id === given.get(one.id))?.right !== true);
    if (wrong.length === 0) {
      tx.update(seriesPlayer)
        .set({ examPassedAt: new Date() })
        .where(and(eq(seriesPlayer.seriesId, listed.id), eq(seriesPlayer.userId, reader.id), isNull(seriesPlayer.examPassedAt)))
        .run();
    }
    return wrong;
  });
  if (!graded) return c.json({ error: t(c).changed }, 409);
  return c.json(await resultOf(listed.id, graded));
});

async function resultOf(seriesId: string, questions: (typeof examQuestion.$inferSelect)[]): Promise<ExamResult> {
  const [row] = await db.select().from(series).where(eq(series.id, seriesId));
  const held = await heldOf(seriesId);
  const wrong: ExamResult["wrong"] = [];
  const bySection = new Map<string, ExamResult["wrong"][number]>();
  for (const { id, why, section } of questions) {
    const key = LANGS.map((lang) => section[lang]).join("\n");
    let group = bySection.get(key);
    if (!group) {
      group = { rule: row ? examRuleOf(section, row, held !== null) : null, questions: [] };
      bySection.set(key, group);
      wrong.push(group);
    }
    group.questions.push({ id, why });
  }
  const cards = wrong.some((group) => group.rule && "card" in group.rule);
  const chosen = cards && row ? await gameOf(row) : undefined;
  return { passed: questions.length === 0, wrong, settings: cards ? held : null, rewardItems: cards ? rewardItemsOf(chosen?.items, held) : {}, levelCaps: cards ? levelCapsOf(chosen?.levels, held) : [] };
}

export const adminExams = new Hono();

adminExams.use(requireAdmin);

async function findSeries(id: string): Promise<FullSeriesRow | undefined> {
  const [row] = await db.select().from(series).where(eq(series.id, id));
  return row;
}

const baseId = (seriesId: string, key: string) => `${seriesId}-${key}`;

function baseLeft(row: FullSeriesRow, held: { id: string }[]): BaseQuestion[] {
  const ids = new Set(held.map(({ id }) => id));
  return baseExamOf(row.number).filter(({ key }) => !ids.has(baseId(row.id, key)));
}

async function adminViewOf(row: FullSeriesRow): Promise<AdminExam> {
  const players = await db
    .select({ id: user.id, name: user.name, passedAt: seriesPlayer.examPassedAt })
    .from(seriesPlayer)
    .innerJoin(user, eq(user.id, seriesPlayer.userId))
    .where(eq(seriesPlayer.seriesId, row.id))
    .orderBy(asc(folded(user.name)));
  const questions = questionsOf(row.id);
  return adminExam.parse({
    questions,
    sections: examSections(row, (await heldOf(row.id)) !== null),
    players: players.map((player) => ({ ...player, passedAt: player.passedAt?.toISOString() ?? null })),
    baseLeft: baseLeft(row, questions).length,
  });
}

async function questionIn(c: Context, row: FullSeriesRow): Promise<ExamQuestionInput | Response> {
  const input = await body(c.req.raw, examQuestionInput);
  if (!input) return c.json({ error: t(c).incomplete }, 400);
  if (!examRuleOf(input.section, row, (await heldOf(row.id)) !== null)) return c.json({ error: t(c).noSection }, 400);
  return input;
}

const stored = ({ question, answers, why, section }: ExamQuestionInput) => ({ question, answers: answers.map((answer) => ({ id: crypto.randomUUID(), ...answer })), why, section });

adminExams.get("/:id/exam", async (c) => {
  const row = await findSeries(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  return c.json(await adminViewOf(row));
});

adminExams.post("/:id/exam/questions", async (c) => {
  const row = await findSeries(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const input = await questionIn(c, row);
  if (input instanceof Response) return input;
  await db.insert(examQuestion).values({ id: crypto.randomUUID(), seriesId: row.id, ...stored(input) });
  return c.json(await adminViewOf(row), 201);
});

adminExams.post("/:id/exam/base", async (c) => {
  const row = await findSeries(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const cards = (await heldOf(row.id)) !== null;
  const refused = write((tx) => {
    const left = baseLeft(row, questionsOf(row.id, tx));
    if (left.length === 0) return "noBase" as const;
    if (!left.every(({ section }) => examRuleOf(section, row, cards))) return "baseSections" as const;
    const now = Date.now();
    tx.insert(examQuestion)
      .values(left.map(({ key, ...question }, at) => ({ id: baseId(row.id, key), seriesId: row.id, ...stored(examQuestionInput.parse(question)), createdAt: new Date(now + at) })))
      .run();
    return null;
  });
  if (refused) return c.json({ error: t(c)[refused] }, 409);
  return c.json(await adminViewOf(row), 201);
});

adminExams.put("/:id/exam/questions/:question", async (c) => {
  const row = await findSeries(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const input = await questionIn(c, row);
  if (input instanceof Response) return input;
  const [changed] = await db
    .update(examQuestion)
    .set(stored(input))
    .where(and(eq(examQuestion.id, c.req.param("question")), eq(examQuestion.seriesId, row.id)))
    .returning({ id: examQuestion.id });
  if (!changed) return c.json({ error: t(c).noQuestion }, 404);
  return c.json(await adminViewOf(row));
});

adminExams.delete("/:id/exam/questions/:question", async (c) => {
  const row = await findSeries(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const refused = write((tx) => {
    const mine = and(eq(examQuestion.id, c.req.param("question")), eq(examQuestion.seriesId, row.id));
    if (!tx.select({ id: examQuestion.id }).from(examQuestion).where(mine).get()) return "noQuestion" as const;
    const now = tx.select({ state: series.state, examGate: series.examGate }).from(series).where(eq(series.id, row.id)).get();
    const held = tx.select({ questions: count() }).from(examQuestion).where(eq(examQuestion.seriesId, row.id)).get();
    if (now?.examGate && now.state !== "draft" && (held?.questions ?? 0) <= 1) return "lastQuestion" as const;
    tx.delete(examQuestion).where(mine).run();
    return null;
  });
  if (refused) return c.json({ error: t(c)[refused] }, refused === "noQuestion" ? 404 : 409);
  return c.json(await adminViewOf(row));
});

adminExams.post("/:id/exam/reset", async (c) => {
  const row = await findSeries(c.req.param("id"));
  if (!row) return c.json({ error: t(c).noSeries }, 404);
  const input = await body(c.req.raw, examReset);
  if (!input) return c.json({ error: t(c).notPlayer }, 400);
  const reset = await db
    .update(seriesPlayer)
    .set({ examPassedAt: null })
    .where(and(eq(seriesPlayer.seriesId, row.id), input.player ? eq(seriesPlayer.userId, input.player) : undefined))
    .returning({ id: seriesPlayer.userId });
  if (input.player && reset.length === 0) return c.json({ error: t(c).notPlayer }, 404);
  return c.json(await adminViewOf(row));
});
