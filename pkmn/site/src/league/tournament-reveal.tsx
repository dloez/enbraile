import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import { buildTeam } from "@/analysis/member";
import { parsePaste } from "@/analysis/paste";
import { buildPool } from "@/analysis/pool";
import { ARCHETYPES, type Analysis, analyze } from "@/analysis/team";
import { Radar } from "@/components/analysis/archetype";
import { ChevronLeft, ChevronRight, Info, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { PixelIcon } from "@/components/pixel-icon";
import { PLAYER_FILL, PlayerBadge, playerColour } from "@/components/player-badge";
import { CategoryTag, TypeTag, typeStyle } from "@/components/pc/summary";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { countWord } from "@/lib/records";
import { liveSlots } from "@/teams/dex";
import { showdownTeam } from "@/teams/showdown";
import { holding } from "@/teams/summary";
import { MAX_TEAM_SIZE } from "@/teams/team";
import { cn } from "@/lib/utils";
import { dexDesc, dexName } from "../../shared/dex-text";
import { messages } from "../../shared/i18n";
import { type TeamPage, teamPage } from "../../shared/team";
import { type TournamentMember, type TournamentTeam, type TournamentTeams, tournamentTeams, type LeagueTournament } from "../../shared/league";

const t = messages({
  en: {
    present: "Present the teams",
    title: "The tournament's teams",
    loading: "Loading the teams…",
    failed: "Something went wrong",
    seed: (n: number) => `Seed ${n}`,
    introLines: ["Meet", "the", "contenders"],
    introNote: (n: number, of: number) => `${n} trainers · ${countWord(of, "en")} Pokémon each`,
    introHint: "Click the right side or press → to begin",
    outroLines: ["Let", "the tournament", "begin"],
    outroNote: (n: number) => `${n} teams, one champion`,
    count: (n: number) => `${n} Pokémon`,
    revealed: (n: number, of: number) => `${n} of ${of} revealed`,
    start: "Start",
    next: "Reveal next",
    nextTrainer: "Next trainer",
    finish: "Finish",
    back: "Back",
    whole: "Show the whole team",
    done: "Done",
    close: "Close",
    hidden: (name: string) => `${name}'s team is hidden from you for now`,
    noTeam: (name: string) => `${name} has no team`,
    empty: "No members",
    plays: "This team plays",
    closest: "closest archetype",
    fingerprint: (name: string) => `The team against the ${name} prototype`,
    team: "Team",
    prototype: "Prototype",
    ability: "Ability",
    moves: "Moves",
    noMoves: "No moves",
    readHint: "Click the ability or a move to read it",
    power: "Power",
    accuracy: "Accuracy",
    pp: "PP",
    priority: "Priority",
    noDesc: "No description",
    carryOn: "Continue",
    member: (n: number, of: number) => `${n} / ${of}`,
  },
  es: {
    present: "Presentar los equipos",
    title: "Los equipos del torneo",
    loading: "Cargando los equipos…",
    failed: "Algo ha fallado",
    seed: (n: number) => `Cabeza de serie ${n}`,
    introLines: ["Conoce", "a los", "aspirantes"],
    introNote: (n: number, of: number) => `${n} entrenadores · ${countWord(of, "es")} Pokémon cada uno`,
    introHint: "Haz clic a la derecha o pulsa → para empezar",
    outroLines: ["Que", "empiece", "el torneo"],
    outroNote: (n: number) => `${n} equipos, un campeón`,
    count: (n: number) => `${n} Pokémon`,
    revealed: (n: number, of: number) => `${n} de ${of} revelados`,
    start: "Empezar",
    next: "Revelar el siguiente",
    nextTrainer: "Siguiente entrenador",
    finish: "Terminar",
    back: "Atrás",
    whole: "Ver el equipo entero",
    done: "Terminar",
    close: "Cerrar",
    hidden: (name: string) => `El equipo de ${name} aún está oculto para ti`,
    noTeam: (name: string) => `${name} no tiene equipo`,
    empty: "Sin miembros",
    plays: "Este equipo juega",
    closest: "arquetipo más cercano",
    fingerprint: (name: string) => `El equipo frente al prototipo ${name}`,
    team: "Equipo",
    prototype: "Prototipo",
    ability: "Habilidad",
    moves: "Movimientos",
    noMoves: "Sin movimientos",
    readHint: "Haz clic en la habilidad o en un movimiento para leerlo",
    power: "Potencia",
    accuracy: "Precisión",
    pp: "PP",
    priority: "Prioridad",
    noDesc: "Sin descripción",
    carryOn: "Continuar",
    member: (n: number, of: number) => `${n} / ${of}`,
  },
});

type Entry = TournamentTeams["teams"][number];

function membersOf(team: TournamentTeam): TournamentMember[] {
  return team.state === "shown" ? team.members.filter((member): member is TournamentMember => member !== null) : [];
}

function hueOf(name: string): CSSProperties {
  return { "--hue": `var(--player-${playerColour(name) + 1})` } as CSSProperties;
}

function analysisOf(page: TeamPage): Analysis | null {
  const stocks = new Map(holding(page.sources).map((held) => [held.id, held]));
  const slots = liveSlots(page.slots, stocks);
  const team = buildTeam(page.pool.gen, parsePaste(showdownTeam(slots, stocks), MAX_TEAM_SIZE)).team;
  return team.length ? analyze(team, buildPool(page.pool)) : null;
}

const TOURNAMENT_HUE = { "--hue": "var(--yellow)" } as CSSProperties;

export const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

export function TournamentReveal({ number, name, tournament, nameOf }: { number: number; name: string; tournament: LeagueTournament; nameOf: (id: string) => string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="go" onClick={() => setOpen(true)} className="min-h-12 gap-2.5 px-5 text-[1.375rem]">
        <PixelIcon name="ball" />
        {t.present}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          aria-describedby={undefined}
          className="tournament-reveal top-0 left-0 flex h-svh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none bg-ink p-0 ring-0 duration-300 sm:max-w-none data-open:zoom-in-100 data-closed:zoom-out-100"
        >
          {open && <Stage number={number} series={name} tournament={tournament} nameOf={nameOf} onClose={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Stage({ number, series, tournament, nameOf, onClose }: { number: number; series: string; tournament: LeagueTournament; nameOf: (id: string) => string; onClose: () => void }) {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [at, setAt] = useState(-1);
  const [shown, setShown] = useState(0);
  const [wave, setWave] = useState(0);
  const [spot, setSpot] = useState<number | null>(null);
  const [graph, setGraph] = useState(false);
  const [analyses, setAnalyses] = useState<ReadonlyMap<string, Analysis | null>>(new Map());

  useEffect(() => {
    let live = true;
    api(`/series/${number}/league/tournament/teams`, tournamentTeams)
      .then((got) => {
        if (!live) return;
        setEntries(got.teams);
        for (const one of got.teams) {
          if (one.team.state !== "shown") continue;
          const id = one.team.id;
          api(`/teams/${encodeURIComponent(id)}`, teamPage)
            .then((page) => live && setAnalyses((now) => new Map(now).set(one.player, analysisOf(page))))
            .catch(() => live && setAnalyses((now) => new Map(now).set(one.player, null)));
        }
      })
      .catch((caught: unknown) => live && setError(caught instanceof Error ? caught.message : t.failed));
    return () => {
      live = false;
    };
  }, [number]);

  const count = entries?.length ?? 0;
  const entry = entries?.[at];
  const members = entry ? membersOf(entry.team) : [];
  const whole = shown >= members.length;
  const analysis = entry ? (analyses.get(entry.player) ?? null) : null;
  const intro = at < 0;
  const outro = entries !== null && at >= count;

  const show = (next: number) => {
    setWave(Math.min(shown, next));
    setShown(next);
    setSpot(null);
  };

  const go = (to: number, revealed: number) => {
    setSpot(null);
    setGraph(false);
    setAt(to);
    setWave(revealed);
    setShown(revealed);
  };

  const forward = () => {
    if (!entries) return;
    if (outro) onClose();
    else if (intro) go(0, 0);
    else if (shown === 0 && !graph && analysis && members.length) setGraph(true);
    else if (!whole) {
      setGraph(false);
      show(shown + 1);
      setSpot(shown);
    } else if (spot !== null) setSpot(null);
    else go(at + 1, 0);
  };

  const backward = () => {
    if (!entries || intro) return;
    if (outro) go(count - 1, membersOf(entries[count - 1]!.team).length);
    else if (graph) setGraph(false);
    else if (spot !== null && spot < shown - 1) setSpot(null);
    else if (shown > 0) {
      show(shown - 1);
      if (spot !== null && shown >= 2) setSpot(shown - 2);
      if (shown === 1 && analysis) setGraph(true);
    }
    else if (at > 0) go(at - 1, membersOf(entries[at - 1]!.team).length);
    else go(-1, 0);
  };

  const tap = (event: React.MouseEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (event.clientX < box.left + box.width / 2) backward();
    else forward();
  };

  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      const onButton = event.target instanceof HTMLElement && event.target.closest("button") !== null;
      if (event.key === "ArrowRight" || (!onButton && (event.key === " " || event.key === "Enter"))) {
        event.preventDefault();
        forward();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        backward();
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || spot === null) return;
      event.preventDefault();
      event.stopPropagation();
      setSpot(null);
    };
    window.addEventListener("keydown", keys);
    window.addEventListener("keydown", escape, { capture: true });
    return () => {
      window.removeEventListener("keydown", keys);
      window.removeEventListener("keydown", escape, { capture: true });
    };
  });

  const name = entry ? nameOf(entry.player) : "";
  const seed = entry ? tournament.seeds.indexOf(entry.player) + 1 : 0;
  const hue = entry ? hueOf(name) : TOURNAMENT_HUE;
  const slide = intro ? "intro" : outro ? "outro" : `${at}-${shown === 0 ? "card" : "grid"}`;

  return (
    <div style={hue} className="relative flex min-h-0 flex-1 flex-col">
      <Backdrop key={intro ? "intro" : outro ? "outro" : at} />
      <header className="relative z-10 flex flex-col gap-3 px-4 pt-3 sm:px-6 sm:pt-4">
        {entries && (
          <ol aria-label={t.title} className="m-0 flex list-none gap-1.5 p-0">
            {entries.map((one, index) => {
              const all = membersOf(one.team).length;
              const fill = index < at || outro ? 1 : index === at ? (all ? Math.min(shown, all) / all : 1) : 0;
              return (
                <li key={one.player} className="flex-1">
                  <button
                    type="button"
                    aria-label={nameOf(one.player)}
                    aria-current={index === at ? "step" : undefined}
                    onClick={() => go(index, 0)}
                    className="block w-full py-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span className="block h-1.5 overflow-hidden rounded-full bg-face-hi">
                      <span className="block h-full rounded-full bg-white transition-[width] duration-500 ease-out" style={{ width: `${fill * 100}%` }} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
        <div className="flex items-center justify-between gap-4">
          <DialogTitle className="m-0 flex items-center gap-2.5 font-heading text-2xl leading-none font-normal text-subtle">
            <PixelIcon name="trophy" className="size-5 text-yellow" />
            {t.title}
          </DialogTitle>
          <DialogPrimitive.Close asChild>
            <Button type="button" variant="ghost" size="icon" aria-label={t.close}>
              <X />
            </Button>
          </DialogPrimitive.Close>
        </div>
      </header>
      <div
        role="presentation"
        onClick={tap}
        className="relative z-10 flex min-h-0 flex-1 cursor-pointer flex-col items-center overflow-y-auto px-4 py-4 select-none sm:px-8 sm:py-6"
      >
        {error && (
          <p role="alert" className="m-auto text-center font-heading text-2xl text-destructive">
            {error}
          </p>
        )}
        {!error && !entries && <p className="m-auto font-heading text-2xl text-muted-foreground">{t.loading}</p>}
        {entries && intro && (
          <Headline key={slide} eyebrow={series} lines={t.introLines} note={t.introNote(count, tournament.team)} hint={t.introHint} icon={<PixelIcon name="trophy" className="size-20 text-yellow sm:size-28" />} />
        )}
        {outro && <Outro key={slide} count={count} />}
        {entry && shown === 0 && graph && analysis && <TeamShape key={`${at}-graph`} name={name} analysis={analysis} />}
        {entry && shown === 0 && !graph && <TrainerCard key={slide} name={name} seed={seed} entry={entry} members={members.length} />}
        {entry && shown > 0 && (
          <div key={`${at}-grid`} className="flex w-full max-w-6xl flex-col items-center gap-4 sm:gap-6">
            <div className="flex animate-reveal-rise items-center gap-3 sm:gap-4">
              <PlayerBadge name={name} colour={playerColour(name)} size="lg" />
              <span className="flex flex-col leading-none">
                <span className="font-heading text-[2.5rem] leading-[0.9] sm:text-6xl">{name}</span>
                <span className="font-heading text-lg text-muted-foreground sm:text-xl">
                  {[seed > 0 ? t.seed(seed) : null, entry.team.state === "shown" ? entry.team.name : null].filter(Boolean).join(" · ")}
                </span>
              </span>
            </div>
            <ol aria-live="polite" className={cn("m-0 grid w-full list-none grid-cols-2 gap-3 p-0 sm:gap-4", tournament.team > 6 ? "sm:grid-cols-4" : "sm:grid-cols-3")}>
              {members.map((member, index) => (
                <li key={`${entry.player}-${index}`} className="flex min-w-0">
                  {index < shown ? (
                    <Revealed
                      member={member}
                      wait={index >= wave && spot !== index ? (index - wave) * 110 : null}
                      onLook={() => setSpot(index)}
                    />
                  ) : (
                    <Covered index={index} />
                  )}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
      {entry && spot !== null && members[spot] && (
        <Spotlight key={`${at}-${spot}`} member={members[spot]} place={t.member(spot + 1, members.length)} trainer={name} onClick={tap} />
      )}
      {entries && (
        <footer className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 pt-2 pb-4 sm:px-6">
          <Button type="button" disabled={intro} onClick={backward} className="gap-1.5 text-xl">
            <ChevronLeft />
            {t.back}
          </Button>
          <span className="order-first w-full text-center font-heading text-xl text-muted-foreground sm:order-none sm:w-auto">
            {entry && members.length > 0 ? t.revealed(Math.min(shown, members.length), members.length) : ""}
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            {entry && !whole && (
              <Button
                type="button"
                onClick={() => {
                  setGraph(false);
                  show(members.length);
                }}
                className="text-xl"
              >
                {t.whole}
              </Button>
            )}
            <Button type="button" variant="go" autoFocus onClick={forward} className="gap-1.5 text-xl">
              {intro ? t.start : outro ? t.done : !whole ? t.next : spot !== null ? t.carryOn : at === count - 1 ? t.finish : t.nextTrainer}
              <ChevronRight />
            </Button>
          </div>
        </footer>
      )}
    </div>
  );
}

export function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className="absolute -top-1/4 -left-1/5 size-[70vmax] animate-reveal-drift rounded-full bg-(--hue) opacity-25 blur-[120px]" />
      <span className="absolute -right-1/4 -bottom-1/3 size-[60vmax] animate-reveal-drift rounded-full bg-red opacity-20 blur-[120px] [animation-direction:alternate-reverse]" style={delay(-5000)} />
      <span className="absolute top-1/3 left-1/2 size-[40vmax] animate-reveal-drift rounded-full bg-cyan opacity-10 blur-[100px]" style={delay(-9000)} />
      <span className="absolute inset-0 animate-in bg-(--hue) opacity-0 duration-700 fade-in-30" />
    </div>
  );
}

export function Rise({ children, wait, className }: { children: ReactNode; wait: number; className?: string }) {
  return (
    <span className={cn("block overflow-hidden pb-[0.08em]", className)}>
      <span className="block animate-reveal-rise" style={delay(wait)}>
        {children}
      </span>
    </span>
  );
}

export function Headline({ eyebrow, lines, note, hint, icon }: { eyebrow: string; lines: readonly string[]; note: string; hint?: string; icon: ReactNode }) {
  return (
    <div className="m-auto flex flex-col items-center gap-5 py-6 text-center sm:gap-7">
      <span className="animate-reveal-pop" style={delay(0)}>
        {icon}
      </span>
      <Rise wait={120} className="font-heading text-2xl tracking-[0.2em] text-(--hue) uppercase sm:text-3xl">
        {eyebrow}
      </Rise>
      <span className="flex flex-col font-heading text-[clamp(3rem,min(14vw,15vh),10rem)] leading-[0.82]">
        {lines.map((line, index) => (
          <Rise key={line} wait={260 + index * 140}>
            {line}
          </Rise>
        ))}
      </span>
      <Rise wait={260 + lines.length * 140 + 120} className="font-heading text-2xl text-subtle sm:text-3xl">
        {note}
      </Rise>
      {hint && (
        <Rise wait={1200} className="font-heading text-xl text-muted-foreground">
          <span className="block animate-wait-blink">{hint}</span>
        </Rise>
      )}
    </div>
  );
}

function Tape({ text }: { text: string }) {
  const run = Array.from({ length: 12 }, () => text).join("  ✦  ");
  return (
    <span aria-hidden="true" className="relative -mx-8 block w-[calc(100%+4rem)] -rotate-3 animate-reveal-slam overflow-hidden bg-(--hue) py-1.5 text-ink shadow-[0_6px_0_var(--drop)]" style={delay(350)}>
      <span className="flex w-max animate-reveal-tape font-heading text-2xl whitespace-nowrap sm:text-3xl">
        <span className="pr-8">{run}</span>
        <span className="pr-8">{run}</span>
      </span>
    </span>
  );
}

function TrainerCard({ name, seed, entry, members }: { name: string; seed: number; entry: Entry; members: number }) {
  const tape = [seed > 0 ? t.seed(seed) : null, name].filter(Boolean).join("  ·  ");
  return (
    <div className="m-auto flex w-full flex-col items-center gap-6 py-6 text-center sm:gap-8">
      <span className="animate-reveal-pop">
        <PlayerBadge name={name} colour={playerColour(name)} size="xl" className="scale-125 sm:scale-150" />
      </span>
      <span className="animate-reveal-slam font-heading text-[clamp(4.5rem,16vw,12rem)] leading-[0.8] text-(--hue) [text-shadow:0_8px_0_var(--drop)]" style={delay(120)}>
        {name}
      </span>
      <Tape text={tape.toUpperCase()} />
      {entry.team.state === "shown" ? (
        <Rise wait={650} className="font-heading text-3xl text-subtle sm:text-4xl">
          {members ? `${entry.team.name} · ${t.count(members)}` : t.empty}
        </Rise>
      ) : (
        <Rise wait={650} className="max-w-lg font-heading text-2xl text-subtle sm:text-3xl">
          {entry.team.state === "hidden" ? t.hidden(name) : t.noTeam(name)}
        </Rise>
      )}
    </div>
  );
}

function Outro({ count }: { count: number }) {
  return (
    <>
      <Confetti />
      <Headline eyebrow={t.title} lines={t.outroLines} note={t.outroNote(count)} icon={<PixelIcon name="trophy" className="size-24 text-yellow drop-shadow-[0_6px_0_var(--drop)] sm:size-32" />} />
    </>
  );
}

export function Confetti() {
  return (
    <span aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      {Array.from({ length: 56 }, (_, index) => (
        <span
          key={index}
          className={cn("absolute top-0 block animate-reveal-fall rounded-[3px]", PLAYER_FILL[(index * 5) % PLAYER_FILL.length], index % 3 === 0 ? "size-4" : "h-5 w-2.5")}
          style={{ left: `${(index * 61) % 100}%`, animationDelay: `${-((index * 7919) % 4000)}ms`, animationDuration: `${2800 + ((index * 389) % 2200)}ms` }}
        />
      ))}
    </span>
  );
}

function Covered({ index }: { index: number }) {
  return (
    <span className="grid min-h-40 flex-1 animate-reveal-rise place-items-center rounded-[18px] border-3 border-dashed border-face-hi bg-face sm:min-h-52" style={delay(index * 40)}>
      <span className="animate-reveal-breathe" style={delay(index * 200)}>
        <PixelIcon name="ball" className="size-12 grayscale sm:size-16" />
      </span>
    </span>
  );
}

function Revealed({ member, wait, onLook }: { member: TournamentMember; wait: number | null; onLook: () => void }) {
  const item = member.item ? dexName("items", member.item.id, member.item.name) : null;
  const name = member.nickname ?? member.species;
  const moving = wait !== null;
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onLook();
      }}
      className={cn(
        "relative flex min-h-40 cursor-zoom-in outline-none hover:-translate-y-1 focus-visible:ring-3 focus-visible:ring-ring/50 min-w-0 flex-1 flex-col items-center justify-center gap-2 overflow-hidden rounded-[18px] border-3 border-(--hue) bg-card px-3 py-3 text-center shadow-[0_6px_0_var(--drop)] sm:min-h-52",
        moving && "animate-reveal-flip",
      )}
      style={moving ? delay(wait) : undefined}
    >
      {moving && <span aria-hidden="true" className="absolute top-1/3 left-1/2 -mt-16 -ml-16 size-32 animate-reveal-burst rounded-full border-8 border-(--hue)" style={delay(wait + 120)} />}
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1/2 bg-(--hue) opacity-15" />
      {member.sprite ? (
        <img src={member.sprite} alt="" className={cn("relative size-24 flex-none [image-rendering:pixelated] sm:size-28", moving && "animate-reveal-pop")} style={moving ? delay(wait + 160) : undefined} />
      ) : (
        <span aria-hidden="true" className="size-24 flex-none sm:size-28" />
      )}
      <span className="relative max-w-full truncate font-heading text-[1.75rem] leading-none sm:text-[2rem]">{name}</span>
      {(member.nickname || item) && (
        <span className="relative max-w-full truncate text-sm font-bold text-muted-foreground">{[member.nickname ? member.species : null, item].filter(Boolean).join(" · ")}</span>
      )}
      <span className="relative flex flex-wrap justify-center gap-1">
        {member.types.map((type) => (
          <TypeTag key={type} type={type} className="px-2 text-lg leading-6" />
        ))}
      </span>
    </button>
  );
}

function Spotlight({ member, place, trainer, onClick }: { member: TournamentMember; place: string; trainer: string; onClick: (event: React.MouseEvent) => void }) {
  const item = member.item ? dexName("items", member.item.id, member.item.name) : null;
  const name = member.nickname ?? member.species;
  const [info, setInfo] = useState<"ability" | number | null>(null);
  const pick = (next: "ability" | number) => (event: React.MouseEvent) => {
    event.stopPropagation();
    setInfo(info === next ? null : next);
  };
  const move = typeof info === "number" ? member.moves[info] : undefined;
  return (
    <div role="presentation" onClick={onClick} className="absolute inset-0 z-20 grid cursor-pointer place-items-center overflow-y-auto bg-ink/75 p-4 backdrop-blur-sm animate-in duration-200 fade-in-0">
      <section
        aria-label={name}
        aria-live="polite"
        className="relative grid w-full max-w-4xl animate-reveal-flip overflow-hidden rounded-[28px] border-4 border-(--hue) bg-card shadow-[0_10px_0_var(--drop)] sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <div className="relative grid place-items-center overflow-hidden px-6 pt-8 pb-4 sm:py-10">
          <span aria-hidden="true" className="absolute inset-0 bg-(--hue) opacity-20" />
          <span aria-hidden="true" className="absolute top-1/2 left-1/2 -mt-28 -ml-28 size-56 animate-reveal-burst rounded-full border-[10px] border-(--hue)" style={delay(150)} />
          <span aria-hidden="true" className="absolute top-1/2 left-1/2 -mt-28 -ml-28 size-56 animate-reveal-burst rounded-full border-[6px] border-white" style={delay(380)} />
          <span className="absolute top-3 left-4 font-heading text-xl text-subtle">{place}</span>
          {member.sprite ? (
            <img src={member.sprite} alt="" className="relative size-40 animate-reveal-pop [image-rendering:pixelated] sm:size-56" style={delay(200)} />
          ) : (
            <span aria-hidden="true" className="size-40 sm:size-56" />
          )}
        </div>
        <div className="relative flex min-w-0 flex-col gap-4 px-5 pt-2 pb-6 sm:px-7 sm:py-7">
          <div className="flex flex-col gap-1.5">
            <span className="truncate font-heading text-lg text-(--hue)">{trainer}</span>
            <span className="animate-reveal-slam truncate font-heading text-[clamp(3rem,7vw,4.5rem)] leading-[0.85]" style={delay(120)}>
              {name}
            </span>
            <span className="flex flex-wrap items-center gap-2">
              {member.types.map((type) => (
                <TypeTag key={type} type={type} className="px-2.5 text-xl leading-7" />
              ))}
              <span className="truncate text-sm font-bold text-muted-foreground">{[member.nickname ? member.species : null, item].filter(Boolean).join(" · ")}</span>
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-heading text-lg text-muted-foreground">{t.ability}</span>
            <Rise wait={320} className="-mx-2">
              {member.ability ? (
                <button
                  type="button"
                  aria-pressed={info === "ability"}
                  onClick={pick("ability")}
                  className={cn(
                    "flex max-w-full cursor-help items-center gap-2 rounded-xl px-2 py-1 font-heading text-[2rem] leading-none outline-none hover:bg-face focus-visible:ring-3 focus-visible:ring-ring/50",
                    info === "ability" && "bg-face ring-3 ring-(--hue)",
                  )}
                >
                  <span className="truncate">{dexName("abilities", member.ability.id, member.ability.name)}</span>
                  <Info aria-hidden="true" className="size-5 flex-none text-muted-foreground" />
                </button>
              ) : (
                <span className="px-2 font-heading text-[2rem] leading-none">—</span>
              )}
            </Rise>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="font-heading text-lg text-muted-foreground">{t.moves}</span>
            {member.moves.length ? (
              <ol className="m-0 grid list-none grid-cols-2 gap-2 p-0">
                {member.moves.map((one, index) => (
                  <li key={one.id} className="flex min-w-0 animate-reveal-pop" style={delay(420 + index * 90)}>
                    <button
                      type="button"
                      aria-pressed={info === index}
                      onClick={pick(index)}
                      className={cn(
                        "flex min-h-12 min-w-0 flex-1 cursor-help items-center rounded-xl px-3 text-left font-heading text-[1.375rem] leading-none text-white shadow-[inset_0_-4px_0_0_var(--edge)] outline-none [text-shadow:0_1px_0_rgb(0_0_0/0.45)] hover:brightness-110 focus-visible:ring-3 focus-visible:ring-ring/50",
                        info === index && "ring-3 ring-white",
                      )}
                      style={typeStyle(one.type)}
                    >
                      <span className="truncate">{dexName("moves", one.id, one.name)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <span className="font-heading text-xl text-faint">{t.noMoves}</span>
            )}
          </div>
          {info === "ability" && member.ability && (
            <Detail key="ability">
              <span className="font-heading text-[1.625rem] leading-none">{dexName("abilities", member.ability.id, member.ability.name)}</span>
              <p className="m-0 text-sm leading-[1.45] text-prose">{dexDesc("abilities", member.ability.id, member.ability.desc) || t.noDesc}</p>
            </Detail>
          )}
          {move && (
            <Detail key={move.id}>
              <span className="flex min-w-0 items-center gap-2">
                <TypeTag type={move.type} className="flex-none px-2 text-lg leading-5.5" />
                <span className="min-w-0 flex-1 truncate font-heading text-[1.625rem] leading-none">{dexName("moves", move.id, move.name)}</span>
                <CategoryTag category={move.category} className="flex-none text-lg" />
              </span>
              <span className="flex flex-wrap gap-x-4 font-heading text-[1.1875rem] leading-[1.1] text-muted-foreground">
                <span>
                  {t.power} <span className="text-foreground">{move.power ?? "—"}</span>
                </span>
                <span>
                  {t.accuracy} <span className="text-foreground">{move.accuracy === null ? "—" : `${move.accuracy}%`}</span>
                </span>
                <span>
                  {t.pp} <span className="text-foreground">{move.pp ?? "—"}</span>
                </span>
                {move.priority !== 0 && (
                  <span>
                    {t.priority} <span className="text-foreground">{move.priority > 0 ? `+${move.priority}` : move.priority}</span>
                  </span>
                )}
              </span>
              <p className="m-0 text-sm leading-[1.45] text-prose">{dexDesc("moves", move.id, move.desc) || t.noDesc}</p>
            </Detail>
          )}
          {info === null && (member.ability || member.moves.length > 0) && (
            <span className="flex animate-in items-center gap-1.5 text-sm text-muted-foreground delay-700 duration-500 fade-in-0 fill-mode-both">
              <Info aria-hidden="true" className="size-4" />
              {t.readHint}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}

function TeamShape({ name, analysis }: { name: string; analysis: Analysis }) {
  const [top] = analysis.archetype;
  const proto = ARCHETYPES[top!.name];
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  return (
    <div className="m-auto grid w-full max-w-6xl items-center gap-6 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-10">
      <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
        <Rise wait={0} className="font-heading text-2xl tracking-[0.2em] text-(--hue) uppercase sm:text-3xl">
          {`${name} · ${t.plays}`}
        </Rise>
        <span className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <span className="animate-reveal-slam font-heading text-[clamp(4rem,11vw,8.5rem)] leading-[0.82] text-(--hue) [text-shadow:0_8px_0_var(--drop)]" style={delay(150)}>
            {proto.label}
          </span>
          <span className="animate-reveal-pop font-heading text-5xl text-white sm:text-6xl" style={delay(550)}>
            {pct(top!.pct)}
          </span>
        </span>
        <Rise wait={650} className="max-w-xl text-base leading-normal text-subtle sm:text-lg">
          {proto.blurb}
        </Rise>
        <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
          {analysis.archetype.map((one, index) => (
            <li key={one.name} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_3.5rem] items-center gap-3 font-heading text-xl sm:text-2xl">
              <span className={cn("truncate", index === 0 ? "text-white" : "text-muted-foreground")}>{ARCHETYPES[one.name].label}</span>
              <span className="h-3.5 overflow-hidden rounded-full bg-face">
                <span
                  className={cn("block h-full origin-left animate-reveal-grow rounded-full", index === 0 ? "bg-(--hue)" : "bg-face-hi")}
                  style={{ width: pct(one.pct), ...delay(800 + index * 140) }}
                />
              </span>
              <span className="text-right tabular-nums">{pct(one.pct)}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="flex flex-col items-center gap-3">
        <span className="w-full max-w-[34rem] [&_polygon:last-of-type]:[transform-origin:0px_0px] [&_polygon:last-of-type]:animate-reveal-bloom [&_polygon:last-of-type]:[animation-delay:400ms] [&_polygon:last-of-type]:[transform-box:view-box] [&_text]:fill-subtle [&_text]:font-heading [&_text]:text-[15px]">
          <Radar
            size={544}
            label={t.fingerprint(proto.label)}
            series={[
              { name: "proto", features: proto.proto, stroke: "stroke-muted-foreground", fill: "fill-none", dashed: true },
              { name: "team", features: analysis.features, stroke: "stroke-(--hue) [stroke-width:3]", fill: "fill-(--hue)/30" },
            ]}
          />
        </span>
        <span className="flex gap-5 font-heading text-lg text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span className="h-1 w-5 rounded-full bg-(--hue)" />
            {t.team}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-5 border-t-2 border-dashed border-muted-foreground" />
            {`${t.prototype} ${proto.label}`}
          </span>
        </span>
      </div>
    </div>
  );
}

function Detail({ children }: { children: ReactNode }) {
  return (
    <section
      aria-live="polite"
      onClick={(event) => event.stopPropagation()}
      className="flex animate-in cursor-default flex-col gap-1.5 rounded-xl border-3 border-cell bg-box px-3.5 py-2.5 duration-200 fade-in-0 slide-in-from-top-2"
    >
      {children}
    </section>
  );
}
