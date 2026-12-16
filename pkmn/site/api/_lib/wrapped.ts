import { and, asc, desc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { Hono } from "hono";
import { fallenAcross } from "../../shared/journey.js";
import { savesSeen } from "../../shared/league.js";
import type { Snapshot } from "../../shared/snapshot.js";
import { advanceInput, answerInput, BET_SCORES, POLL_KEYS, POLLS, type PollKey, SURVEY_SECONDS, type QuizSurvey, voteInput, BET_SECONDS, betInput, type QuizBet, type QuizClock, type Facts, QUESTION_SECONDS, type QuizState, type QuizStep, scoreOf, scriptOf, type TrainerFacts, type WrappedPage } from "../../shared/wrapped.js";
import { body } from "./body.js";
import { db, descNullsFirst } from "./db.js";
import { says } from "./i18n.js";
import { leagueOf } from "./league.js";
import { cup, milestone, quizAnswer, quizBet, quizVote, quizPlayer, quizSession, save, seriesPlayer, snapshot, user } from "./schema.js";
import { findShown, milestonesOf, plays, seriesSaves, type SeriesRow, type Viewer, viewer } from "./series-data.js";
import { documentPart, listFields, takenSnapshot } from "./snapshot-parts.js";

const t = says({
  en: {
    signIn: "Sign in first",
    noSeries: "No such series",
    notFinished: "Wrapped opens once the cup has started",
    locked: "Wrapped opens after the series' live quiz",
    hostOnly: "Only an admin hosts the quiz",
    noQuiz: "No quiz is running",
    cannotJoin: "Only this series' players join its quiz",
    notJoined: "Join the quiz first",
    notOpen: "This question is closed",
    moved: "The quiz has moved on; reload",
    answered: "You already answered",
    finalist: "Finalists don't bet on their own final",
  },
  es: {
    signIn: "Inicia sesión primero",
    noSeries: "Esa serie no existe",
    notFinished: "El resumen se abre cuando empieza la copa",
    locked: "El resumen se abre tras el concurso en directo de la serie",
    hostOnly: "Solo un administrador presenta el concurso",
    noQuiz: "No hay ningún concurso en marcha",
    cannotJoin: "Solo los jugadores de esta serie se unen a su concurso",
    notJoined: "Únete al concurso primero",
    notOpen: "Esta pregunta está cerrada",
    moved: "El concurso ha avanzado; recarga",
    answered: "Ya has respondido",
    finalist: "Los finalistas no apuestan en su propia final",
  },
});

const GRACE_MS = 1500;

const FINALISTS_BET = process.env.DEV_SIGN_IN === "1";

type Details = Partial<{
  gameSpecies: string;
  happiness: number | null;
  ball: string | null;
  mintedFrom: string | null;
  moveSlots: { showdown: string | null }[];
  obtained: { level: number | null; at: number | null };
}>;

export async function factsOf(row: SeriesRow): Promise<Facts> {
  const species = await import("../../shared/species.js");
  const milestones = (await milestonesOf(row.id)).filter((m) => m.roundGymId === null);
  const rows = await db
    .select({
      userId: save.userId,
      name: user.name,
      snapshotId: snapshot.id,
      milestone: milestone.name,
      playTime: documentPart<Snapshot["playTime"]>("$.playTime"),
      trainer: documentPart<Snapshot["trainer"]>("$.trainer"),
      pokedex: documentPart<Snapshot["pokedex"]>("$.pokedex"),
      records: documentPart<Snapshot["records"]>("$.records"),
      fainted: listFields("fainted", "species", "gameSpecies", "nickname", "level", "personalId"),
      faintedSet: snapshot.faintedSet,
    })
    .from(snapshot)
    .innerJoin(save, eq(save.id, snapshot.saveId))
    .innerJoin(user, eq(user.id, save.userId))
    .innerJoin(milestone, eq(milestone.id, snapshot.milestoneId))
    .innerJoin(seriesPlayer, and(eq(seriesPlayer.seriesId, save.seriesId), eq(seriesPlayer.userId, save.userId)))
    .where(and(eq(save.seriesId, row.id), isNull(milestone.roundGymId), takenSnapshot()))
    .orderBy(asc(milestone.position));
  const saves = (await seriesSaves([row.id])).get(row.id);
  const everyone = [...new Set(rows.map((r) => r.userId))];
  const rules = saves ? everyone.map((reader) => savesSeen(reader, saves)) : [];
  const ids = new Map(milestones.map((m) => [m.name, m.id]));
  const seen = (r: (typeof rows)[number]) => rules.every((rule) => rule(r.userId, ids.get(r.milestone)!));
  rows.splice(0, rows.length, ...rows.filter(seen));
  const owners = [...new Map(rows.map((r) => [r.userId, r.name])).entries()];
  const latestIds = owners.map(([id]) => rows.findLast((r) => r.userId === id)!.snapshotId);
  const latest = latestIds.length
    ? await db
        .select({ id: snapshot.id, pokemon: listFields("pokemon", "species", "nickname", "level", "details"), bag: documentPart<Snapshot["bag"]>("$.bag") })
        .from(snapshot)
        .where(inArray(snapshot.id, latestIds))
    : [];
  const trainers: TrainerFacts[] = owners.map(([id, name], index) => {
    const own = rows.filter((r) => r.userId === id);
    const held = latest.find((l) => l.id === latestIds[index]);
    const bag: Record<string, number> = {};
    for (const pocket of held?.bag ?? [])
      for (const item of pocket.items) {
        const label = species.itemName(item.showdown ?? item.item.toLowerCase()) ?? item.item;
        bag[label] = (bag[label] ?? 0) + item.quantity;
      }
    return {
      id,
      name,
      columns: milestones.map((m) => {
        const s = own.find((r) => r.milestone === m.name);
        return s
          ? {
              playTime: s.playTime,
              money: s.trainer.money,
              owned: s.pokedex.owned,
              badges: s.trainer.badges.filter(Boolean).length,
              trainerBattlesWon: s.records.trainerBattlesWon,
              trainerBattlesLost: s.records.trainerBattlesLost,
              wildBattlesWon: s.records.wildBattlesWon,
              blackouts: s.records.blackouts,
              fainted: s.faintedSet ?? s.fainted.length,
            }
          : null;
      }),
      fallen: fallenAcross(
        own.map((s) => ({ milestone: s.milestone, fainted: s.fainted })),
        species.describeMember,
      ).map(({ name: mon, sprite, nickname, level, to }) => ({ name: mon, sprite, nickname, level, to, types: species.speciesTypes(mon) })),
      mons: (held?.pokemon ?? []).map((mon) => {
        const details = (mon.details ?? {}) as Details;
        const look = species.describeMember(mon.species, details.gameSpecies ?? mon.species);
        return {
          ...look,
          nickname: mon.nickname,
          level: mon.level,
          caughtLevel: details.obtained?.level ?? null,
          caughtAt: details.obtained?.at ?? null,
          ball: details.ball ?? null,
          happiness: details.happiness ?? null,
          minted: !!details.mintedFrom,
          moves: (details.moveSlots ?? []).flatMap((slot) => (slot.showdown ? [species.moveLook(slot.showdown).name] : [])),
        };
      }),
      bag,
    };
  });
  const page = await leagueOf(row, { id: "", admin: true });
  const names = new Map(page.players.map((p) => [p.id, p.name]));
  const nameOf = (id: string) => names.get(id) ?? "?";
  const champion = page.cup?.champion ?? null;
  const finalSlot = page.cup && !champion ? page.cup.slots.find((slot) => slot.left === 0 && slot.a && slot.b) : undefined;
  const crowned = page.scored ? page.standings.flatMap((s) => (s.won ? [nameOf(s.player)] : [])).join(", ") : champion ? nameOf(champion) : "";
  const top = champion && !page.scored ? [...page.standings].sort((a, b) => Number(b.player === champion) - Number(a.player === champion)) : page.standings;
  return {
    milestones: milestones.map((m) => m.name),
    road: milestones.filter((m) => m.mark !== "tournament").map((m) => m.name),
    trainers,
    league: page.standings.length
      ? {
          podium: top.slice(0, 3).map((s) => ({ name: nameOf(s.player), wins: s.wins, losses: s.losses, points: s.points })),
          champion: crowned || null,
          final: finalSlot ? { a: nameOf(finalSlot.a!), b: nameOf(finalSlot.b!) } : null,
        }
      : null,
    final: finalSlot ? { a: { id: finalSlot.a!, name: nameOf(finalSlot.a!) }, b: { id: finalSlot.b!, name: nameOf(finalSlot.b!) } } : null,
  };
}

export const ballLabel = (species: typeof import("../../shared/species.js")) => (id: string) => species.itemName(id.toLowerCase()) ?? id;


async function shown(c: { req: { raw: Request; param: (name: string) => string } }) {
  const reader = await viewer(c.req.raw);
  if (!reader) return { ok: false as const, error: "signIn" as const, status: 401 as const };
  const row = await findShown(c.req.param("number"), reader);
  if (!row) return { ok: false as const, error: "noSeries" as const, status: 404 as const };
  return { ok: true as const, reader, row };
}

const light = {
  id: quizSession.id,
  hostId: quizSession.hostId,
  phase: quizSession.phase,
  step: quizSession.step,
  closed: quizSession.closed,
  version: quizSession.version,
  openedAt: quizSession.openedAt,
  steps: sql<number>`json_array_length(${quizSession.script})`,
  questionSteps: sql<number[]>`coalesce((select json_group_array(e.key order by e.key) from json_each(${quizSession.script}) as e where e.value ->> 'kind' = 'question'), '[]')`.mapWith((value: string) => JSON.parse(value)),
  current: sql<QuizStep | null>`${quizSession.script} -> (case when ${quizSession.step} < 0 then '$[#' else '$[' end || ${quizSession.step} || ']')`.mapWith((value: string) => JSON.parse(value)),
  betAt: sql<number | null>`(select e.key from json_each(${quizSession.script}) as e where e.value ->> 'kind' = 'bet' order by e.key limit 1)`,
  bet: sql<Extract<QuizStep, { kind: "bet" }> | null>`(select json(e.value) from json_each(${quizSession.script}) as e where e.value ->> 'kind' = 'bet' order by e.key limit 1)`.mapWith((value: string) => JSON.parse(value)),
};

type Session = {
  id: string;
  hostId: string | null;
  phase: QuizState["session"] extends infer S ? (S extends { phase: infer P } ? P : never) : never;
  step: number;
  closed: boolean;
  version: number;
  openedAt: Date | null;
  steps: number;
  questionSteps: number[];
  current: QuizStep | null;
  betAt: number | null;
  bet: Extract<QuizStep, { kind: "bet" }> | null;
};

async function openOf(seriesId: string): Promise<Session | undefined> {
  const [open] = await db.select(light).from(quizSession).where(and(eq(quizSession.seriesId, seriesId), ne(quizSession.phase, "final"))).limit(1);
  return open as Session | undefined;
}

async function lastFinalOf(seriesId: string): Promise<Session | undefined> {
  const [last] = await db.select(light).from(quizSession).where(and(eq(quizSession.seriesId, seriesId), eq(quizSession.phase, "final"))).orderBy(descNullsFirst(quizSession.finishedAt)).limit(1);
  return last as Session | undefined;
}

function revealedUpTo(session: Session): number {
  if (session.phase === "final") return session.steps;
  return session.current?.kind === "question" && !session.closed ? session.step - 1 : session.step;
}

async function rankOf(session: Session) {
  const players = await db
    .select({ id: user.id, name: user.name })
    .from(quizPlayer)
    .innerJoin(user, eq(user.id, quizPlayer.userId))
    .where(eq(quizPlayer.sessionId, session.id))
    .orderBy(asc(quizPlayer.joinedAt));
  const answers = await db.select().from(quizAnswer).where(eq(quizAnswer.sessionId, session.id));
  const upTo = revealedUpTo(session);
  const lastAsked = session.questionSteps.findLast((index) => index <= upTo) ?? -1;
  return {
    answers,
    players: players
      .map((p) => {
        const own = answers.filter((a) => a.userId === p.id && a.step <= upTo);
        return { ...p, points: own.reduce((all, a) => all + a.points, 0), gained: lastAsked < 0 ? null : (own.find((a) => a.step === lastAsked)?.points ?? 0) };
      })
      .sort((a, b) => b.points - a.points),
  };
}

async function finalResult(row: SeriesRow): Promise<{ ids: [string, string]; games: [number, number] } | null> {
  const page = await leagueOf(row, { id: "", admin: true });
  const slot = page.cup?.slots.find((one) => one.left === 0 && one.a && one.b);
  if (!slot || slot.gamesA === null || slot.gamesB === null || Math.max(slot.gamesA, slot.gamesB) < 2) return null;
  return { ids: [slot.a!, slot.b!], games: [slot.gamesA, slot.gamesB] };
}

async function betOf(session: Session, reader: Viewer, result: Awaited<ReturnType<typeof finalResult>>, joined: boolean): Promise<QuizBet | null> {
  const step = session.bet;
  if (!step || session.betAt === null) return null;
  const live = session.phase === "live" && session.step === session.betAt;
  const reached = session.phase === "final" || session.step > session.betAt || (live && session.closed);
  const placed = await db
    .select({ userId: quizBet.userId, name: user.name, gamesA: quizBet.gamesA, gamesB: quizBet.gamesB })
    .from(quizBet)
    .innerJoin(user, eq(user.id, quizBet.userId))
    .where(eq(quizBet.sessionId, session.id));
  const choiceOf = (one: { gamesA: number; gamesB: number }) => BET_SCORES.findIndex(([a, b]) => a === one.gamesA && b === one.gamesB);
  const mine = placed.find((one) => one.userId === reader.id);
  const finalist = !FINALISTS_BET && (reader.id === step.a.id || reader.id === step.b.id);
  const ended = result && new Set(result.ids).has(step.a.id) && new Set(result.ids).has(step.b.id) ? (result.ids[0] === step.a.id ? { a: result.games[0], b: result.games[1] } : { a: result.games[1], b: result.games[0] }) : null;
  return {
    a: step.a,
    b: step.b,
    live,
    closed: reached,
    closesIn: live && session.openedAt ? session.openedAt.getTime() + BET_SECONDS * 1000 - Date.now() : 0,
    canBet: live && !session.closed && joined && !finalist && !mine,
    mine: mine ? choiceOf(mine) : null,
    placed: placed.length,
    counts: reached ? BET_SCORES.map((_, index) => placed.filter((one) => choiceOf(one) === index).length) : null,
    voters: reached ? BET_SCORES.map((_, index) => placed.filter((one) => choiceOf(one) === index).map((one) => one.name)) : null,
    result: ended,
    called: ended ? placed.filter((one) => one.gamesA === ended.a && one.gamesB === ended.b).map((one) => one.name) : null,
  };
}

async function pollsOf(session: Session, reader: Viewer, joined: boolean, players: number): Promise<{ survey: QuizSurvey | null; polls: { poll: PollKey; counts: number[] }[] | null }> {
  const live = session.phase === "live" && session.current?.kind === "survey";
  if (!live && session.phase !== "final") return { survey: null, polls: null };
  const votes = await db.select({ userId: quizVote.userId, poll: quizVote.poll, choice: quizVote.choice }).from(quizVote).where(eq(quizVote.sessionId, session.id));
  const countsOf = (poll: PollKey) => Array.from({ length: POLLS[poll] }, (_, index) => votes.filter((v) => v.poll === poll && v.choice === index).length);
  const byPlayer = new Map<string, number>();
  for (const v of votes) byPlayer.set(v.userId, (byPlayer.get(v.userId) ?? 0) + 1);
  const survey = live
    ? {
        closed: session.closed,
        closesIn: session.openedAt ? session.openedAt.getTime() + SURVEY_SECONDS * 1000 - Date.now() : 0,
        canVote: !session.closed && joined,
        mine: Object.fromEntries(votes.filter((v) => v.userId === reader.id).map((v) => [v.poll, v.choice])),
        done: Math.min(players, [...byPlayer.values()].filter((n) => n >= POLL_KEYS.length).length),
      }
    : null;
  const polls = session.phase === "final" ? POLL_KEYS.filter((key) => votes.some((v) => v.poll === key)).map((key) => ({ poll: key, counts: countsOf(key) })) : null;
  return { survey, polls };
}

async function stateOf(row: SeriesRow, reader: Viewer): Promise<QuizState> {
  const finished = await opens(row);
  const lastFinal = finished ? await lastFinalOf(row.id) : undefined;
  const session = finished ? ((await openOf(row.id)) ?? lastFinal) : undefined;
  const result = finished ? await finalResult(row) : null;
  const base = {
    unlocked: !!lastFinal,
    canHost: finished && !!reader.admin,
    lastRank: lastFinal ? (await rankOf(lastFinal)).players.map(({ name, points }) => ({ name, points })) : null,
    lastBet: lastFinal ? await betOf(lastFinal, reader, result, false) : null,
  };
  if (!session) return { ...base, session: null };
  const { answers, players } = await rankOf(session);
  const [host] = session.hostId ? await db.select({ name: user.name }).from(user).where(eq(user.id, session.hostId)) : [];
  const joined = players.some((p) => p.id === reader.id);
  const step = session.phase === "live" ? (session.current ?? undefined) : undefined;
  const asked = session.questionSteps.filter((index) => session.phase === "final" || index <= session.step).length;
  let question: NonNullable<QuizState["session"]>["question"] = null;
  if (step?.kind === "question") {
    const here = answers.filter((a) => a.step === session.step);
    const closesIn = session.openedAt ? session.openedAt.getTime() + QUESTION_SECONDS * 1000 - Date.now() : 0;
    question = {
      question: step.question,
      closesIn,
      closed: session.closed,
      answered: here.length,
      mine: here.find((a) => a.userId === reader.id)?.choice ?? null,
      answer: session.closed ? step.answer : null,
      counts: session.closed ? step.question.options.map((_, index) => here.filter((a) => a.choice === index).length) : null,
      gained: session.closed ? (here.find((a) => a.userId === reader.id)?.points ?? (joined ? 0 : null)) : null,
    };
  }
  return {
    ...base,
    session: {
      id: session.id,
      host: session.hostId === reader.id,
      hostName: host?.name ?? "?",
      phase: session.phase,
      step: session.step,
      closed: session.closed,
      steps: session.steps,
      questions: session.questionSteps.length,
      asked,
      joined,
      you: joined ? reader.id : null,
      canJoin: !joined && session.phase !== "final" && (!!reader.admin || (await plays(row.id, reader.id))),
      players,
      question,
      slide: step?.kind === "slide" ? step.slide : null,
      bet: await betOf(session, reader, result, joined),
      ...(await pollsOf(session, reader, joined, players.length)),
    },
  };
}

async function opens(row: SeriesRow): Promise<boolean> {
  if (row.state === "finished") return true;
  const [held] = await db.select({ state: cup.state }).from(cup).where(eq(cup.seriesId, row.id));
  return held?.state === "started";
}

async function bump(id: string) {
  await db
    .update(quizSession)
    .set({ version: sql`${quizSession.version} + 1` })
    .where(eq(quizSession.id, id));
}

export const wrapped = new Hono();

wrapped.get("/:number/quiz/clock", async (c) => {
  const got = await shown(c);
  if (!got.ok) return c.json({ error: t(c)[got.error] }, got.status);
  const [held] = await db
    .select({ id: quizSession.id, version: quizSession.version, phase: quizSession.phase })
    .from(quizSession)
    .where(eq(quizSession.seriesId, got.row.id))
    .orderBy(sql`${quizSession.phase} = 'final'`, desc(quizSession.createdAt))
    .limit(1);
  return c.json({ clock: held ? `${held.id}:${held.version}:${held.phase}` : "" } satisfies QuizClock);
});

wrapped.get("/:number/wrapped", async (c) => {
  const got = await shown(c);
  if (!got.ok) return c.json({ error: t(c)[got.error] }, got.status);
  if (!(await opens(got.row))) return c.json({ error: t(c).notFinished }, 403);
  const [done] = await db
    .select({ script: quizSession.script })
    .from(quizSession)
    .where(and(eq(quizSession.seriesId, got.row.id), eq(quizSession.phase, "final")))
    .orderBy(descNullsFirst(quizSession.finishedAt))
    .limit(1);
  if (!done) return c.json({ error: t(c).locked }, 403);
  const solo = done.script.flatMap((step) => (step.kind === "slide" && step.slide.kind !== "standings" && !(step.slide.kind === "chapter" && (step.slide.chapter === "round" || step.slide.chapter === "lightning" || step.slide.chapter === "next")) ? [step.slide] : []));
  let chapter = 0;
  return c.json({ slides: solo.map((one) => (one.kind === "chapter" ? { ...one, number: ++chapter } : one)) } satisfies WrappedPage);
});

wrapped.get("/:number/quiz", async (c) => {
  const got = await shown(c);
  if (!got.ok) return c.json({ error: t(c)[got.error] }, got.status);
  return c.json(await stateOf(got.row, got.reader));
});

wrapped.post("/:number/quiz", async (c) => {
  const got = await shown(c);
  if (!got.ok) return c.json({ error: t(c)[got.error] }, got.status);
  if (!got.reader.admin) return c.json({ error: t(c).hostOnly }, 403);
  if (!(await opens(got.row))) return c.json({ error: t(c).notFinished }, 403);
  const [open] = await db.select({ id: quizSession.id }).from(quizSession).where(and(eq(quizSession.seriesId, got.row.id), ne(quizSession.phase, "final")));
  if (!open) {
    const id = crypto.randomUUID();
    const species = await import("../../shared/species.js");
    const script: QuizStep[] = scriptOf(await factsOf(got.row), id, { ball: ballLabel(species), item: (label) => label });
    await db.insert(quizSession).values({ id, seriesId: got.row.id, hostId: got.reader.id, script }).onConflictDoNothing();
  }
  return c.json(await stateOf(got.row, got.reader));
});

wrapped.post("/:number/quiz/vote", async (c) => {
  const got = await shown(c);
  if (!got.ok) return c.json({ error: t(c)[got.error] }, got.status);
  const input = await body(c.req.raw, voteInput);
  if (!input) return c.json({ error: "Bad body" }, 400);
  const open = await openOf(got.row.id);
  if (!open || open.phase !== "live") return c.json({ error: t(c).noQuiz }, 404);
  if (open.step !== input.step || open.current?.kind !== "survey") return c.json({ error: t(c).moved }, 409);
  if (open.closed || input.choice >= POLLS[input.poll] || Date.now() - (open.openedAt?.getTime() ?? 0) > SURVEY_SECONDS * 1000 + GRACE_MS) return c.json({ error: t(c).notOpen }, 409);
  const [member] = await db.select().from(quizPlayer).where(and(eq(quizPlayer.sessionId, open.id), eq(quizPlayer.userId, got.reader.id)));
  if (!member) return c.json({ error: t(c).notJoined }, 403);
  await db
    .insert(quizVote)
    .values({ sessionId: open.id, userId: got.reader.id, poll: input.poll, choice: input.choice })
    .onConflictDoUpdate({ target: [quizVote.sessionId, quizVote.userId, quizVote.poll], set: { choice: input.choice, votedAt: new Date() } });
  await bump(open.id);
  return c.json({});
});

wrapped.post("/:number/quiz/bet", async (c) => {
  const got = await shown(c);
  if (!got.ok) return c.json({ error: t(c)[got.error] }, got.status);
  const input = await body(c.req.raw, betInput);
  if (!input) return c.json({ error: "Bad body" }, 400);
  const open = await openOf(got.row.id);
  if (!open || open.phase !== "live") return c.json({ error: t(c).noQuiz }, 404);
  const step = open.current;
  if (open.step !== input.step || step?.kind !== "bet") return c.json({ error: t(c).moved }, 409);
  if (open.closed || Date.now() - (open.openedAt?.getTime() ?? 0) > BET_SECONDS * 1000 + GRACE_MS) return c.json({ error: t(c).notOpen }, 409);
  if (!FINALISTS_BET && (got.reader.id === step.a.id || got.reader.id === step.b.id)) return c.json({ error: t(c).finalist }, 403);
  const [member] = await db.select().from(quizPlayer).where(and(eq(quizPlayer.sessionId, open.id), eq(quizPlayer.userId, got.reader.id)));
  if (!member) return c.json({ error: t(c).notJoined }, 403);
  const [games] = [BET_SCORES[input.choice]!];
  const [stored] = await db
    .insert(quizBet)
    .values({ sessionId: open.id, userId: got.reader.id, gamesA: games[0], gamesB: games[1] })
    .onConflictDoNothing()
    .returning({ userId: quizBet.userId });
  if (!stored) return c.json({ error: t(c).answered }, 409);
  await bump(open.id);
  return c.json({});
});

wrapped.post("/:number/quiz/back", async (c) => {
  const got = await shown(c);
  if (!got.ok) return c.json({ error: t(c)[got.error] }, got.status);
  if (!got.reader.admin) return c.json({ error: t(c).hostOnly }, 403);
  const input = await body(c.req.raw, advanceInput);
  if (!input) return c.json({ error: "Bad body" }, 400);
  const open = (await openOf(got.row.id)) ?? null;
  if (!open || open.phase !== "live" || open.step <= 0) return c.json({ error: t(c).noQuiz }, 404);
  if (open.step !== input.step || open.closed !== input.closed) return c.json({ error: t(c).moved }, 409);
  const target = open.step - 1;
  const [held] = await db
    .select({ kind: sql<string>`${quizSession.script} -> ${`$[${target}]`} ->> 'kind'` })
    .from(quizSession)
    .where(eq(quizSession.id, open.id));
  await db
    .update(quizSession)
    .set({ step: target, closed: held?.kind === "question" || held?.kind === "bet" || held?.kind === "survey", version: sql`${quizSession.version} + 1` })
    .where(and(eq(quizSession.id, open.id), eq(quizSession.step, open.step), eq(quizSession.closed, open.closed)));
  return c.json(await stateOf(got.row, got.reader));
});

wrapped.delete("/:number/quiz", async (c) => {
  const got = await shown(c);
  if (!got.ok) return c.json({ error: t(c)[got.error] }, got.status);
  if (!got.reader.admin) return c.json({ error: t(c).hostOnly }, 403);
  await db.delete(quizSession).where(and(eq(quizSession.seriesId, got.row.id), ne(quizSession.phase, "final")));
  return c.json(await stateOf(got.row, got.reader));
});

wrapped.post("/:number/quiz/join", async (c) => {
  const got = await shown(c);
  if (!got.ok) return c.json({ error: t(c)[got.error] }, got.status);
  const open = await openOf(got.row.id);
  if (!open) return c.json({ error: t(c).noQuiz }, 404);
  if (!got.reader.admin && !(await plays(got.row.id, got.reader.id))) return c.json({ error: t(c).cannotJoin }, 403);
  const [added] = await db.insert(quizPlayer).values({ sessionId: open.id, userId: got.reader.id }).onConflictDoNothing().returning({ userId: quizPlayer.userId });
  if (added) await bump(open.id);
  return c.json(await stateOf(got.row, got.reader));
});

wrapped.post("/:number/quiz/answer", async (c) => {
  const got = await shown(c);
  if (!got.ok) return c.json({ error: t(c)[got.error] }, got.status);
  const input = await body(c.req.raw, answerInput);
  if (!input) return c.json({ error: "Bad body" }, 400);
  const open = await openOf(got.row.id);
  if (!open || open.phase !== "live") return c.json({ error: t(c).noQuiz }, 404);
  const step = open.current;
  if (open.step !== input.step || step?.kind !== "question") return c.json({ error: t(c).moved }, 409);
  const elapsed = Date.now() - (open.openedAt?.getTime() ?? 0);
  if (open.closed || elapsed > QUESTION_SECONDS * 1000 + GRACE_MS || input.choice >= step.question.options.length) return c.json({ error: t(c).notOpen }, 409);
  const [member] = await db.select().from(quizPlayer).where(and(eq(quizPlayer.sessionId, open.id), eq(quizPlayer.userId, got.reader.id)));
  if (!member) return c.json({ error: t(c).notJoined }, 403);
  const [stored] = await db
    .insert(quizAnswer)
    .values({ sessionId: open.id, userId: got.reader.id, step: open.step, choice: input.choice, points: scoreOf(input.choice === step.answer, elapsed) })
    .onConflictDoNothing()
    .returning({ step: quizAnswer.step });
  if (!stored) return c.json({ error: t(c).answered }, 409);
  await bump(open.id);
  return c.json({});
});

wrapped.post("/:number/quiz/advance", async (c) => {
  const got = await shown(c);
  if (!got.ok) return c.json({ error: t(c)[got.error] }, got.status);
  if (!got.reader.admin) return c.json({ error: t(c).hostOnly }, 403);
  const input = await body(c.req.raw, advanceInput);
  if (!input) return c.json({ error: "Bad body" }, 400);
  const open = await openOf(got.row.id);
  if (!open) return c.json({ error: t(c).noQuiz }, 404);
  if (open.step !== input.step || open.closed !== input.closed) return c.json({ error: t(c).moved }, 409);
  const current = open.current;
  const next =
    open.phase === "live" && (current?.kind === "question" || current?.kind === "bet" || current?.kind === "survey") && !open.closed
      ? { closed: true }
      : open.step + 1 >= open.steps
        ? { phase: "final" as const, finishedAt: new Date(), closed: false }
        : { phase: "live" as const, step: open.step + 1, closed: false, openedAt: new Date() };
  await db
    .update(quizSession)
    .set({ ...next, version: sql`${quizSession.version} + 1` })
    .where(and(eq(quizSession.id, open.id), eq(quizSession.step, open.step), eq(quizSession.closed, open.closed)));
  return c.json(await stateOf(got.row, got.reader));
});
