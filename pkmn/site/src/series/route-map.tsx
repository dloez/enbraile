import { PixelIcon } from "@/components/pixel-icon";
import { PLAYER_FILL, PlayerBadge, playerColour } from "@/components/player-badge";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import type { Trainer } from "../../shared/series";

const t = messages({
  en: {
    route: "Route",
    start: "Start",
    round: (n: number) => `Round ${n}`,
    at: (name: string, milestone: string) => `${name} at ${milestone}`,
    notStarted: (name: string) => `${name}, not started`,
    snapshotAt: (name: string, milestone: string) => `${name}'s snapshot at ${milestone}`,
  },
  es: {
    route: "Ruta",
    start: "Salida",
    round: (n: number) => `Ronda ${n}`,
    at: (name: string, milestone: string) => `${name} en ${milestone}`,
    notStarted: (name: string) => `${name}, sin empezar`,
    snapshotAt: (name: string, milestone: string) => `Captura de ${name} en ${milestone}`,
  },
});

export type Stop = { name: string; mark: string; round: number };

export function Trophy({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("fill-yellow", className)}>
      <path d="M7 3h10v5a5 5 0 0 1-10 0z" />
      <path d="M10 13h4v4h3v4H7v-4h3z" />
    </svg>
  );
}

export function stopOf(trainer: Trainer, stops: Stop[]): number {
  return trainer.progress ? stops.findIndex((s) => s.name === trainer.progress) : -1;
}

type Props = {
  stops: Stop[];
  trainers: Trainer[];
  me: string | null;
  selected: Trainer | null;
  shown: string | undefined;
  onSelect: (id: string) => void;
  onPick: (milestone: string) => void;
};

function Marker({ stop, reached, colour, pin, picked }: { stop: Stop | null; reached: boolean; colour: number; pin: boolean; picked: boolean }) {
  const ring = pin && cn("ring-3 ring-offset-2 ring-offset-card", picked ? "ring-primary" : "ring-primary/35");
  if (!stop) return <PixelIcon name="ball" className="size-6" />;
  if (stop.mark === "tournament")
    return (
      <span className={cn("grid size-9 place-items-center rounded-full border-3 border-trophy-rim bg-trophy", ring)}>
        <Trophy className="size-5" />
      </span>
    );
  if (stop.round > 0)
    return <span className={cn("size-6 rounded-full border-4", reached ? cn("border-destructive", PLAYER_FILL[colour]) : "border-round-dim bg-cell", ring)} />;
  return <span className={cn("size-4 rounded-full border-3 border-ink", reached ? PLAYER_FILL[colour] : "bg-cell-hi", ring)} />;
}

function Crowd({ here, me, selected, onSelect, vertical }: { here: Trainer[]; me: string | null; selected: Trainer | null; onSelect: (id: string) => void; vertical: boolean }) {
  const ordered = [...here].sort((a, b) => Number(a.id === selected?.id) - Number(b.id === selected?.id) || Number(a.id === me) - Number(b.id === me));
  return (
    <span className={cn("flex flex-wrap", vertical ? "gap-1.5" : "max-w-23 flex-wrap-reverse items-end justify-center gap-1")}>
      {ordered.map((trainer) => {
        const chosen = trainer.id === selected?.id;
        return (
          <button
            key={trainer.id}
            type="button"
            aria-label={trainer.progress ? t.at(trainer.name, trainer.progress) : t.notStarted(trainer.name)}
            aria-pressed={chosen}
            onClick={() => onSelect(trainer.id)}
            title={trainer.name}
            className={cn(
              "relative cursor-pointer rounded-lg outline-none hover:z-20 hover:-translate-y-0.5 focus-visible:z-20 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:hover:translate-y-0",
              chosen && "z-10 animate-track-bob motion-reduce:animate-none",
            )}
          >
            <PlayerBadge name={trainer.name} colour={playerColour(trainer.name)} size={chosen ? "sm" : "xs"} />
          </button>
        );
      })}
    </span>
  );
}

