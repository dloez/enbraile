import { Link, useParams } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import * as z from "zod";
import { PixelIcon } from "@/components/pixel-icon";
import { TypeTag } from "@/components/pc/summary";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { Button } from "@/components/ui/button";
import { Backdrop, Confetti, delay, Rise } from "@/league/tournament-reveal";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { GOLD, hueOf, hueOfSlide, Podium, SlideView, SoundToggle, Spinner } from "@/series/wrapped";
import { sfx } from "@/series/wrapped-sound";
import { messages } from "../../shared/i18n";
import { seriesPage } from "../../shared/series";
import { QUESTION_SECONDS, type QuestionType, type QuizOption, type QuizQuestion, type QuizState, quizClock, quizState, type QuizBet, BET_SCORES, BET_SECONDS, type PollKey, POLL_KEYS, SURVEY_SECONDS, type QuizSurvey } from "../../shared/wrapped";

type Session = NonNullable<QuizState["session"]>;
type Asked = NonNullable<Session["question"]>;

const t = messages({
  en: {
    live: "Live quiz",
    loading: "Opening the quiz…",
    back: "Back",
    leave: "Back to the series",
    none: "No live quiz is running",
    host: "Host a live quiz",
    lobbyLines: ["How well", "do you know", "this series?"],
    joinAt: "Join at",
    ready: (n: number) => (n === 1 ? "1 trainer in the arena" : `${n} trainers in the arena`),
    waiting: "Waiting for challengers…",
    join: "Join the quiz",
    joined: "You're in. The host starts it from here.",
    start: "Start",
    closeNow: "Close the question",
    closeVote: "Close the vote",
    next: "Next",
    finish: "Show the winners",
    discard: "Discard this quiz",
    surveyEyebrow: "The next series · quick vote",
    surveyMine: (n: number, of: number) => `Tap your pick on each: ${n} of ${of} done. You can change them until time's up`,
    surveyWatch: "Everyone's voting on their own screen",
    surveyClosed: "Votes are in. The results come with the final podium",
    surveyDone: (n: number, of: number) => `${n} of ${of} finished`,
    pollsTitle: "The next series: what the room wants",
    polls: {
      generations: { short: "Generations", question: "Add more generations?", options: ["Keep Gen 1–5", "Add Gen 6–7 (Gen 1–7)", "Add Gen 6–9 (Gen 1–9)"], chips: ["Gen 1–5", "+ Gen 6–7", "+ Gen 6–9"] },
      abilities: { short: "Changing abilities", question: "Changing a Pokémon's ability should be…", options: ["As easy as now", "Harder (it costs more)", "Not allowed"], chips: ["Easy", "Harder", "No"] },
      natures: { short: "Changing natures", question: "Changing a Pokémon's nature should be…", options: ["As easy as now", "Harder (it costs more)", "Not allowed"], chips: ["Easy", "Harder", "No"] },
      moves: { short: "Changing moves", question: "Changing a Pokémon's moves should be…", options: ["As easy as now", "Harder (it costs more)", "Not allowed"], chips: ["Easy", "Harder", "No"] },
      legendaries: { short: "Legendaries", question: "Legendaries and mythicals…", options: ["Catch but never use, as now", "One allowed per team", "All allowed"], chips: ["Never", "One per team", "All"] },
      shinies: { short: "Shiny odds", question: "Should shinies appear more often?", options: ["Keep the normal odds", "A bit more often", "A lot more often"], chips: ["Normal", "A bit more", "A lot more"] },
      fainted: { short: "Fainted Pokémon", question: "When a Pokémon faints…", options: ["It stays dead, as now", "There's some way to revive it", "Lives: a set number of Pokémon may fall, each faint uses one"], chips: ["Dead", "Revive", "Lives"] },
      gymRewards: { short: "Gym rewards", question: "Should beating a gym give a reward?", options: ["No, as now", "Yes, a reward for each gym"], chips: ["No", "Yes"] },
      terastal: { short: "Terastal", question: "Should Terastal be allowed?", options: ["No, banned as now", "Yes"], chips: ["No", "Yes"] },
      mega: { short: "Mega Evolution", question: "Should Mega Evolution be allowed?", options: ["No, off as now", "Yes"], chips: ["No", "Yes"] },
      league: { short: "League length", question: "The league should be…", options: ["Fine as it was", "Shorter"], chips: ["Fine", "Shorter"] },
      tournament: { short: "Tournament length", question: "The tournament should be…", options: ["Fine as it was", "Shorter"], chips: ["Fine", "Shorter"] },
      format: { short: "Battle format", question: "Battle format", options: ["Singles, 1v1, as now", "Doubles, 2v2"], chips: ["Singles", "Doubles"] },
      sheets: { short: "Open or closed sheets", question: "League and tournament games should be played with…", options: ["Closed sheets: teams hidden until the battle", "Open sheets: both teams shown"], chips: ["Closed", "Open"] },
      rivalPc: { short: "Rival's PC", question: "Before a match, how much of your rival's PC should you see?", options: ["All of it", "Limited (e.g. species only)", "None"], chips: ["All", "Limited", "None"] },
    } satisfies Record<PollKey, { short: string; question: string; options: string[]; chips: string[] }>,
    betEyebrow: "Place your bets",
    betTitle: "How does the final end?",
    betsIn: (n: number, of: number) => `${n} of ${of} bets in`,
    noSelfBet: "You're in the final: no betting on yourself",
    watchingBets: "You're watching: join the quiz to bet",
    bets: (n: number) => (n === 1 ? "1 bet" : `${n} bets`),
    backing: (a: string, pa: number, b: string, pb: number) => `${pa}% back ${a} · ${pb}% back ${b}`,
    called: (a: string, ga: number, gb: number, b: string, who: string) => `The final ended ${a} ${ga}–${gb} ${b}. Called it: ${who}`,
    nobody: (a: string, ga: number, gb: number, b: string) => `The final ended ${a} ${ga}–${gb} ${b}. Nobody called it`,
    betsWait: (n: number) => `${n} bets on the final. Results once it's played`,
    screens: (n: number, of: number) => `Screen ${n} of ${of} · ${of - n} left`,
    hostedBy: (name: string) => `Hosted by ${name}`,
    questionOf: (n: number, of: number) => `Question ${n} of ${of}`,
    answered: (n: number, of: number) => `${n} of ${of} answered`,
    locked: "Answer locked in",
    late: "Time's up",
    right: "Nailed it!",
    wrong: "Nope.",
    gained: (n: number) => `+${n}`,
    points: (n: number) => `${n} pts`,
    standings: "Standings",
    winners: "Who was really paying attention",
    lost: "The quiz is gone; reload",
    questions: {
      firstFallen: (p: Record<string, string>) => `${p.mon} was the very first to fall. Whose was it?`,
      deadliestStretch: () => "The deadliest stretch of road. Where did the most Pokémon fall?",
      grindStretch: (p: Record<string, string>) => `From ${p.from} to ${p.to}: who grinded the longest?`,
      wildWins: () => "Who beat up the most wild Pokémon?",
      favouriteBall: () => "The group's ball of choice. Which one caught the most?",
      oldestCatch: () => "Which of these is the oldest catch still hanging around?",
      biggestGrowth: () => "Glow-up of the series: who gained the most levels since being caught?",
      happiest: () => "Who has the most Pokémon that absolutely adore them?",
      mints: () => "Who ate their way through the most mints?",
      popularMove: () => "Everyone's favourite button. Which move do the most Pokémon know?",
      fallenType: () => "Which type took the heaviest losses?",
      fallenHigh: (p: Record<string, string>) => `Who lost the most Pokémon at level ${p.level} or higher?`,
    } satisfies Record<QuestionType, (p: Record<string, string>) => string>,
  },
  es: {
    live: "Concurso en directo",
    loading: "Abriendo el concurso…",
    back: "Atrás",
    leave: "Volver a la serie",
    none: "No hay ningún concurso en directo",
    host: "Presentar un concurso",
    lobbyLines: ["¿Cuánto", "sabéis de", "esta serie?"],
    joinAt: "Únete en",
    ready: (n: number) => (n === 1 ? "1 entrenador en la arena" : `${n} entrenadores en la arena`),
    waiting: "Esperando aspirantes…",
    join: "Unirme al concurso",
    joined: "Estás dentro. El presentador lo arranca desde aquí.",
    start: "Empezar",
    closeNow: "Cerrar la pregunta",
    closeVote: "Cerrar la votación",
    next: "Siguiente",
    finish: "Ver a los ganadores",
    discard: "Descartar este concurso",
    surveyEyebrow: "La próxima serie · votación rápida",
    surveyMine: (n: number, of: number) => `Toca tu opción en cada una: ${n} de ${of} hechas. Puedes cambiarlas hasta que acabe el tiempo`,
    surveyWatch: "Cada uno vota en su pantalla",
    surveyClosed: "Votos recogidos. Los resultados salen con el podio final",
    surveyDone: (n: number, of: number) => `${n} de ${of} han terminado`,
    pollsTitle: "La próxima serie: lo que quiere la sala",
    polls: {
      generations: { short: "Generaciones", question: "¿Añadimos más generaciones?", options: ["Seguir con Gen 1–5", "Añadir Gen 6–7 (Gen 1–7)", "Añadir Gen 6–9 (Gen 1–9)"], chips: ["Gen 1–5", "+ Gen 6–7", "+ Gen 6–9"] },
      abilities: { short: "Cambiar habilidades", question: "Cambiar la habilidad de un Pokémon debería ser…", options: ["Tan fácil como ahora", "Más difícil (cuesta más)", "No permitido"], chips: ["Fácil", "Más difícil", "No"] },
      natures: { short: "Cambiar naturalezas", question: "Cambiar la naturaleza de un Pokémon debería ser…", options: ["Tan fácil como ahora", "Más difícil (cuesta más)", "No permitido"], chips: ["Fácil", "Más difícil", "No"] },
      moves: { short: "Cambiar movimientos", question: "Cambiar los movimientos de un Pokémon debería ser…", options: ["Tan fácil como ahora", "Más difícil (cuesta más)", "No permitido"], chips: ["Fácil", "Más difícil", "No"] },
      legendaries: { short: "Legendarios", question: "Legendarios y singulares…", options: ["Capturar pero nunca usar, como ahora", "Uno permitido por equipo", "Todos permitidos"], chips: ["Nunca", "Uno por equipo", "Todos"] },
      shinies: { short: "Probabilidad shiny", question: "¿Deberían salir shinies más a menudo?", options: ["Probabilidad normal", "Algo más a menudo", "Mucho más a menudo"], chips: ["Normal", "Algo más", "Mucho más"] },
      fainted: { short: "Pokémon debilitados", question: "Cuando un Pokémon se debilita…", options: ["Se queda muerto, como ahora", "Hay alguna forma de revivirlo", "Vidas: pueden caer un número fijo de Pokémon, cada debilitado gasta una"], chips: ["Muerto", "Revivir", "Vidas"] },
      gymRewards: { short: "Premios de gimnasio", question: "¿Debería dar premio ganar un gimnasio?", options: ["No, como ahora", "Sí, un premio por gimnasio"], chips: ["No", "Sí"] },
      terastal: { short: "Teracristal", question: "¿Permitimos el Teracristal?", options: ["No, prohibido como ahora", "Sí"], chips: ["No", "Sí"] },
      mega: { short: "Megaevolución", question: "¿Permitimos la Megaevolución?", options: ["No, desactivada como ahora", "Sí"], chips: ["No", "Sí"] },
      league: { short: "Duración de la liga", question: "La liga debería ser…", options: ["Bien como estaba", "Más corta"], chips: ["Bien", "Más corta"] },
      tournament: { short: "Duración del torneo", question: "El torneo debería ser…", options: ["Bien como estaba", "Más corto"], chips: ["Bien", "Más corto"] },
      format: { short: "Formato de combate", question: "Formato de combate", options: ["Individual, 1v1, como ahora", "Dobles, 2v2"], chips: ["Individual", "Dobles"] },
      sheets: { short: "Hoja abierta o cerrada", question: "Los combates de liga y torneo deberían jugarse con…", options: ["Hoja cerrada: equipos ocultos hasta el combate", "Hoja abierta: ambos equipos a la vista"], chips: ["Cerrada", "Abierta"] },
      rivalPc: { short: "PC del rival", question: "Antes de un combate, ¿cuánto del PC de tu rival deberías ver?", options: ["Todo", "Limitado (p. ej. solo especies)", "Nada"], chips: ["Todo", "Limitado", "Nada"] },
    } satisfies Record<PollKey, { short: string; question: string; options: string[]; chips: string[] }>,
    betEyebrow: "Haced vuestras apuestas",
    betTitle: "¿Cómo acaba la final?",
    betsIn: (n: number, of: number) => `${n} de ${of} apuestas hechas`,
    noSelfBet: "Estás en la final: no apuestas sobre ti",
    watchingBets: "Estás mirando: únete al concurso para apostar",
    bets: (n: number) => (n === 1 ? "1 apuesta" : `${n} apuestas`),
    backing: (a: string, pa: number, b: string, pb: number) => `${pa}% con ${a} · ${pb}% con ${b}`,
    called: (a: string, ga: number, gb: number, b: string, who: string) => `La final acabó ${a} ${ga}–${gb} ${b}. Acertaron: ${who}`,
    nobody: (a: string, ga: number, gb: number, b: string) => `La final acabó ${a} ${ga}–${gb} ${b}. Nadie acertó`,
    betsWait: (n: number) => `${n} apuestas en la final. Resultados cuando se juegue`,
    screens: (n: number, of: number) => `Pantalla ${n} de ${of} · quedan ${of - n}`,
    hostedBy: (name: string) => `Presenta ${name}`,
    questionOf: (n: number, of: number) => `Pregunta ${n} de ${of}`,
    answered: (n: number, of: number) => `${n} de ${of} han respondido`,
    locked: "Respuesta enviada",
    late: "Se acabó el tiempo",
    right: "¡Clavado!",
    wrong: "Nop.",
    gained: (n: number) => `+${n}`,
    points: (n: number) => `${n} pts`,
    standings: "Clasificación",
    winners: "Quién estaba de verdad atento",
    lost: "El concurso ya no está; recarga",
    questions: {
      firstFallen: (p: Record<string, string>) => `${p.mon} fue el primero en caer. ¿De quién era?`,
      deadliestStretch: () => "El tramo más mortal. ¿Dónde cayeron más Pokémon?",
      grindStretch: (p: Record<string, string>) => `De ${p.from} a ${p.to}: ¿quién farmeó más tiempo?`,
      wildWins: () => "¿Quién apalizó a más Pokémon salvajes?",
      favouriteBall: () => "La Ball favorita del grupo. ¿Cuál capturó más?",
      oldestCatch: () => "¿Cuál de estos es la captura más antigua que sigue por ahí?",
      biggestGrowth: () => "El estirón de la serie: ¿quién ha subido más niveles desde su captura?",
      happiest: () => "¿Quién tiene más Pokémon que le adoran con locura?",
      mints: () => "¿Quién se zampó más mentas?",
      popularMove: () => "El botón favorito de todos. ¿Qué movimiento conocen más Pokémon?",
      fallenType: () => "¿Qué tipo sufrió más bajas?",
      fallenHigh: (p: Record<string, string>) => `¿Quién perdió más Pokémon de nivel ${p.level} o más?`,
    } satisfies Record<QuestionType, (p: Record<string, string>) => string>,
  },
});

