import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Backdrop, Confetti, delay, Headline, Rise } from "@/league/tournament-reveal";
import { api } from "@/lib/api";
import { money, playTime, pointsText } from "@/lib/records";
import { cn } from "@/lib/utils";
import { setSoundOn, sfx, soundOn } from "@/series/wrapped-sound";
import { messages } from "../../shared/i18n";
import { type SlideKind, type WrappedSlide, wrappedPage } from "../../shared/wrapped";

const t = messages({
  en: {
    open: "Wrapped",
    title: (series: string) => `${series} Wrapped`,
    loading: "Rewinding the series…",
    failed: "Something went wrong",
    introLines: ["Rewind", "the", "series"],
    introNote: (n: number) => `${n} trainers · one story · zero mercy`,
    hoursEyebrow: "Between you, you burned",
    hours: "hours",
    hoursNote: (name: string, time: string) => `${name} alone sank ${time} into it`,
    battlesEyebrow: "Trainers sent packing",
    battles: "battles won",
    battlesNote: (lost: number, blackouts: number) => `…and ${lost} lost, plus ${blackouts} blackouts nobody talks about`,
    graveEyebrow: "Gone, never forgotten",
    grave: "Pokémon fell",
    graveNote: (name: string, n: number) => `${name} dug the most graves: ${n}`,
    memorialEyebrow: "Rest in peace",
    memorialTitle: "Gone too soon",
    lost: (n: number) => (n === 1 ? "1 fallen" : `${n} fallen`),
    level: (n: number) => `Lv. ${n}`,
    rip: "R.I.P.",
    raceEyebrow: (what: string) => `The race · ${what}`,
    metric: { owned: "Pokédex owned", badges: "Badges", fainted: "Fallen" },
    award: "The award goes to…",
    awardsEyebrow: "The awards",
    awardOf: (n: number, of: number) => `${n} of ${of}`,
    awards: {
      reaper: { title: "The Reaper", note: (v: number) => `${v} Pokémon lost` },
      untouchable: { title: "Untouchable", note: (v: number) => `only ${v} lost` },
      grinder: { title: "No Life", note: (v: number) => `${playTime(v)} played` },
      speedrun: { title: "Speedrunner", note: (v: number) => `just ${playTime(v)} played` },
      collector: { title: "The Collector", note: (v: number) => `${v} species owned` },
      tycoon: { title: "Tycoon", note: (v: number) => `${money(v)} in the pocket` },
      warlord: { title: "Warlord", note: (v: number) => `${v} trainer battles won` },
      blackout: { title: "Lights Out", note: (v: number) => `${v} blackouts` },
    },
    leagueEyebrow: "The league table",
    champion: "Champion",
    leader: "Top of the table",
    versus: "vs",
    finalNote: "One match left. One tournament. No second chances.",
    chapter: (n: number) => `Chapter ${n}`,
    chapters: {
      journey: { title: "The Journey", tag: "Hundreds of hours. One long road." },
      round: { title: "Pop Quiz", tag: "You were there. Prove it." },
      fallen: { title: "The Fallen", tag: "Press F to pay respects." },
      awards: { title: "The Awards", tag: "The envelopes, please." },
      lightning: { title: "Lightning Round", tag: "Quick. Don't think." },
      final: { title: "The Final", tag: "It all comes down to this." },
      next: { title: "The Next Series", tag: "Help shape what comes next." },
    },
    standingsTitle: "The standings",
    standingsTag: "So far…",
    pts: (n: number) => `${n} pts`,
    record: (w: number, l: number, p: number) => `${w}W · ${l}L · ${pointsText(p)} pts`,
    outroLines: ["Thanks", "for", "playing"],
    outroNote: (n: number) => `${n} trainers, one story`,
    close: "Close",
    back: "Previous",
    next: "Next",
    pause: "Pause",
    play: "Play",
    mute: "Mute",
    unmute: "Sound on",
  },
  es: {
    open: "Resumen",
    title: (series: string) => `${series}: el resumen`,
    loading: "Rebobinando la serie…",
    failed: "Algo ha fallado",
    introLines: ["Rebobina", "la", "serie"],
    introNote: (n: number) => `${n} entrenadores · una historia · cero piedad`,
    hoursEyebrow: "Entre todos quemasteis",
    hours: "horas",
    hoursNote: (name: string, time: string) => `Solo ${name} le metió ${time}`,
    battlesEyebrow: "Entrenadores despachados",
    battles: "combates ganados",
    battlesNote: (lost: number, blackouts: number) => `…y ${lost} perdidos, más ${blackouts} desmayos de los que nadie habla`,
    graveEyebrow: "Se fueron, no se olvidan",
    grave: "Pokémon caídos",
    graveNote: (name: string, n: number) => `${name} cavó más tumbas: ${n}`,
    memorialEyebrow: "Descansen en paz",
    memorialTitle: "Se fueron demasiado pronto",
    lost: (n: number) => (n === 1 ? "1 caído" : `${n} caídos`),
    level: (n: number) => `Nv. ${n}`,
    rip: "D.E.P.",
    raceEyebrow: (what: string) => `La carrera · ${what}`,
    metric: { owned: "Pokédex capturados", badges: "Medallas", fainted: "Caídos" },
    award: "El premio es para…",
    awardsEyebrow: "Los premios",
    awardOf: (n: number, of: number) => `${n} de ${of}`,
    awards: {
      reaper: { title: "La Parca", note: (v: number) => `${v} Pokémon perdidos` },
      untouchable: { title: "Intocable", note: (v: number) => `solo ${v} perdidos` },
      grinder: { title: "Sin Vida", note: (v: number) => `${playTime(v)} jugadas` },
      speedrun: { title: "Speedrunner", note: (v: number) => `solo ${playTime(v)} jugadas` },
      collector: { title: "Coleccionista", note: (v: number) => `${v} especies capturadas` },
      tycoon: { title: "Magnate", note: (v: number) => `${money(v)} en el bolsillo` },
      warlord: { title: "Señor de la Guerra", note: (v: number) => `${v} combates contra entrenadores ganados` },
      blackout: { title: "Apagón", note: (v: number) => `${v} desmayos` },
    },
    leagueEyebrow: "La clasificación",
    champion: "Campeón",
    leader: "En cabeza",
    versus: "vs",
    finalNote: "Queda un combate. Un torneo. Sin segundas oportunidades.",
    chapter: (n: number) => `Capítulo ${n}`,
    chapters: {
      journey: { title: "El Viaje", tag: "Cientos de horas. Un camino muy largo." },
      round: { title: "Examen Sorpresa", tag: "Estabais allí. Demostradlo." },
      fallen: { title: "Los Caídos", tag: "Pulsa F para presentar respetos." },
      awards: { title: "Los Premios", tag: "Los sobres, por favor." },
      lightning: { title: "Ronda Relámpago", tag: "Rápido. No pienses." },
      final: { title: "La Final", tag: "Todo se decide aquí." },
      next: { title: "La Próxima Serie", tag: "Ayuda a decidir lo que viene." },
    },
    standingsTitle: "La clasificación",
    standingsTag: "De momento…",
    pts: (n: number) => `${n} pts`,
    record: (w: number, l: number, p: number) => `${w}V · ${l}D · ${pointsText(p)} pts`,
    outroLines: ["Gracias", "por", "jugar"],
    outroNote: (n: number) => `${n} entrenadores, una historia`,
    close: "Cerrar",
    back: "Anterior",
    next: "Siguiente",
    pause: "Pausa",
    play: "Seguir",
    mute: "Silenciar",
    unmute: "Activar sonido",
  },
});

