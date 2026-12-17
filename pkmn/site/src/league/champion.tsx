import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";

const t = messages({
  en: { champion: "Champion" },
  es: { champion: "Campeón" },
});

const CONFETTI = Array.from({ length: 22 }, (_, index) => ({
  left: (index * 37 + 5) % 100,
  size: index % 3 === 0 ? 10 : 7,
  colour: `var(--player-${((index * 5) % 12) + 1})`,
  seconds: 3.4 + ((index * 7) % 10) / 4,
  delay: -((index * 13) % 23) / 4,
}));

const RAYS = {
  background: "repeating-conic-gradient(var(--yellow) 0 10deg, transparent 0 22.5deg)",
  maskImage: "radial-gradient(circle, black 18%, transparent 68%)",
};

const CROWN = "M0 1h1v1H0zM6 0h1v1H6zM12 1h1v1h-1zM0 2h2v1H0zM5 1h3v2H5zM11 2h2v1h-2zM0 3h13v6H0z";

const CROWN_SHADE = "M0 7h13v2H0z";

export function Champion({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="relative flex size-full flex-col items-center justify-center pt-7">
      {CONFETTI.map((bit, index) => (
        <span
          key={index}
          className="absolute top-0 animate-champion-fall motion-reduce:hidden"
          style={{ left: `${bit.left}%`, width: bit.size, height: bit.size, background: bit.colour, animationDuration: `${bit.seconds}s`, animationDelay: `${bit.delay}s` }}
        />
      ))}
      <span className="relative grid place-items-center">
        <span className="absolute size-130 opacity-70">
          <span className="block size-full animate-champion-rays rounded-full motion-reduce:animate-none" style={RAYS} />
        </span>
        <span className="absolute size-34 animate-reveal-breathe rounded-[28px] bg-yellow motion-reduce:animate-none" />
        <span className="relative animate-reveal-pop motion-reduce:animate-none">
          <PlayerBadge name={name} colour={playerColour(name)} size="xl" className="size-28 rounded-[18px] border-5 ring-6 ring-yellow sm:size-28 sm:rounded-[18px] sm:ring-6" />
          <span className="absolute -top-10 left-1/2 -translate-x-1/2 -rotate-6">
            <svg viewBox="0 0 13 9" shapeRendering="crispEdges" className="h-11.25 w-16.25 animate-track-bob drop-shadow-[0_3px_0_var(--ink)] motion-reduce:animate-none">
              <path d={CROWN} className="fill-yellow" />
              <path d={CROWN_SHADE} className="fill-orange" />
              <path d="M6 5h1v1H6z" className="fill-red" />
              <path d="M3 5h1v1H3zM9 5h1v1H9z" className="fill-white" />
            </svg>
          </span>
        </span>
      </span>
      <span className="relative mt-4 flex flex-col items-center">
        <span className={cn("rounded-lg border-3 border-ink bg-ink px-4 pb-1 font-heading text-5xl leading-none text-white", "decoration-3 underline-offset-4 group-hover:underline")}>{name}</span>
        <span className="-mt-1.5 flex items-center gap-2 rounded-md border-3 border-ink bg-yellow px-2.5 font-heading text-2xl leading-7 text-ink">
          <PixelIcon name="trophy" className="size-4.5" />
          {t.champion}
        </span>
      </span>
    </span>
  );
}
