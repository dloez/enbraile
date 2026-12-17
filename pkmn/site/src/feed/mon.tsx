import { useState, useSyncExternalStore, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { picturesOf } from "./dex";

const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

function onCalmChange(changed: () => void): () => void {
  calm.addEventListener("change", changed);
  return () => calm.removeEventListener("change", changed);
}

type MonImageProps = { species: string; shiny?: boolean; fallback?: string; fullSize?: number; paused?: boolean; alt: string; className?: string; style?: CSSProperties };

type Frame = { url: string; image: HTMLImageElement };

function drawFrame(canvas: HTMLCanvasElement | null, image: HTMLImageElement) {
  if (!canvas) return;
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  canvas.getContext("2d")?.drawImage(image, 0, 0);
}

export function MonImage({ species, shiny = false, fallback, fullSize, paused = false, alt, className, style }: MonImageProps) {
  const still = useSyncExternalStore(onCalmChange, () => calm.matches) || paused;
  const [missing, setMissing] = useState<readonly string[]>([]);
  const [frame, setFrame] = useState<Frame | null>(null);
  const pictures = [...picturesOf(species, shiny, fullSize), ...(fallback ? picturesOf(fallback, shiny, fullSize) : [])];
  const shown = pictures.find((picture) => !missing.includes(picture.url)) ?? pictures[pictures.length - 1];
  const look = { className: cn("object-contain", shown.pixelated && "[image-rendering:pixelated]", className), style: { ...style, scale: shown.scale } };
  if (still && frame?.url === shown.url) return <canvas key={shown.url} ref={(canvas) => drawFrame(canvas, frame.image)} role="img" aria-label={alt} {...look} />;
  return (
    <img
      key={shown.url}
      src={shown.url}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={({ currentTarget }) => setFrame({ url: shown.url, image: currentTarget })}
      onError={() => setMissing((urls) => (urls.includes(shown.url) ? urls : [...urls, shown.url]))}
      {...look}
      style={{ ...look.style, visibility: still ? "hidden" : undefined }}
    />
  );
}