const TILES = ["bg-red", "bg-cyan", "bg-yellow", "bg-green"] as const;
const SHAPES = ["▲", "◆", "●", "■"] as const;

const done = z.object({});

export function QuizPage() {
  const { number } = useParams({ from: "/series/$number/quiz" });
  const [state, setState] = useState<QuizState | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const clock = useRef<string | null>(null);
  const deadline = useRef<{ step: number; at: number } | null>(null);
  const path = `/series/${encodeURIComponent(number)}/quiz`;


  const asked = useRef(0);
  const shown = useRef(0);
  const read = async () => {
    const ticket = ++asked.current;
    const got = await api(path, quizState);
    if (ticket < shown.current) return;
    shown.current = ticket;
    const q = got.session?.question;
    const bet = got.session?.bet;
    const survey = got.session?.survey;
    const closesIn = q && !q.closed ? q.closesIn : bet?.live && !bet.closed ? bet.closesIn : survey && !survey.closed ? survey.closesIn : null;
    if (closesIn !== null && got.session) deadline.current = { step: got.session.step, at: Date.now() + closesIn };
    setState(got);
  };

  useEffect(() => {
    let live = true;
    api(`/series/${encodeURIComponent(number)}`, seriesPage).then((got) => live && setName(got.name), () => undefined);
    let pausedUntil = 0;
    let readFailed = false;
    const hold = (caught: unknown): boolean => {
      if (!(caught instanceof ApiError) || caught.retryAfterMs <= 0) return false;
      pausedUntil = Date.now() + caught.retryAfterMs;
      return true;
    };
    const refresh = () =>
      read().then(
        () => {
          if (readFailed && live) setError(null);
          readFailed = false;
        },
        (caught: unknown) => {
          if (hold(caught)) clock.current = null;
          readFailed = true;
          if (live) setError(caught instanceof Error ? caught.message : t.lost);
        },
      );
    let tick = 0;
    const poll = () => {
      tick++;
      if (document.hidden || Date.now() < pausedUntil || (clock.current?.endsWith(":final") && tick % 5 !== 0)) return;
      api(`${path}/clock`, quizClock).then((got) => {
        if (!live || got.clock === clock.current) return;
        clock.current = got.clock;
        void refresh();
      }, hold);
    };
    void refresh();
    const timer = window.setInterval(poll, 1000);
    return () => {
      live = false;
      window.clearInterval(timer);
    };
  }, [path, number]);

  const act = async (run: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await run();
      clock.current = null;
      await read();
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t.lost);
    }
    setBusy(false);
  };

  const session = state?.session ?? null;
  const back = () => session && act(() => api(`${path}/back`, quizState, { body: { step: session.step, closed: session.closed } }));
  const advance = () => session && act(() => api(`${path}/advance`, quizState, { body: { step: session.step, closed: session.closed } }));
  const vote = (poll: PollKey, choice: number) => session && act(() => api(`${path}/vote`, done, { body: { step: session.step, poll, choice } }));
  const placeBet = (choice: number) => session && act(() => api(`${path}/bet`, done, { body: { step: session.step, choice } }));
  const answer = (choice: number) => session && act(() => api(`${path}/answer`, done, { body: { step: session.step, choice } }));
  const open = session && session.phase !== "final" ? session : null;
  const hosting = !!open?.host;

  useEffect(() => {
    if (!hosting) return;
    const keys = (event: KeyboardEvent) => {
      if (busy || (event.target instanceof HTMLElement && event.target.closest("input, textarea"))) return;
      if (event.key === "ArrowRight" && !(open?.phase === "lobby" && open.players.length === 0)) void advance();
      else if (event.key === "ArrowLeft" && open?.phase === "live" && open.step > 0) void back();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });

  const style: CSSProperties = open?.slide ? hueOfSlide(open.slide) : GOLD;
  const key = !session ? "none" : session.phase === "live" ? `${session.step}-${session.question?.closed ? "r" : "q"}` : session.phase;

  return (
    <div style={style} className="tournament-reveal fixed inset-0 z-50 flex flex-col overflow-hidden bg-ink">
      <Backdrop key={key} />
      <header className="relative z-10 flex items-center justify-between gap-4 px-4 pt-3 sm:px-6 sm:pt-4">
        <span className="flex items-center gap-2.5 font-heading text-2xl leading-none text-subtle">
          <span className="relative flex size-3">
            <span className="absolute inset-0 animate-ping rounded-full bg-red" />
            <span className="relative size-3 rounded-full bg-red" />
          </span>
          {[t.live, name].filter(Boolean).join(" · ")}
        </span>
        <span className="flex items-center gap-1">
          {session && <span className="hidden font-heading text-xl text-muted-foreground sm:inline">{t.hostedBy(session.hostName)}</span>}
          <SoundToggle />
          <Link to="/series/$number" params={{ number }} aria-label={t.leave} className="grid size-9 place-items-center rounded-md text-subtle hover:bg-face">
            <X className="size-5" />
          </Link>
        </span>
      </header>
      {open?.phase === "live" && (
        <span aria-hidden="true" className="relative z-10 mx-4 mt-2 block h-1.5 overflow-hidden rounded-full bg-face-hi sm:mx-6">
          <span className="block h-full rounded-full bg-white transition-[width] duration-500 ease-out" style={{ width: `${((open.step + 1) / open.steps) * 100}%` }} />
        </span>
      )}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 py-4 sm:px-8">
        {!state && !error && <p className="m-auto font-heading text-2xl text-muted-foreground">{t.loading}</p>}
        {state && !session && <Nothing state={state} busy={busy} onHost={() => void act(() => api(path, quizState, { method: "POST" }))} />}
        {session?.phase === "lobby" && <Lobby key="lobby" session={session} busy={busy} onJoin={() => void act(() => api(`${path}/join`, quizState, { method: "POST" }))} />}
        {session?.phase === "live" && session.question && (
          <Question key={key} session={session} asked={session.question} deadline={deadline.current?.at ?? Date.now()} hosting={session.host} busy={busy} onAnswer={answer} onExpire={hosting ? advance : undefined} />
        )}
        {session?.phase === "live" && session.survey && (
          <Survey key={key} survey={session.survey} deadline={deadline.current?.at ?? Date.now()} onVote={vote} onExpire={hosting ? advance : undefined} everyone={session.players.length} />
        )}
        {session?.phase === "live" && session.bet?.live && (
          <Betting key={key} bet={session.bet} you={session.you} deadline={deadline.current?.at ?? Date.now()} busy={busy} onBet={placeBet} onExpire={hosting ? advance : undefined} everyone={betters(session)} />
        )}
        {session?.phase === "live" && session.slide && <SlideView key={key} slide={session.slide} series={name} standings={session.players} />}
        {session?.phase === "final" && <Final session={session} canHost={state?.canHost ?? false} busy={busy} onHost={() => void act(() => api(path, quizState, { method: "POST" }))} />}
      </main>
      <footer className="relative z-10 flex min-h-16 flex-wrap items-center justify-between gap-3 px-4 pt-2 pb-4 sm:px-6">
        <span role="status" className="font-heading text-xl text-destructive">
          {error}
        </span>
        {hosting && open?.phase === "live" && (
          <span className="font-heading text-xl text-muted-foreground">{t.screens(open.step + 1, open.steps)}</span>
        )}
        {hosting && open && (
          <Button type="button" variant="ghost" disabled={busy} onClick={() => void act(() => api(path, quizState, { method: "DELETE" }))} className="ml-auto text-xl">
            {t.discard}
          </Button>
        )}
        {hosting && open?.phase === "live" && open.step > 0 && (
          <Button type="button" disabled={busy} onClick={() => void back()} className="gap-1.5 text-xl">
            <ChevronLeft />
            {t.back}
          </Button>
        )}
        {hosting && open && (
          <Button type="button" variant="go" disabled={busy || (open.phase === "lobby" && open.players.length === 0)} onClick={() => void advance()} className="gap-1.5 text-xl">
            {open.phase === "lobby" ? t.start : open.question && !open.question.closed ? t.closeNow : (open.bet?.live && !open.bet.closed) || (open.survey && !open.survey.closed) ? t.closeVote : open.step >= open.steps - 1 ? t.finish : t.next}
            <ChevronRight />
          </Button>
        )}
      </footer>
    </div>
  );
}