export const hueOf = (name: string): CSSProperties => ({ "--hue": `var(--player-${playerColour(name) + 1})` }) as CSSProperties;

export const GOLD = { "--hue": "var(--yellow)" } as CSSProperties;

const GLOOM = { "--hue": "var(--subtle)" } as CSSProperties;

export function hueOfSlide(slide: WrappedSlide): CSSProperties {
  if (slide.kind === "award") return hueOf(slide.ranked[0]!.name);
  if (slide.kind === "grave" || slide.kind === "memorial") return GLOOM;
  return GOLD;
}

function lengthOf(slide: WrappedSlide): number {
  if (slide.kind === "race") return slide.milestones.length * 1200 + 3500;
  if (slide.kind === "intro") return 5000;
  if (slide.kind === "awards") return AWARD_FIRST_MS + slide.awards.length * AWARD_EVERY_MS + 1500;
  if (slide.kind === "memorial") return 3000 + slide.trainers.length * 1200;
  if (slide.kind === "outro") return 8000;
  return 7000;
}

export function SoundToggle() {
  const [loud, setLoud] = useState(soundOn);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={loud ? t.mute : t.unmute}
      aria-pressed={!loud}
      onClick={(event) => {
        event.stopPropagation();
        setSoundOn(!loud);
        setLoud(!loud);
      }}
    >
      {loud ? <Volume2 /> : <VolumeX />}
    </Button>
  );
}

export function StageTitle({ children }: { children: ReactNode }) {
  return (
    <DialogTitle className="m-0 flex items-center gap-2.5 font-heading text-2xl leading-none font-normal text-subtle">
      <PixelIcon name="trophy" className="size-5 text-yellow" />
      {children}
    </DialogTitle>
  );
}