export function RouteMap({ stops, trainers, me, selected, shown, onSelect, onPick }: Props) {
  const colour = selected ? playerColour(selected.name) : 0;
  const reachedTo = selected ? stopOf(selected, stops) : -2;
  const snaps = new Set(selected?.snapshots.map((s) => s.milestone));
  const all: (Stop | null)[] = [null, ...stops];
  const count = all.length;
  const at = (index: number) => trainers.filter((trainer) => stopOf(trainer, stops) === index - 1);
  const label = (stop: Stop | null) => (stop ? stop.name : t.start);

  const marker = (stop: Stop | null, index: number) => {
    const pin = !!stop && snaps.has(stop.name);
    const body = <Marker stop={stop} reached={index - 1 <= reachedTo} colour={colour} pin={pin} picked={pin && stop?.name === shown} />;
    if (!pin || !selected || !stop) return body;
    return (
      <button
        type="button"
        aria-label={t.snapshotAt(selected.name, stop.name)}
        aria-pressed={stop.name === shown}
        onClick={() => onPick(stop.name)}
        className="grid cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {body}
      </button>
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border-3 bg-card">
      <div className="hidden overflow-x-auto sm:block">
        <div className="relative grid h-72 min-w-200 grid-rows-[minmax(0,1fr)_3rem_4.5rem]" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
          {all.map((stop, index) => (
            <span
              key={`tint-${label(stop)}`}
              aria-hidden="true"
              className={cn("row-span-3 row-start-1", stop?.round ? "bg-round/10" : stop?.mark === "tournament" && "bg-trophy/10")}
              style={{ gridColumnStart: index + 1 }}
            />
          ))}
          <span aria-hidden="true" className="absolute top-[calc(100%-6rem)] h-4 -translate-y-1/2 rounded-sm border-y-3 border-ink bg-cell" style={{ left: `${50 / count}%`, right: `${50 / count}%` }} />
          {selected && reachedTo >= 0 && (
            <span
              aria-hidden="true"
              className={cn("absolute top-[calc(100%-6rem)] h-1.5 -translate-y-1/2 rounded-sm", PLAYER_FILL[colour])}
              style={{ left: `${50 / count}%`, width: `${((reachedTo + 1) * 100) / count}%` }}
            />
          )}
          {all.map((stop, index) => (
            <span key={`crowd-${label(stop)}`} className="row-start-1 flex items-end justify-center pt-4 pb-1" style={{ gridColumnStart: index + 1 }}>
              <Crowd here={at(index)} me={me} selected={selected} onSelect={onSelect} vertical={false} />
            </span>
          ))}
          {all.map((stop, index) => (
            <span key={`stop-${label(stop)}`} className="relative row-start-2 grid place-items-center" style={{ gridColumnStart: index + 1 }}>
              {marker(stop, index)}
            </span>
          ))}
          {all.map((stop, index) => (
            <span key={`name-${label(stop)}`} className="row-start-3 flex flex-col items-center gap-1 px-1 pt-1.5" style={{ gridColumnStart: index + 1 }}>
              <span
                className={cn(
                  "text-center font-heading text-lg leading-[0.9] text-balance",
                  stop?.mark === "tournament" ? "text-yellow" : stop?.round ? "text-round-ink" : "text-subtle",
                )}
              >
                {label(stop)}
              </span>
              {stop && stop.round > 0 && <span className="rounded-sm bg-round px-1.5 font-heading text-base leading-5 whitespace-nowrap text-white">{t.round(stop.round)}</span>}
            </span>
          ))}
        </div>
      </div>
      <ol className="relative m-0 list-none p-0 sm:hidden">
        <span aria-hidden="true" className="absolute top-5 bottom-5 left-[1.375rem] w-3 -translate-x-1/2 rounded-sm border-x-3 border-ink bg-cell" />
        {all.map((stop, index) => (
          <li key={label(stop)} className={cn("relative grid min-h-12 grid-cols-[2.75rem_6.5rem_minmax(0,1fr)] items-center gap-2 py-1 pr-3", stop?.round ? "bg-round/10" : stop?.mark === "tournament" && "bg-trophy/10")}>
            <span className="grid place-items-center">{marker(stop, index)}</span>
            <span className="flex flex-col">
              <span className={cn("font-heading text-lg leading-none", stop?.mark === "tournament" ? "text-yellow" : stop?.round ? "text-round-ink" : "text-subtle")}>{label(stop)}</span>
              {stop && stop.round > 0 && <span className="font-heading text-sm text-round-ink/80">{t.round(stop.round)}</span>}
            </span>
            <Crowd here={at(index)} me={me} selected={selected} onSelect={onSelect} vertical />
          </li>
        ))}
      </ol>
    </div>
  );
}

