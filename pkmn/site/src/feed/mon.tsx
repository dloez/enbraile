import { useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { picturesOf } from "./dex";

type MonImageProps = { species: string; shiny?: boolean; fallback?: string; alt: string; className?: string; style?: CSSProperties };

type Frame = { url: string; image: HTMLImageElement };

function drawFrame(canvas: HTMLCanvasElement | null, image: HTMLImageElement) {
  if (!canvas) return;
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  canvas.getContext("2d")?.drawImage(image, 0, 0);
}

export function MonImage({ species, shiny = false, fallback, alt, className, style }: MonImageProps) {
  const [missing, setMissing] = useState<readonly string[]>([]);
  const [frame, setFrame] = useState<Frame | null>(null);
  const pictures = [...picturesOf(species, shiny), ...(fallback ? picturesOf(fallback, shiny) : [])];
  const shown = pictures.find((picture) => !missing.includes(picture.url)) ?? pictures[pictures.length - 1];
  const look = cn("object-contain", !shown.animated && "[image-rendering:pixelated]", className);
  if (shown.animated && frame?.url === shown.url) return <canvas key={shown.url} ref={(canvas) => drawFrame(canvas, frame.image)} role="img" aria-label={alt} className={look} style={style} />;
  return (
    <img
      key={shown.url}
      src={shown.url}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={({ currentTarget }) => shown.animated && setFrame({ url: shown.url, image: currentTarget })}
      onError={() => setMissing((urls) => (urls.includes(shown.url) ? urls : [...urls, shown.url]))}
      className={look}
      style={shown.animated ? { ...style, visibility: "hidden" } : style}
    />
  );
}