export function Wrapped({ number, name }: { number: number; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="go" onClick={() => setOpen(true)} className="gap-2 text-xl">
        <PixelIcon name="trophy" />
        {t.open}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          aria-describedby={undefined}
          className="tournament-reveal top-0 left-0 flex h-svh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none bg-ink p-0 ring-0 duration-300 sm:max-w-none data-open:zoom-in-100 data-closed:zoom-out-100"
        >
          {open && <Story number={number} series={name} onClose={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

const HOLD_MS = 220;

function Story({ number, series, onClose }: { number: number; series: string; onClose: () => void }) {
  const [slides, setSlides] = useState<WrappedSlide[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const hold = useRef<{ timer: number; long: boolean } | null>(null);


  useEffect(() => {
    let live = true;
    api(`/series/${number}/wrapped`, wrappedPage)
      .then((got) => live && setSlides(got.slides))
      .catch((caught: unknown) => live && setError(caught instanceof Error ? caught.message : t.failed));
    return () => {
      live = false;
    };
  }, [number]);

  const slide = slides?.[at];
  const forward = () => (slides && at >= slides.length - 1 ? onClose() : setAt(at + 1));
  const backward = () => setAt(Math.max(0, at - 1));

  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") forward();
      else if (event.key === "ArrowLeft") backward();
      else if (event.key === " ") setPaused((now) => !now);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });

  const release = () => {
    if (!hold.current) return;
    window.clearTimeout(hold.current.timer);
    setHeld(false);
  };

  return (
    <div style={slide ? hueOfSlide(slide) : GOLD} className="relative flex min-h-0 flex-1 flex-col">
      <Backdrop key={at} />
      <header className="relative z-10 flex flex-col gap-3 px-4 pt-3 sm:px-6 sm:pt-4">
        <ol aria-hidden="true" className="m-0 flex list-none gap-1.5 p-0">
          {(slides ?? []).map((one, index) => (
            <li key={index} className="h-1.5 flex-1 overflow-hidden rounded-full bg-face-hi">
              {index < at && <span className="block h-full bg-white" />}
              {index === at && (
                <span
                  key={at}
                  onAnimationEnd={forward}
                  className="block h-full origin-left animate-wrapped-fill bg-white"
                  style={{ animationDuration: `${lengthOf(one)}ms`, animationPlayState: paused || held ? "paused" : "running" }}
                />
              )}
            </li>
          ))}
        </ol>
        <div className="flex items-center justify-between gap-4">
          <StageTitle>{t.title(series)}</StageTitle>
          <span className="flex gap-1">
            <Button type="button" variant="ghost" size="icon" aria-label={t.back} disabled={at === 0} onClick={backward}>
              <ChevronLeft />
            </Button>
            <Button type="button" variant="ghost" size="icon" aria-label={t.next} onClick={forward}>
              <ChevronRight />
            </Button>
            <SoundToggle />
            <Button type="button" variant="ghost" size="icon" aria-label={paused ? t.play : t.pause} onClick={() => setPaused(!paused)}>
              {paused ? <Play /> : <Pause />}
            </Button>
            <DialogPrimitive.Close asChild>
              <Button type="button" variant="ghost" size="icon" aria-label={t.close}>
                <X />
              </Button>
            </DialogPrimitive.Close>
          </span>
        </div>
      </header>
      <div
        role="presentation"
        onPointerDown={() => {
          const state = { long: false, timer: 0 };
          state.timer = window.setTimeout(() => {
            state.long = true;
            setHeld(true);
          }, HOLD_MS);
          hold.current = state;
        }}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onClick={(event) => {
          const long = hold.current?.long;
          hold.current = null;
          if (long) return;
          const box = event.currentTarget.getBoundingClientRect();
          if (event.clientX < box.left + box.width / 3) backward();
          else forward();
        }}
        className="relative z-10 flex min-h-0 flex-1 cursor-pointer flex-col items-center overflow-hidden px-4 py-4 select-none sm:px-8 sm:py-6"
      >
        {error && (
          <p role="alert" className="m-auto font-heading text-2xl text-destructive">
            {error}
          </p>
        )}
        {!error && !slides && <p className="m-auto font-heading text-2xl text-muted-foreground">{t.loading}</p>}
        {slide && <SlideView key={at} slide={slide} series={series} />}
      </div>
    </div>
  );
}

const CUES: Record<SlideKind, () => void> = {
  intro: () => {
    sfx.whoosh();
    sfx.fanfare(0.5);
  },
  hours: () => {
    sfx.whoosh();
    sfx.slam(0.15);
  },
  battles: () => {
    sfx.whoosh();
    sfx.slam(0.15);
  },
  grave: () => sfx.toll(0.1),
  memorial: () => sfx.toll(0.1),
  race: () => sfx.whoosh(),
  award: () => {
    sfx.whoosh();
    sfx.drumroll(0.2, 0.7);
    sfx.slam(0.9);
    sfx.fanfare(1.0);
  },
  league: () => {
    sfx.whoosh();
    sfx.pop(0.4);
    sfx.pop(0.8);
    sfx.drumroll(0.9, 0.5);
    sfx.fanfare(1.4);
  },
  outro: () => sfx.fanfare(0.2),
  awards: () => sfx.whoosh(),
  chapter: () => sfx.sting(0.05),
  standings: () => sfx.shuffle(0.2),
};

export type Standing = { name: string; points: number; gained: number | null };

export function SlideView({ slide, series, standings = [] }: { slide: WrappedSlide; series: string; standings?: Standing[] }) {
  const cued = useRef(false);
  useEffect(() => {
    if (cued.current) return;
    cued.current = true;
    if (slide.kind === "chapter" && slide.chapter === "lightning") sfx.lightning(0.05);
    else if (slide.kind === "league" && slide.final) sfx.versus(0.3);
    else CUES[slide.kind]();
  }, [slide]);
  switch (slide.kind) {
    case "intro":
      return <Headline eyebrow={series} lines={t.introLines} note={t.introNote(slide.trainers)} icon={<Spinner />} />;
    case "hours":
      return <Big eyebrow={t.hoursEyebrow} value={Math.round(slide.seconds / 3600)} unit={t.hours} note={t.hoursNote(slide.best.name, playTime(slide.best.value))} />;
    case "battles":
      return <Big eyebrow={t.battlesEyebrow} value={slide.won} unit={t.battles} note={t.battlesNote(slide.lost, slide.blackouts)} />;
    case "grave":
      return <Grave slide={slide} />;
    case "memorial":
      return <Memorial slide={slide} />;
    case "race":
      return <Race slide={slide} />;
    case "award":
      return <Award slide={slide} />;
    case "awards":
      return <Awards slide={slide} />;
    case "league":
      return <League slide={slide} />;
    case "chapter":
      return <ChapterCard slide={slide} />;
    case "standings":
      return <StandingsSlide standings={standings} />;
    case "outro":
      return (
        <>
          <Confetti />
          <Headline eyebrow={t.title(series)} lines={t.outroLines} note={t.outroNote(slide.trainers)} icon={<PixelIcon name="trophy" className="size-24 text-yellow drop-shadow-[0_6px_0_var(--drop)] sm:size-32" />} />
        </>
      );
  }
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span className={cn("relative grid size-28 place-items-center sm:size-36", className)}>
      <span className="absolute inset-0 animate-wrapped-spin rounded-full border-8 border-dashed border-(--hue)" />
      <PixelIcon name="ball" className="size-16 sm:size-20" />
    </span>
  );
}

const TICK_MS = 110;

export function useCount(target: number, ms = 1800, wait = 350): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let frame = 0;
    const start = performance.now() + wait;
    let shown = 0;
    let ticked = 0;
    const step = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / ms));
      const next = Math.round(target * (1 - (1 - p) ** 4));
      if (next !== shown && now - ticked > TICK_MS) {
        sfx.tick(Math.round(p * 12) / 12);
        ticked = now;
      }
      shown = next;
      setValue(next);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, ms, wait]);
  return value;
}