function Nothing({ state, busy, onHost }: { state: QuizState; busy: boolean; onHost: () => void }) {
  return (
    <div className="m-auto flex flex-col items-center gap-6 text-center">
      <Spinner />
      <p className="m-0 font-heading text-3xl text-subtle">{t.none}</p>
      {state.canHost && (
        <Button type="button" variant="go" disabled={busy} onClick={onHost} className="text-xl">
          {t.host}
        </Button>
      )}
    </div>
  );
}

function Floaters() {
  return (
    <span aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      {Array.from({ length: 14 }, (_, index) => (
        <span
          key={index}
          className="absolute top-0 animate-wrapped-drift opacity-25"
          style={{ left: `${(index * 53) % 94}%`, animationDelay: `${-((index * 1471) % 12000)}ms`, animationDuration: `${11000 + ((index * 733) % 7000)}ms` }}
        >
          <PixelIcon name="ball" className={index % 3 === 0 ? "size-14" : "size-9"} />
        </span>
      ))}
    </span>
  );
}

function Lobby({ session, busy, onJoin }: { session: Session; busy: boolean; onJoin: () => void }) {
  const count = session.players.length;
  const seen = useRef(count);
  useEffect(() => {
    if (count > seen.current) sfx.pop();
    seen.current = count;
  }, [count]);
  const url = `${window.location.host}${window.location.pathname}`;
  return (
    <>
      <Floaters />
      <div className="m-auto flex w-full max-w-5xl flex-col items-center gap-5 py-4 text-center sm:gap-7">
        <span className="flex flex-col font-heading text-[clamp(3.5rem,min(13vw,16vh),9rem)] leading-[0.82]">
          {t.lobbyLines.map((line, index) => (
            <Rise key={line} wait={150 + index * 140}>
              {line}
            </Rise>
          ))}
        </span>
        {session.host && (
          <Rise wait={600} className="max-w-full">
            <span className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-3 rounded-2xl border-3 border-(--hue) bg-card px-5 py-2 font-heading text-2xl shadow-[0_6px_0_var(--drop)] sm:text-4xl">
              <span className="text-muted-foreground">{t.joinAt}</span>
              <span className="break-all text-(--hue)">{url}</span>
            </span>
          </Rise>
        )}
        <ul aria-live="polite" className="m-0 flex min-h-32 list-none flex-wrap items-start justify-center gap-5 p-0">
          {session.players.map((player, index) => (
            <li key={player.id} style={hueOf(player.name)} className="flex animate-reveal-pop flex-col items-center gap-2">
              <span className="animate-wrapped-bob" style={delay(-index * 370)}>
                <PlayerBadge name={player.name} colour={playerColour(player.name)} size="xl" />
              </span>
              <span className="font-heading text-2xl">{player.name}</span>
            </li>
          ))}
        </ul>
        <span className="font-heading text-3xl text-subtle">{count ? t.ready(count) : <span className="animate-wait-blink">{t.waiting}</span>}</span>
        {session.canJoin && !session.host && (
          <Button type="button" variant="go" disabled={busy} onClick={onJoin} className="min-h-14 px-8 text-2xl">
            {t.join}
          </Button>
        )}
        {session.joined && !session.host && <span className="font-heading text-2xl text-(--hue)">{t.joined}</span>}
      </div>
    </>
  );
}

