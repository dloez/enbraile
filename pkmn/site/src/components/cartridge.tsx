import { cartridgeColour, cartridgeLetter, glyphPath } from "@/lib/cartridge";
import { cn } from "@/lib/utils";

const LABEL_FILLS = [
  "fill-cartridge-1",
  "fill-cartridge-2",
  "fill-cartridge-3",
  "fill-cartridge-4",
  "fill-cartridge-5",
  "fill-cartridge-6",
  "fill-cartridge-7",
  "fill-cartridge-8",
];

export function Cartridge({ name, className }: { name: string; className?: string }) {
  const letter = cartridgeLetter(name);
  return (
    <svg viewBox="0 0 20 20" shapeRendering="crispEdges" aria-hidden="true" className={cn("size-4.5 flex-none", className)}>
      <path d="M2 2h14l2 2v16H2z" className="fill-pixel-case" />
      <path d="M4 6h12v12H4z" className={LABEL_FILLS[cartridgeColour(name) - 1]} />
      {letter ? <path d={glyphPath(letter, 7, 7, 2)} className="fill-white" /> : <path d="M6 8h8v2H6zM6 12h4v2H6z" className="fill-white" />}
      <path d="M4 2h2v2H4zM8 2h2v2H8zM12 2h2v2H12z" className="fill-pixel-notch" />
    </svg>
  );
}