function Big({ eyebrow, value, unit, note }: { eyebrow: string; value: number; unit: string; note: string }) {
  const shown = useCount(value);
  return (
    <div className="m-auto flex flex-col items-center gap-3 text-center sm:gap-5">
      <Rise wait={0} className="font-heading text-2xl tracking-[0.2em] text-(--hue) uppercase sm:text-3xl">
        {eyebrow}
      </Rise>
      <span className="animate-reveal-slam font-heading text-[clamp(5rem,min(30vw,34vh),20rem)] leading-[0.8] tabular-nums [text-shadow:0_10px_0_var(--drop)]" style={delay(150)}>
        {shown.toLocaleString()}
      </span>
      <Rise wait={500} className="font-heading text-4xl text-(--hue) sm:text-6xl">
        {unit}
      </Rise>
      <Rise wait={2200} className="max-w-2xl font-heading text-2xl text-subtle sm:text-3xl">
        {note}
      </Rise>
    </div>
  );
}

function Grave({ slide }: { slide: Extract<WrappedSlide, { kind: "grave" }> }) {
  const shown = useCount(slide.count, 2200);
  return (
    <>
      <span aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {slide.sprites.map((sprite, index) => (
          <img
            key={index}
            src={sprite}
            alt=""
            className="absolute top-0 size-16 animate-wrapped-drift opacity-40 grayscale [image-rendering:pixelated] sm:size-24"
            style={{ left: `${(index * 37) % 96}%`, animationDelay: `${-((index * 977) % 9000)}ms`, animationDuration: `${8000 + ((index * 613) % 5000)}ms` }}
          />
        ))}
      </span>
      <div className="relative m-auto flex w-full flex-col items-center gap-3 text-center sm:gap-5">
        <Rise wait={0} className="font-heading text-2xl tracking-[0.3em] text-subtle uppercase sm:text-3xl">
          {t.graveEyebrow}
        </Rise>
        <span className="animate-reveal-slam font-heading text-[clamp(5rem,min(28vw,32vh),18rem)] leading-[0.8] text-destructive tabular-nums [text-shadow:0_10px_0_var(--drop)]" style={delay(150)}>
          {shown}
        </span>
        <Rise wait={500} className="font-heading text-4xl sm:text-5xl">
          {t.grave}
        </Rise>
        <span aria-hidden="true" className="relative -mx-8 block w-[calc(100%+4rem)] rotate-2 animate-reveal-slam overflow-hidden bg-face py-1.5 text-subtle" style={delay(900)}>
          <span className="flex w-max animate-reveal-tape font-heading text-2xl whitespace-nowrap sm:text-3xl">
            {[0, 1].map((copy) => (
              <span key={copy} className="pr-8">
                {slide.names.map((n) => `${t.rip} ${n}`).join("  ✝  ")}
                {"  ✝  "}
              </span>
            ))}
          </span>
        </span>
        <Rise wait={2600} className="font-heading text-2xl text-subtle sm:text-3xl">
          {t.graveNote(slide.worst.name, slide.worst.value)}
        </Rise>
      </div>
    </>
  );
}

const TILTS = ["-rotate-3", "rotate-2", "-rotate-1"] as const;