function useRemaining(deadline: number, closed: boolean): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (closed) return;
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, [closed]);
  return Math.max(0, deadline - now);
}

function Question({
  session,
  asked,
  deadline,
  hosting,
  busy,
  onAnswer,
  onExpire,
}: {
  session: Session;
  asked: Asked;
  deadline: number;
  hosting: boolean;
  busy: boolean;
  onAnswer: (choice: number) => void;
  onExpire?: () => void;
}) {
  const remaining = useRemaining(deadline, asked.closed);
  const seconds = Math.ceil(remaining / 1000);
  const fired = useRef(false);
  const everyone = session.players.length > 0 && asked.answered >= session.players.length;

  useEffect(() => {
    if (asked.closed) {
      sfx.drumroll(0, 0.5);
      sfx.chime(0.55);
    } else {
      sfx.whoosh();
      sfx.pop(0.2);
    }
  }, [asked.closed]);
  useEffect(() => {
    if (!asked.closed && seconds > 0 && seconds <= 5) sfx.heartbeat();
  }, [asked.closed, seconds]);
  useEffect(() => {
    if (!onExpire || asked.closed || fired.current || (remaining > 0 && !everyone)) return;
    fired.current = true;
    onExpire();
  }, [onExpire, asked.closed, remaining, everyone]);

  const canAnswer = !hosting && session.joined && !asked.closed && asked.mine === null && remaining > 0;
  const total = Math.max(1, ...(asked.counts ?? [0]));
  return (
    <div className="m-auto flex w-full max-w-6xl flex-col gap-4 py-2 sm:gap-6">
      <div className="flex items-end justify-between gap-4">
        <Rise wait={0} className="font-heading text-2xl tracking-[0.2em] text-(--hue) uppercase sm:text-3xl">
          {t.questionOf(session.asked, session.questions)}
        </Rise>
        {!asked.closed && <Clock remaining={remaining} />}
      </div>
      <h1 className="m-0 animate-reveal-slam font-heading text-[clamp(2.25rem,min(6vw,8vh),4.5rem)] leading-[0.95] font-normal" style={delay(100)}>
        {questionText(asked.question)}
      </h1>
      <ol className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 sm:gap-4">
        {asked.question.options.map((option, index) => {
          const right = asked.answer === index;
          const mine = asked.mine === index;
          return (
            <li key={index} className="flex animate-reveal-pop" style={delay(350 + index * 110)}>
              <button
                type="button"
                disabled={!canAnswer || busy}
                onClick={() => onAnswer(index)}
                className={cn(
                  "relative flex min-h-20 flex-1 items-center gap-4 overflow-hidden rounded-2xl border-4 border-ink px-4 py-3 text-left text-ink shadow-[0_6px_0_var(--drop)] transition sm:min-h-28",
                  TILES[index],
                  canAnswer && "cursor-pointer hover:-translate-y-1 hover:brightness-110",
                  asked.closed && !right && "opacity-35 grayscale",
                  asked.closed && right && "scale-[1.02] ring-6 ring-white",
                  !asked.closed && asked.mine !== null && !mine && "opacity-50",
                  mine && !asked.closed && "ring-6 ring-white",
                )}
              >
                {asked.counts && (
                  <span aria-hidden="true" className="absolute inset-y-0 left-0 origin-left animate-reveal-grow bg-white/30" style={{ width: `${(asked.counts[index]! / total) * 100}%` }} />
                )}
                <span aria-hidden="true" className="relative font-heading text-4xl">
                  {SHAPES[index]}
                </span>
                <OptionBody option={option} />
                {asked.counts && <span className="relative ml-auto font-heading text-4xl tabular-nums">{asked.counts[index]}</span>}
                {asked.closed && right && <Check aria-hidden="true" className="relative size-9 flex-none" strokeWidth={4} />}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-3 font-heading text-2xl">
        <span className="text-muted-foreground">{t.answered(asked.answered, session.players.length)}</span>
        {!asked.closed && asked.mine !== null && <span className="text-(--hue)">{t.locked}</span>}
        {!asked.closed && asked.mine === null && session.joined && remaining === 0 && <span className="text-muted-foreground">{t.late}</span>}
        {asked.closed && asked.gained !== null && (
          <span className={cn("animate-reveal-slam text-4xl", asked.gained > 0 ? "text-green" : "text-destructive")}>
            {asked.gained > 0 ? `${t.right} ${t.gained(asked.gained)}` : t.wrong}
          </span>
        )}
      </div>
    </div>
  );
}

function Clock({ remaining, total = QUESTION_SECONDS }: { remaining: number; total?: number }) {
  const share = remaining / (total * 1000);
  const seconds = Math.ceil(remaining / 1000);
  return (
    <span className="relative grid size-20 flex-none place-items-center sm:size-24">
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
        <circle cx="18" cy="18" r="15.5" className="fill-none stroke-face-hi" strokeWidth="4" />
        <circle
          cx="18"
          cy="18"
          r="15.5"
          className={cn("fill-none transition-[stroke-dashoffset] duration-200 ease-linear", seconds <= 5 ? "stroke-red" : "stroke-(--hue)")}
          strokeWidth="4"
          strokeDasharray="97.4"
          strokeDashoffset={97.4 * (1 - share)}
          strokeLinecap="round"
        />
      </svg>
      <span key={seconds} className={cn("relative font-heading text-4xl tabular-nums sm:text-5xl", seconds <= 5 && "animate-reveal-pop text-red")}>
        {seconds}
      </span>
    </span>
  );
}

function OptionBody({ option }: { option: QuizOption }) {
  switch (option.kind) {
    case "trainer":
      return (
        <span className="relative flex min-w-0 items-center gap-3">
          <PlayerBadge name={option.name} colour={playerColour(option.name)} size="lg" />
          <span className="truncate font-heading text-3xl sm:text-4xl">{option.name}</span>
        </span>
      );
    case "mon":
      return (
        <span className="relative flex min-w-0 items-center gap-3">
          {option.sprite && <img src={option.sprite} alt="" className="size-16 flex-none [image-rendering:pixelated]" />}
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-heading text-3xl leading-none sm:text-4xl">{option.name}</span>
            <span className="truncate font-heading text-xl opacity-75">{option.trainer}</span>
          </span>
        </span>
      );
    case "text":
      return <span className="relative min-w-0 truncate font-heading text-3xl sm:text-4xl">{option.text}</span>;
    case "type":
      return <TypeTag type={option.type} className="relative px-3 text-3xl leading-10 sm:text-4xl sm:leading-12" />;
  }
}

function questionText(question: QuizQuestion): string {
  return t.questions[question.type](question.params);
}

function Standings({ session, limit = 6 }: { session: Session; limit?: number }) {
  return (
    <section aria-label={t.standings} className="flex flex-col gap-2">
      <ol className="m-0 flex list-none flex-wrap gap-2.5 p-0">
        {session.players.slice(0, limit).map((player, index) => (
          <li
            key={player.id}
            style={{ ...hueOf(player.name), ...delay(index * 90) }}
            className="flex animate-reveal-pop items-center gap-2.5 rounded-xl border-3 border-(--hue) bg-card py-1.5 pr-3.5 pl-2 font-heading text-2xl"
          >
            <span className="w-6 text-center text-muted-foreground">{index + 1}</span>
            <PlayerBadge name={player.name} colour={playerColour(player.name)} size="xs" />
            <span>{player.name}</span>
            <span className="tabular-nums text-(--hue)">{player.points}</span>
            {!!player.gained && <span className="text-lg text-green">{t.gained(player.gained)}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}

function betters(session: Session): number {
  const bet = session.bet;
  return bet ? session.players.filter((player) => player.id !== bet.a.id && player.id !== bet.b.id).length : 0;
}

function scoreLine(choice: number) {
  const [a, b] = BET_SCORES[choice]!;
  return `${a}–${b}`;
}

function Betting({ bet, you, deadline, busy, onBet, onExpire, everyone }: { bet: QuizBet; you: string | null; deadline: number; busy: boolean; onBet: (choice: number) => void; onExpire?: () => void; everyone: number }) {
  const remaining = useRemaining(deadline, bet.closed);
  const fired = useRef(false);
  useEffect(() => {
    if (bet.closed) {
      sfx.drumroll(0, 0.5);
      sfx.chime(0.55);
    } else sfx.versus(0.1);
  }, [bet.closed]);
  useEffect(() => {
    if (!onExpire || bet.closed || fired.current || (remaining > 0 && !(everyone > 0 && bet.placed >= everyone))) return;
    fired.current = true;
    onExpire();
  }, [onExpire, bet.closed, remaining, everyone, bet.placed]);
  const counts = bet.counts ?? [];
  const total = counts.reduce((all, n) => all + n, 0);
  const forA = (counts[0] ?? 0) + (counts[1] ?? 0);
  const share = total ? forA / total : 0.5;
  const finalist = you !== null && (you === bet.a.id || you === bet.b.id) && !bet.closed && !bet.canBet && bet.mine === null;
  const watching = you === null && !onExpire && !bet.closed;
  return (
    <div className="m-auto flex w-full max-w-6xl flex-col gap-4 py-2 sm:gap-6">
      <div className="flex items-end justify-between gap-4">
        <Rise wait={0} className="font-heading text-2xl tracking-[0.2em] text-(--hue) uppercase sm:text-3xl">
          {t.betEyebrow}
        </Rise>
        {!bet.closed && <Clock remaining={remaining} total={BET_SECONDS} />}
      </div>
      <h1 className="m-0 animate-reveal-slam font-heading text-[clamp(2.25rem,min(6vw,8vh),4.5rem)] leading-[0.95] font-normal" style={delay(100)}>
        {t.betTitle}
      </h1>
      {bet.closed && bet.voters ? <BetBoard bet={bet} /> : (
      <ol className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 sm:gap-4">
        {BET_SCORES.map(([a, b], index) => {
          const winner = a > b ? bet.a : bet.b;
          const mine = bet.mine === index;
          return (
            <li key={index} style={hueOf(winner.name)} className="flex animate-reveal-pop">
              <button
                type="button"
                disabled={!bet.canBet || busy}
                onClick={() => onBet(index)}
                className={cn(
                  "relative flex min-h-20 flex-1 items-center justify-between gap-3 overflow-hidden rounded-2xl border-4 border-(--hue) bg-card px-4 py-3 shadow-[0_6px_0_var(--drop)] transition sm:min-h-24",
                  bet.canBet && "cursor-pointer hover:-translate-y-1 hover:brightness-110",
                  mine && "ring-6 ring-white",
                  !bet.closed && bet.mine !== null && !mine && "opacity-50",
                )}
              >
                <span className="relative flex items-center gap-2.5">
                  <PlayerBadge name={bet.a.name} colour={playerColour(bet.a.name)} size="lg" />
                  <span className="max-w-[7rem] truncate font-heading text-2xl sm:text-3xl">{bet.a.name}</span>
                </span>
                <span className="relative flex flex-col items-center leading-none">
                  <span className="font-heading text-5xl tabular-nums text-(--hue) [text-shadow:0_4px_0_var(--drop)]">{scoreLine(index)}</span>
                </span>
                <span className="relative flex items-center gap-2.5">
                  <span className="max-w-[7rem] truncate font-heading text-2xl sm:text-3xl">{bet.b.name}</span>
                  <PlayerBadge name={bet.b.name} colour={playerColour(bet.b.name)} size="lg" />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      )}
      {bet.closed && total > 0 && (
        <div className="flex animate-reveal-rise flex-col gap-2">
          <span className="flex h-10 overflow-hidden rounded-full border-3 border-ink shadow-[0_5px_0_var(--drop)]">
            <span style={{ ...hueOf(bet.a.name), width: `${share * 100}%` }} className="block origin-left animate-reveal-grow bg-(--hue)" />
            <span style={hueOf(bet.b.name)} className="block flex-1 origin-right animate-reveal-grow bg-(--hue)" />
          </span>
          <span className="font-heading text-2xl text-subtle">{t.backing(bet.a.name, Math.round(share * 100), bet.b.name, 100 - Math.round(share * 100))}</span>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 font-heading text-2xl">
        <span className="text-muted-foreground">{t.betsIn(bet.placed, everyone)}</span>
        {finalist && <span className="text-(--hue)">{t.noSelfBet}</span>}
        {watching && <span className="text-muted-foreground">{t.watchingBets}</span>}
        {!bet.closed && bet.mine !== null && <span className="text-(--hue)">{t.locked}</span>}
      </div>
    </div>
  );
}

function BetBoard({ bet }: { bet: QuizBet }) {
  const voters = bet.voters ?? [];
  const most = Math.max(1, ...voters.map((names) => names.length));
  return (
    <ol className="m-0 grid min-h-64 list-none grid-cols-4 items-end gap-3 p-0 sm:gap-5">
      {BET_SCORES.map(([a, b], index) => {
        const favoured = a > b ? bet.a : bet.b;
        const names = voters[index] ?? [];
        return (
          <li key={index} style={hueOf(favoured.name)} className="flex h-full flex-col items-center justify-end gap-2">
            <span className="flex flex-wrap-reverse justify-center gap-1">
              {names.map((name, at) => (
                <span key={name} className="animate-reveal-pop" style={delay(700 + index * 150 + at * 120)}>
                  <PlayerBadge name={name} colour={playerColour(name)} size="sm" />
                </span>
              ))}
            </span>
            <span
              className="flex w-full origin-bottom animate-wrapped-lift items-start justify-center rounded-t-xl border-3 border-b-0 border-ink bg-(--hue) pt-1.5 font-heading text-3xl text-ink shadow-[0_6px_0_var(--drop)]"
              style={{ height: `${Math.max(2.75, (names.length / most) * 9)}rem`, ...delay(200 + index * 150) }}
            >
              {names.length}
            </span>
            <span className="flex items-center gap-1.5">
              <PlayerBadge name={favoured.name} colour={playerColour(favoured.name)} size="xs" />
              <span className="font-heading text-3xl tabular-nums text-(--hue) sm:text-4xl">{`${Math.max(a, b)}–${Math.min(a, b)}`}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Survey({ survey, deadline, onVote, onExpire, everyone }: { survey: QuizSurvey; deadline: number; onVote: (poll: PollKey, choice: number) => void; onExpire?: () => void; everyone: number }) {
  const remaining = useRemaining(deadline, survey.closed);
  const fired = useRef(false);
  const [picked, setPicked] = useState<Record<string, number>>(survey.mine);
  useEffect(() => {
    if (survey.closed) sfx.chime();
    else sfx.pop();
  }, [survey.closed]);
  useEffect(() => {
    if (!onExpire || survey.closed || fired.current || (remaining > 0 && !(everyone > 0 && survey.done >= everyone))) return;
    fired.current = true;
    onExpire();
  }, [onExpire, survey.closed, remaining, everyone, survey.done]);
  const answered = POLL_KEYS.filter((key) => picked[key] !== undefined).length;
  return (
    <div className="m-auto flex w-full max-w-6xl flex-col gap-3 py-1 sm:gap-4">
      <div className="flex items-end justify-between gap-4">
        <span className="flex flex-col gap-1">
          <Rise wait={0} className="font-heading text-2xl tracking-[0.2em] text-(--hue) uppercase sm:text-3xl">
            {t.surveyEyebrow}
          </Rise>
          <span className="font-heading text-xl text-subtle">{survey.closed ? t.surveyClosed : survey.canVote ? t.surveyMine(answered, POLL_KEYS.length) : t.surveyWatch}</span>
        </span>
        <span className="flex items-center gap-4">
          <span className="font-heading text-2xl text-muted-foreground">{t.surveyDone(survey.done, everyone)}</span>
          {!survey.closed && <Clock remaining={remaining} total={SURVEY_SECONDS} />}
        </span>
      </div>
      <ol className="m-0 grid list-none gap-x-8 gap-y-2 p-0 lg:grid-cols-2">
        {POLL_KEYS.map((key, row) => {
          const words = t.polls[key];
          return (
            <li key={key} title={words.question} className="flex animate-reveal-rise items-center justify-between gap-3 border-b-2 border-face-hi pb-2" style={delay(row * 35)}>
              <span className="min-w-0 truncate font-heading text-xl sm:text-2xl">{words.short}</span>
              <span className="flex flex-none gap-1.5">
                {words.chips.map((chip, index) => {
                  const on = picked[key] === index;
                  return (
                    <button
                      key={chip}
                      type="button"
                      aria-pressed={on}
                      disabled={!survey.canVote}
                      onClick={() => {
                        setPicked((now) => ({ ...now, [key]: index }));
                        onVote(key, index);
                      }}
                      className={cn(
                        "min-h-9 rounded-lg border-3 px-2.5 font-heading text-lg leading-none transition sm:text-xl",
                        on ? "border-ink bg-(--hue) text-ink shadow-[0_3px_0_var(--drop)]" : "border-face-hi bg-card text-subtle",
                        survey.canVote && !on && "cursor-pointer hover:border-(--hue) hover:text-white",
                      )}
                    >
                      {chip}
                    </button>
                  );
                })}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function PollResults({ polls }: { polls: { poll: PollKey; counts: number[] }[] }) {
  return (
    <section aria-label={t.pollsTitle} className="flex w-full flex-col gap-2 rounded-2xl border-3 border-face-hi bg-card p-4">
      <h2 className="m-0 font-heading text-2xl font-normal text-(--hue)">{t.pollsTitle}</h2>
      <ol className="m-0 grid list-none gap-x-6 gap-y-1.5 p-0 sm:grid-cols-2">
        {polls.map(({ poll, counts }) => {
          const words = t.polls[poll];
          const top = counts.indexOf(Math.max(...counts));
          const total = counts.reduce((all, n) => all + n, 0);
          return (
            <li key={poll} className="flex items-baseline justify-between gap-3 font-heading text-lg">
              <span className="truncate text-subtle">{words.short}</span>
              <span className="flex-none text-white">{`${words.options[top]} · ${total ? Math.round((counts[top]! / total) * 100) : 0}%`}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function BetOutcome({ bet }: { bet: QuizBet }) {
  return (
    <p className="m-0 rounded-xl border-3 border-face-hi bg-card px-4 py-2 text-center font-heading text-2xl">
      {bet.result
        ? bet.called && bet.called.length
          ? t.called(bet.a.name, bet.result.a, bet.result.b, bet.b.name, bet.called.join(", "))
          : t.nobody(bet.a.name, bet.result.a, bet.result.b, bet.b.name)
        : t.betsWait(bet.placed)}
    </p>
  );
}

function Final({ session, canHost, busy, onHost }: { session: Session; canHost: boolean; busy: boolean; onHost: () => void }) {
  useEffect(() => {
    sfx.drumroll(0.1, 1.2);
    sfx.fanfare(1.5);
  }, []);
  return (
    <>
      <Confetti />
      <div className="m-auto flex w-full max-w-4xl flex-col items-center gap-5 py-2">
        <Rise wait={0} className="font-heading text-2xl tracking-[0.2em] text-(--hue) uppercase sm:text-3xl">
          {t.winners}
        </Rise>
        <Podium rows={session.players.map((player) => ({ name: player.name, line: t.points(player.points) }))} />
        <Standings session={session} limit={20} />
        {session.bet && <BetOutcome bet={session.bet} />}
        {session.polls && session.polls.length > 0 && <PollResults polls={session.polls} />}
        {canHost && (
          <Button type="button" disabled={busy} onClick={onHost} className="text-xl">
            {t.host}
          </Button>
        )}
      </div>
    </>
  );
}
