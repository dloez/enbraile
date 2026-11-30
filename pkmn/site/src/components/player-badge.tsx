import { Avatar, Style } from "@dicebear/core";
import gaze from "@dicebear/styles/gaze.json";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export const PLAYER_FILL = [
  "bg-player-1",
  "bg-player-2",
  "bg-player-3",
  "bg-player-4",
  "bg-player-5",
  "bg-player-6",
  "bg-player-7",
  "bg-player-8",
  "bg-player-9",
  "bg-player-10",
  "bg-player-11",
  "bg-player-12",
] as const;

export const PLAYER_RING = [
  "ring-player-1",
  "ring-player-2",
  "ring-player-3",
  "ring-player-4",
  "ring-player-5",
  "ring-player-6",
  "ring-player-7",
  "ring-player-8",
  "ring-player-9",
  "ring-player-10",
  "ring-player-11",
  "ring-player-12",
] as const;

const SIZES = {
  cell: "size-5.5 rounded-[5px] border-2 ring-2",
  xs: "size-8 rounded-[7px] ring-2",
  sm: "size-9 rounded-md ring-2",
  lg: "size-12.5 rounded-lg ring-3",
  xl: "size-16 rounded-xl border-4 ring-3 sm:size-21 sm:rounded-[14px] sm:ring-4",
  row: "size-8.5 rounded-lg ring-2 text-[1.375rem] sm:size-12.5 sm:ring-3 sm:text-3xl",
} as const;

const OUTLINE = {
  cell: "[--edge-w:1px]",
  xs: "[--edge-w:1.5px]",
  sm: "[--edge-w:1.5px]",
  lg: "[--edge-w:2px]",
  xl: "[--edge-w:2.5px] sm:[--edge-w:3px]",
  row: "[--edge-w:1.5px] sm:[--edge-w:2px]",
} as const;

const outline =
  "[filter:drop-shadow(var(--edge-w)_0_0_var(--ink))_drop-shadow(calc(var(--edge-w)*-1)_0_0_var(--ink))_drop-shadow(0_var(--edge-w)_0_var(--ink))_drop-shadow(0_calc(var(--edge-w)*-1)_0_var(--ink))]";

export function playerColour(name: string): number {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % PLAYER_FILL.length;
}

const cache = new Map<string, string>();

const gazeStyle = new Style(gaze as object);

function avatarOf(name: string): string {
  let uri = cache.get(name);
  if (!uri) {
    uri = new Avatar(gazeStyle, { seed: name }).toDataUri();
    cache.set(name, uri);
  }
  return uri;
}

export function PlayerBadge({ name, colour, size = "sm", className }: { name: string; colour: number; size?: keyof typeof SIZES; className?: string }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            className={cn(
              "grid flex-none place-items-center overflow-hidden border-3 border-ink",
              SIZES[size],
              PLAYER_FILL[colour % PLAYER_FILL.length],
              PLAYER_RING[colour % PLAYER_RING.length],
              className,
            )}
          >
            <img src={avatarOf(name)} alt="" draggable={false} className={cn("size-full", OUTLINE[size], outline)} />
          </span>
        </TooltipTrigger>
        <TooltipContent sideOffset={6} className="rounded-lg border-3 border-cell-hi bg-ink px-2.5 pt-1 pb-1.5 font-heading text-2xl leading-none text-white">
          {name}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