function Tombstone({ mon, index, wait }: { mon: Extract<WrappedSlide, { kind: "memorial" }>["trainers"][number]["fallen"][number]; index: number; wait: number }) {
  return (
    <span className={cn("relative flex-col items-center", index > 0 ? "hidden sm:flex" : "flex")}>
      {mon.sprite && (
        <span className="absolute -top-18 left-1/2 -ml-9 animate-wrapped-ghost" style={delay(wait + 700)}>
          <img src={mon.sprite} alt="" className="size-18 animate-wrapped-float opacity-55 grayscale [image-rendering:pixelated]" style={delay(-index * 600)} />
        </span>
      )}
      <span
        className={cn(
          "relative flex w-24 origin-bottom animate-wrapped-emerge flex-col items-center gap-0.5 rounded-t-full border-3 border-b-0 border-edge bg-cell px-2 pt-4 pb-2.5 shadow-[inset_-6px_0_0_var(--edge)]",
          TILTS[index % TILTS.length],
        )}
        style={delay(wait)}
      >
        <span aria-hidden="true" className="font-heading text-2xl leading-none text-faint">✝</span>
        <span aria-hidden="true" className="font-heading text-sm leading-none tracking-[0.25em] text-faint">R.I.P.</span>
        <span className="mt-1 max-w-full truncate font-heading text-lg leading-tight text-subtle">{mon.nickname ?? mon.name}</span>
        {mon.nickname && <span className="max-w-full truncate text-[0.6875rem] font-bold text-muted-foreground">{mon.name}</span>}
        {mon.level !== null && <span className="font-heading text-base leading-none text-(--hue)">{t.level(mon.level)}</span>}
      </span>
    </span>
  );
}

function Grass() {
  return (
    <span aria-hidden="true" className="relative -mt-1 block h-3 w-[calc(100%+1rem)] rounded-sm border-t-3 border-(--scene-route-grass-hi) bg-(--scene-route-grass)">
      {[12, 38, 63, 86].map((left, index) => (
        <span key={left} className={cn("absolute -top-2 size-1.5 rounded-[1px]", index % 2 ? "bg-(--scene-route-flower-red)" : "bg-(--scene-route-flower)")} style={{ left: `${left}%` }} />
      ))}
    </span>
  );
}

const FIREFLIES = 18;

function Night() {
  return (
    <span aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <span className="absolute top-[12%] right-[8%] hidden size-20 animate-reveal-pop sm:block rounded-full bg-(--scene-night-moon) shadow-[0_0_60px_10px_var(--scene-night-moon)] opacity-80 sm:size-28">
        <span className="absolute top-[22%] left-[26%] size-[22%] rounded-full bg-(--scene-night-crater)" />
        <span className="absolute top-[55%] left-[55%] size-[16%] rounded-full bg-(--scene-night-crater)" />
        <span className="absolute top-[62%] left-[22%] size-[10%] rounded-full bg-(--scene-night-crater)" />
      </span>
      {Array.from({ length: FIREFLIES }, (_, index) => (
        <span
          key={index}
          className="absolute bottom-0 size-1.5 animate-wrapped-firefly rounded-full bg-yellow shadow-[0_0_8px_2px_var(--yellow)]"
          style={{ left: `${(index * 47 + 7) % 97}%`, animationDelay: `${-((index * 1733) % 9000)}ms`, animationDuration: `${7000 + ((index * 911) % 5000)}ms` }}
        />
      ))}
    </span>
  );
}

function Memorial({ slide }: { slide: Extract<WrappedSlide, { kind: "memorial" }> }) {
  return (
    <div className="m-auto flex w-full max-w-7xl flex-col items-center gap-4 text-center sm:gap-6">
      <Night />
      <Rise wait={0} className="font-heading text-2xl tracking-[0.3em] text-subtle uppercase sm:text-3xl">
        {t.memorialEyebrow}
      </Rise>
      <span className="animate-reveal-slam font-heading text-[clamp(2.75rem,min(8vw,10vh),6rem)] leading-[0.85]" style={delay(150)}>
        {t.memorialTitle}
      </span>
      <ol className="m-0 grid w-full list-none grid-cols-2 justify-center gap-x-4 gap-y-4 p-0 sm:flex sm:flex-wrap sm:gap-x-4 sm:gap-y-5">
        {slide.trainers.map((trainer, column) => (
          <li key={trainer.name} style={hueOf(trainer.name)} className="flex flex-col items-center gap-2.5">
            <span className="flex animate-reveal-pop items-center gap-2" style={delay(500 + column * 350)}>
              <PlayerBadge name={trainer.name} colour={playerColour(trainer.name)} size="sm" />
              <span className="flex flex-col items-start leading-none">
                <span className="font-heading text-2xl">{trainer.name}</span>
                <span className="font-heading text-lg text-destructive">{t.lost(trainer.count)}</span>
              </span>
            </span>
            <span className="relative flex flex-col items-center">
              <span className="flex items-end gap-3 overflow-hidden px-1 pt-20">
                {trainer.fallen.slice(0, slide.trainers.length > 3 ? 2 : 3).map((mon, index) => (
                  <Tombstone key={index} mon={mon} index={index} wait={800 + column * 350 + index * 160} />
                ))}
              </span>
              <Grass />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const ROW_REM = 4.25;

function Race({ slide }: { slide: Extract<WrappedSlide, { kind: "race" }> }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setStep((now) => Math.min(now + 1, slide.milestones.length - 1)), 1200);
    return () => window.clearInterval(timer);
  }, [slide.milestones.length]);
  useEffect(() => {
    if (step > 0) sfx.step();
  }, [step]);
  const order = [...slide.rows].sort((a, b) => b.values[step]! - a.values[step]! || a.name.localeCompare(b.name));
  const max = Math.max(1, ...slide.rows.map((row) => row.values.at(-1) ?? 0));
  return (
    <div className="m-auto flex w-full max-w-5xl flex-col gap-4">
      <Rise wait={0} className="font-heading text-2xl tracking-[0.2em] text-(--hue) uppercase sm:text-3xl">
        {t.raceEyebrow(t.metric[slide.metric])}
      </Rise>
      <span key={step} className="animate-reveal-slam font-heading text-[clamp(2.5rem,min(9vw,10vh),6rem)] leading-[0.85]">
        {slide.milestones[step]}
      </span>
      <ol className="relative m-0 list-none p-0" style={{ height: `${slide.rows.length * ROW_REM}rem` }}>
        {slide.rows.map((row) => {
          const rank = order.indexOf(row);
          const value = row.values[step]!;
          return (
            <li
              key={row.name}
              style={{ ...hueOf(row.name), transform: `translateY(${rank * ROW_REM}rem)` }}
              className="absolute inset-x-0 top-0 flex h-14 items-center gap-3 transition-transform duration-700 ease-out"
            >
              <PlayerBadge name={row.name} colour={playerColour(row.name)} size="lg" />
              <span className="relative h-full flex-1">
                <span
                  className="absolute inset-y-0 left-0 flex items-center justify-end rounded-xl bg-(--hue) pr-3 shadow-[0_5px_0_var(--drop)] transition-[width] duration-1000 ease-out"
                  style={{ width: `max(${(value / max) * 100}%, 3rem)` }}
                >
                  <span className="font-heading text-3xl text-ink tabular-nums">{value}</span>
                </span>
              </span>
              <span className="w-28 truncate font-heading text-2xl sm:w-44">{row.name}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Award({ slide }: { slide: Extract<WrappedSlide, { kind: "award" }> }) {
  const award = t.awards[slide.key];
  const [first, ...rest] = slide.ranked;
  return (
    <div className="m-auto flex w-full flex-col items-center gap-4 text-center sm:gap-6">
      <Rise wait={0} className="font-heading text-2xl tracking-[0.2em] text-subtle uppercase sm:text-3xl">
        {t.award}
      </Rise>
      <span className="animate-reveal-slam font-heading text-[clamp(3.5rem,min(13vw,15vh),10rem)] leading-[0.8] text-(--hue) [text-shadow:0_8px_0_var(--drop)]" style={delay(200)}>
        {award.title}
      </span>
      <span className="relative animate-reveal-pop" style={delay(900)}>
        <span aria-hidden="true" className="absolute top-1/2 left-1/2 -mt-24 -ml-24 size-48 animate-reveal-burst rounded-full border-8 border-(--hue)" style={delay(1000)} />
        <PlayerBadge name={first!.name} colour={playerColour(first!.name)} size="xl" className="scale-125 sm:scale-150" />
      </span>
      <Rise wait={1300} className="font-heading text-5xl sm:text-7xl">
        {first!.name}
      </Rise>
      <Rise wait={1500} className="font-heading text-2xl text-subtle sm:text-3xl">
        {award.note(first!.value)}
      </Rise>
      <span className="flex flex-wrap justify-center gap-6">
        {rest.map((one, index) => (
          <span key={one.name} className="flex animate-reveal-pop items-center gap-2 font-heading text-xl text-muted-foreground" style={delay(2600 + index * 200)}>
            <PlayerBadge name={one.name} colour={playerColour(one.name)} size="xs" />
            {`${index + 2}. ${one.name} · ${award.note(one.value)}`}
          </span>
        ))}
      </span>
    </div>
  );
}

const AWARD_FIRST_MS = 600;

const AWARD_EVERY_MS = 3200;

const ENVELOPE_MS = 1100;

function Awards({ slide }: { slide: Extract<WrappedSlide, { kind: "awards" }> }) {
  const total = slide.awards.length;
  const [at, setAt] = useState(-1);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const timers: number[] = [];
    for (let index = 0; index < total; index++) {
      const start = AWARD_FIRST_MS + index * AWARD_EVERY_MS;
      timers.push(
        window.setTimeout(() => {
          setAt(index);
          setOpen(false);
          sfx.drumroll(0, ENVELOPE_MS / 1000 - 0.1);
        }, start),
        window.setTimeout(() => {
          setOpen(true);
          sfx.slam();
          if (index === total - 1) sfx.fanfare(0.2);
          else sfx.flip(index);
        }, start + ENVELOPE_MS),
      );
    }
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [total]);
  const award = at >= 0 ? slide.awards[at] : undefined;
  const winner = award?.ranked[0];
  const done = at === total - 1 && open;
  return (
    <div style={winner ? hueOf(winner.name) : undefined} className="relative m-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-between gap-3">
      {winner && (
        <span
          key={`beam-${at}`}
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-1/2 h-[85vh] w-[min(46rem,95vw)] -translate-x-1/2 animate-in bg-(--hue) opacity-15 duration-700 fade-in-0 [clip-path:polygon(44%_0,56%_0,100%_100%,0_100%)]"
        />
      )}
      <span className="relative flex items-center gap-3 font-heading text-2xl tracking-[0.2em] text-subtle uppercase sm:text-3xl">
        {t.awardsEyebrow}
        {at >= 0 && <span className="tracking-normal text-(--hue) normal-case">{t.awardOf(at + 1, total)}</span>}
      </span>
      <div className="relative flex min-h-[46vh] w-full flex-col items-center justify-center gap-3 text-center">
        {award && winner && (
          <>
            <span key={`title-${at}`} className="animate-reveal-slam font-heading text-[clamp(3rem,min(10vw,12vh),7.5rem)] leading-[0.85] text-(--hue) [text-shadow:0_8px_0_var(--drop)]">
              {t.awards[award.key].title}
            </span>
            {!open ? (
              <span key={`envelope-${at}`} aria-hidden="true" className="relative mt-4 block h-28 w-40 animate-wrapped-wiggle rounded-md border-4 border-ink bg-yellow shadow-[0_8px_0_var(--drop)] sm:h-32 sm:w-48">
                <span className="absolute inset-x-0 top-0 h-1/2 bg-ink/15 [clip-path:polygon(0_0,100%_0,50%_100%)]" />
                <span className="absolute top-1/2 left-1/2 -mt-4 -ml-4 grid size-8 place-items-center rounded-full border-3 border-ink bg-red" />
              </span>
            ) : (
              <span key={`winner-${at}`} className="flex flex-col items-center gap-2">
                <span className="relative mt-3 animate-reveal-pop">
                  <span aria-hidden="true" className="absolute top-1/2 left-1/2 -mt-24 -ml-24 size-48 animate-reveal-burst rounded-full border-8 border-(--hue)" />
                  <PlayerBadge name={winner.name} colour={playerColour(winner.name)} size="xl" className="scale-125 sm:scale-150" />
                </span>
                <span className="mt-4 animate-reveal-slam font-heading text-5xl sm:text-6xl" style={delay(150)}>
                  {winner.name}
                </span>
                <Rise wait={350} className="font-heading text-2xl text-subtle sm:text-3xl">
                  {t.awards[award.key].note(winner.value)}
                </Rise>
              </span>
            )}
          </>
        )}
      </div>
      <ol className="relative m-0 flex w-full list-none flex-wrap items-end justify-center gap-3 border-t-4 border-face-hi p-0 pt-3 sm:gap-5">
        {slide.awards.map((one, index) => {
          const won = index < at || (index === at && open);
          const name = one.ranked[0]!.name;
          return (
            <li key={one.key} style={hueOf(name)} className={cn("flex min-w-28 flex-col items-center gap-1", won ? "animate-reveal-pop" : "opacity-35", done && "animate-reveal-pop")}>
              <span className="flex items-center gap-1.5">
                <PixelIcon name="trophy" className={cn("size-6", won ? "text-yellow" : "text-faint")} />
                {won ? <PlayerBadge name={name} colour={playerColour(name)} size="xs" /> : <span className="size-8 rounded-[7px] border-3 border-dashed border-face-hi" />}
              </span>
              <span className={cn("max-w-32 truncate font-heading text-lg", won ? "text-(--hue)" : "text-faint")}>{won ? t.awards[one.key].title : "?"}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const STEPS = [
  { order: "order-2", height: "h-[min(16rem,26vh)]", wait: 1400 },
  { order: "order-1", height: "h-[min(11rem,18vh)]", wait: 800 },
  { order: "order-3", height: "h-[min(8rem,13vh)]", wait: 400 },
] as const;

export function Podium({ rows }: { rows: { name: string; line: string }[] }) {
  return (
    <ol className="m-0 flex w-full list-none items-end justify-center gap-3 p-0 sm:gap-5">
      {rows.slice(0, 3).map((one, index) => {
        const step = STEPS[index]!;
        return (
          <li key={one.name} style={hueOf(one.name)} className={cn("flex w-1/3 max-w-60 flex-col items-center gap-2", step.order)}>
            {index === 0 && (
              <span className="animate-reveal-pop" style={delay(step.wait + 700)}>
                <PixelIcon name="trophy" className="size-12 text-yellow sm:size-16" />
              </span>
            )}
            <span className="animate-reveal-pop" style={delay(step.wait + 400)}>
              <PlayerBadge name={one.name} colour={playerColour(one.name)} size={index === 0 ? "xl" : "lg"} />
            </span>
            <span className="max-w-full animate-reveal-pop truncate font-heading text-3xl sm:text-4xl" style={delay(step.wait + 500)}>
              {one.name}
            </span>
            <span
              className={cn("flex w-full origin-bottom animate-wrapped-lift flex-col items-center justify-start rounded-t-2xl border-3 border-ink bg-(--hue) pt-3 text-ink shadow-[0_6px_0_var(--drop)]", step.height)}
              style={delay(step.wait)}
            >
              <span className="font-heading text-5xl leading-none sm:text-6xl">{index + 1}</span>
              <span className="px-1 text-center font-heading text-lg leading-tight sm:text-xl">{one.line}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function League({ slide }: { slide: Extract<WrappedSlide, { kind: "league" }> }) {
  if (slide.final) return <Versus a={slide.final.a} b={slide.final.b} />;
  return (
    <div className="m-auto flex w-full max-w-4xl flex-col items-center gap-5">
      <Rise wait={0} className="font-heading text-2xl tracking-[0.2em] text-(--hue) uppercase sm:text-3xl">
        {t.leagueEyebrow}
      </Rise>
      <Podium rows={slide.podium.map((one) => ({ name: one.name, line: t.record(one.wins, one.losses, one.points) }))} />
      <Rise wait={2600} className="font-heading text-4xl text-yellow sm:text-5xl">
        {slide.champion ? `${t.champion}: ${slide.champion}` : `${t.leader}: ${slide.podium[0]?.name ?? ""}`}
      </Rise>
      {slide.champion && <Confetti />}
    </div>
  );
}

function Versus({ a, b }: { a: string; b: string }) {
  const side = (name: string, from: "left" | "right") => (
    <span
      style={hueOf(name)}
      className={cn("flex flex-1 flex-col items-center gap-4", from === "left" ? "animate-wrapped-in-left" : "animate-wrapped-in-right")}
    >
      <span className="relative">
        <span aria-hidden="true" className="absolute inset-0 animate-reveal-burst rounded-2xl border-8 border-(--hue)" style={delay(1300)} />
        <PlayerBadge name={name} colour={playerColour(name)} size="xl" className="scale-150 sm:scale-[1.8]" />
      </span>
      <span className="mt-6 max-w-full truncate font-heading text-[clamp(2.5rem,min(8vw,10vh),6rem)] leading-none text-(--hue) [text-shadow:0_6px_0_var(--drop)]">{name}</span>
    </span>
  );
  return (
    <div className="m-auto flex w-full max-w-5xl flex-col items-center gap-6 text-center">
      <span className="flex w-full items-center gap-4">
        {side(a, "left")}
        <span className="animate-reveal-slam font-heading text-[clamp(4rem,min(14vw,18vh),10rem)] leading-none text-yellow [text-shadow:0_8px_0_var(--drop)]" style={delay(1100)}>
          {t.versus}
        </span>
        {side(b, "right")}
      </span>
      <Rise wait={1900} className="font-heading text-2xl text-subtle sm:text-3xl">
        {t.finalNote}
      </Rise>
    </div>
  );
}

const SHUTTERS = 8;

function ChapterCard({ slide }: { slide: Extract<WrappedSlide, { kind: "chapter" }> }) {
  const words = t.chapters[slide.chapter];
  return (
    <>
      <span aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 flex flex-col">
        {Array.from({ length: SHUTTERS }, (_, index) => (
          <span
            key={index}
            className={cn("block flex-1 scale-x-0 animate-wrapped-shutter bg-ink", index % 2 ? "origin-right" : "origin-left")}
            style={delay(index * 45)}
          />
        ))}
      </span>
      <div className="m-auto flex w-full max-w-5xl flex-col items-center gap-6 sm:flex-row sm:gap-10">
        <span className="flex-none animate-wrapped-roll" style={delay(850)}>
          <PixelIcon name="ball" className="size-28 drop-shadow-[0_8px_0_var(--drop)] sm:size-40" />
        </span>
        <span className="flex min-w-0 flex-col items-center gap-2 text-center sm:items-start sm:text-left">
          <Rise wait={1000} className="font-heading text-2xl tracking-[0.35em] text-(--hue) uppercase sm:text-3xl">
            {t.chapter(slide.number)}
          </Rise>
          <span className="animate-wrapped-in-right font-heading text-[clamp(3.5rem,min(12vw,15vh),9rem)] leading-[0.85] text-white [text-shadow:0_8px_0_var(--drop)]" style={delay(1100)}>
            {words.title}
          </span>
          <Rise wait={1500} className="font-heading text-2xl text-subtle sm:text-3xl">
            {words.tag}
          </Rise>
        </span>
      </div>
    </>
  );
}

function StandingsSlide({ standings }: { standings: Standing[] }) {
  const top = Math.max(1, ...standings.map((one) => one.points));
  return (
    <div className="m-auto flex w-full max-w-4xl flex-col gap-4">
      <Rise wait={0} className="font-heading text-2xl tracking-[0.2em] text-(--hue) uppercase sm:text-3xl">
        {t.standingsTag}
      </Rise>
      <span className="animate-reveal-slam font-heading text-[clamp(3rem,min(9vw,11vh),6.5rem)] leading-[0.85]">{t.standingsTitle}</span>
      <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
        {standings.map((one, index) => (
          <li
            key={one.name}
            style={{ ...hueOf(one.name), ...delay(300 + (standings.length - index) * 220) }}
            className="flex animate-wrapped-in-left items-center gap-3 font-heading text-2xl sm:text-3xl"
          >
            <span className="w-8 text-right text-muted-foreground">{index + 1}</span>
            <PlayerBadge name={one.name} colour={playerColour(one.name)} size="lg" />
            <span className="relative h-12 flex-1">
              <span
                className="absolute inset-y-0 left-0 flex origin-left animate-reveal-grow items-center rounded-xl bg-(--hue) px-3 text-ink shadow-[0_5px_0_var(--drop)]"
                style={{ width: `max(${(one.points / top) * 100}%, 9rem)`, ...delay(500 + (standings.length - index) * 220) }}
              >
                <span className="truncate">{one.name}</span>
              </span>
            </span>
            <span className="w-28 text-right tabular-nums">{t.pts(one.points)}</span>
            <span className="w-16 text-lg text-green">{one.gained ? `+${one.gained}` : ""}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
