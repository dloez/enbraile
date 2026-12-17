import type { CSSProperties } from "react";
import type { FeedKind } from "../../shared/feed";
import { cn } from "@/lib/utils";

export type FeedScene = "day" | "grave" | "dusk" | "gym" | "mega" | "black";

const BANDS: Record<FeedScene, number[]> = {
  day: [3, 2, 2, 2],
  grave: [3, 2, 2, 2],
  dusk: [3, 2, 2, 2],
  gym: [3, 2, 2, 2],
  mega: [3, 2, 2, 2],
  black: [3, 2, 2],
};

type Paths = { d: string; fill: string }[];

const BALL_OUT =
  "M4 0h4v1H4zM2 1h2v1H2zM8 1h2v1H8zM1 2h1v1H1zM10 2h1v1H10zM1 3h1v1H1zM10 3h1v1H10zM0 4h1v1H0zM5 4h2v1H5zM11 4h1v1H11zM0 5h5v1H0zM7 5h5v1H7zM0 6h1v1H0zM4 6h1v1H4zM7 6h1v1H7zM11 6h1v1H11zM0 7h1v1H0zM5 7h2v1H5zM11 7h1v1H11zM1 8h1v1H1zM10 8h1v1H10zM1 9h1v1H1zM10 9h1v1H10zM2 10h2v1H2zM8 10h2v1H8zM4 11h4v1H4z";
const BALL_RED = "M4 1h4v1H4zM2 2h1v1H2zM4 2h6v1H4zM2 3h8v1H2zM1 4h4v1H1zM7 4h4v1H7z";
const BALL_WHITE = "M3 2h1v1H3zM5 5h2v1H5zM1 6h3v1H1zM5 6h2v1H5zM8 6h3v1H8zM1 7h4v1H1zM7 7h4v1H7zM2 8h8v1H2zM2 9h8v1H2zM4 10h4v1H4z";

export const BALL: Paths = [
  { d: BALL_OUT, fill: "var(--pixel-rim)" },
  { d: BALL_RED, fill: "var(--pixel-red)" },
  { d: BALL_WHITE, fill: "var(--white)" },
];

const GRAVE = "M4 1h4v1H4zM3 2h6v1H3zM2 3h8v7H2zM1 10h10v1H1z";
const CROSS = "M5 4h2v5H5zM4 5h4v1H4z";
const STAR = "M5 0h2v12H5zM0 5h12v2H0zM4 3h4v6H4zM3 4h6v4H3z";
const NONE_FRAME = "M1 1h10v1H1zM1 10h10v1H1zM1 2h1v8H1zM10 2h1v8H10z";
const NONE_X = "M3 3h1v1H3zM4 4h1v1H4zM5 5h2v2H5zM7 4h1v1H7zM8 3h1v1H8zM4 7h1v1H4zM3 8h1v1H3zM7 7h1v1H7zM8 8h1v1H8z";

export const GIFT: Paths = [
  { d: "M1 4h10v3H1zM2 7h8v4H2z", fill: "var(--pixel-red)" },
  { d: "M5 4h2v7H5zM2 1h3v1H2zM7 1h3v1H7zM1 2h2v1H1zM9 2h2v1H9zM2 3h8v1H2zM4 2h1v1H4zM7 2h1v1H7z", fill: "var(--yellow)" },
];

export const KIND_ICON: Record<FeedKind, Paths> = {
  capture: BALL,
  death: [
    { d: GRAVE, fill: "var(--destructive)" },
    { d: CROSS, fill: "var(--ink)" },
  ],
  shiny: [
    { d: STAR, fill: "var(--yellow)" },
    { d: "M5 5h2v2H5z", fill: "var(--white)" },
  ],
  gym: [
    { d: "M3 1h6v1H3zM2 2h8v1H2zM1 3h10v6H1zM2 9h8v1H2zM3 10h6v1H3z", fill: "var(--cyan)" },
    { d: "M4 3h4v1H4zM3 4h6v4H3zM4 8h4v1H4z", fill: "var(--yellow)" },
  ],
  mega: [
    { d: "M4 1h4v1H4zM2 2h8v1H2zM1 3h10v6H1zM2 9h8v1H2zM4 10h4v1H4z", fill: "var(--stat-down)" },
    { d: "M4 3h4v1H4zM3 4h2v4H3zM7 4h2v1H7zM5 7h4v1H5z", fill: "var(--try)" },
  ],
  blackout: [
    { d: NONE_FRAME, fill: "var(--muted-foreground)" },
    { d: NONE_X, fill: "var(--muted-foreground)" },
  ],
  wipe: [
    { d: NONE_FRAME, fill: "var(--destructive)" },
    { d: NONE_X, fill: "var(--destructive)" },
  ],
  revive: [{ d: "M4 1h4v3h3v4H8v3H4V8H1V4h3z", fill: "var(--green)" }],
  giftItem: GIFT,
  giftPokemon: GIFT,
  unfinished: [{ d: "M5 0h2v6H5zM3 2h1v1H3zM8 2h1v1H8zM2 3h1v1H2zM9 3h1v1H9zM1 4h1v4H1zM10 4h1v4H10zM2 8h1v1H2zM9 8h1v1H9zM3 9h1v1H3zM8 9h1v1H8zM4 10h4v1H4z", fill: "var(--subtle)" }],
  reset: [{ d: "M4 1h4v1H4zM2 2h3v1H2zM7 2h3v1H7zM1 3h2v2H1zM9 3h2v1H9zM1 5h1v2H1zM1 7h2v2H1zM9 8h2v1H9zM2 9h3v1H2zM7 9h3v1H7zM4 10h4v1H4zM8 4h4v1H8zM11 1h1v3H11z", fill: "var(--primary)" }],
  credits: [
    { d: "M2 1h1v10H2z", fill: "var(--white)" },
    { d: "M3 1h6v5H3zM9 2h1v3H9z", fill: "var(--yellow)" },
  ],
  tournamentPc: [{ d: "M3 1h6v5H3zM1 2h2v1H1zM9 2h2v1H9zM1 3h1v2H1zM10 3h1v2H10zM2 5h1v1H2zM9 5h1v1H9zM4 6h4v1H4zM5 7h2v2H5zM3 9h6v2H3z", fill: "var(--yellow)" }],
};

export function Pixel({ paths, size, view = 12, className, style }: { paths: Paths; size?: number | string; view?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox={`0 0 ${view} ${view}`} shapeRendering="crispEdges" aria-hidden="true" className={className} style={style}>
      {paths.map((p) => (
        <path key={p.d + p.fill} d={p.d} fill={p.fill} />
      ))}
    </svg>
  );
}

export function GraveIcon({ className }: { className?: string }) {
  return <Pixel paths={KIND_ICON.death} className={className} />;
}

export function StarIcon({ className, fill = "var(--yellow)" }: { className?: string; fill?: string }) {
  return <Pixel paths={[{ d: STAR, fill }]} className={className} />;
}

export function EmptyMark({ className }: { className?: string }) {
  return (
    <Pixel
      className={className}
      paths={[
        {
          d: "M4 0h4v1H4zM2 1h2v1H2zM8 1h2v1H8zM1 2h1v2H1zM10 2h1v2H10zM0 4h1v4H0zM11 4h1v4H11zM1 8h1v2H1zM10 8h1v2H10zM2 10h2v1H2zM8 10h2v1H8zM4 11h4v1H4zM1 5h4v1H1zM7 5h4v1H7zM5 4h2v1H5zM5 7h2v1H5zM4 6h1v1H4zM7 6h1v1H7z",
          fill: "var(--cell-hi)",
        },
      ]}
    />
  );
}

export function NoneMark({ className }: { className?: string }) {
  return (
    <Pixel
      className={className}
      paths={[
        { d: NONE_FRAME, fill: "var(--cell-hi)" },
        { d: NONE_X, fill: "var(--cell-hi)" },
      ]}
    />
  );
}

export function BadgeArt({ className }: { className?: string }) {
  return (
    <Pixel
      className={className}
      paths={[
        { d: "M3 0h6v1H3zM1 1h10v2H1zM0 3h12v6H0zM1 9h10v2H1zM3 11h6v1H3z", fill: "var(--ink)" },
        { d: "M3 1h6v1H3zM2 2h8v1H2zM1 3h10v6H1zM2 9h8v1H2zM3 10h6v1H3z", fill: "var(--cyan)" },
        { d: "M4 3h4v1H4zM3 4h6v4H3zM4 8h4v1H4z", fill: "var(--yellow)" },
        { d: "M5 5h2v2H5z", fill: "var(--cat-physical)" },
        { d: "M3 2h2v1H3zM2 3h1v2H2z", fill: "var(--white)" },
      ]}
    />
  );
}

export function MegaGlow({ className }: { className?: string }) {
  return (
    <Pixel
      view={24}
      className={className}
      paths={[
        {
          d: "M9 0h6v1H9zM6 1h12v1H6zM5 2h14v1H5zM4 3h16v1H4zM3 4h18v1H3zM2 5h20v1H2zM1 6h22v4H1zM0 9h24v6H0zM1 15h22v3H1zM2 18h20v1H2zM3 19h18v1H3zM4 20h16v1H4zM5 21h14v1H5zM6 22h12v1H6zM9 23h6v1H9z",
          fill: "var(--feed-mega-3)",
        },
        {
          d: "M9 3h6v1H9zM7 4h10v1H7zM6 5h12v1H6zM5 6h14v1H5zM4 7h16v2H4zM3 9h18v6H3zM4 15h16v2H4zM5 17h14v1H5zM6 18h12v1H6zM7 19h10v1H7zM9 20h6v1H9z",
          fill: "var(--feed-mega-4)",
        },
        {
          d: "M10 6h4v1H10zM8 7h8v1H8zM7 8h10v2H7zM6 10h12v4H6zM7 14h10v2H7zM8 16h8v1H8zM10 17h4v1H10z",
          fill: "var(--feed-mega-glow)",
        },
      ]}
    />
  );
}

const SPARK_SPOTS: [string, string, number, number, number][] = [
  ["8%", "14%", 10, 0.9, 0],
  ["20%", "58%", 15, 1.3, 0.4],
  ["32%", "12%", 10, 1.1, 0.8],
  ["66%", "22%", 10, 1.5, 0.2],
  ["76%", "54%", 15, 1, 0.6],
  ["88%", "30%", 10, 1.4, 1],
  ["93%", "10%", 10, 1.2, 0.3],
];

export function Sparks({ count = 7, fill }: { count?: number; fill: string }) {
  return SPARK_SPOTS.slice(0, count).map(([x, y, s, t, dl]) => (
    <Pixel
      key={x + y}
      view={5}
      size={s}
      className="absolute"
      style={{ left: x, top: y, animation: `feed-spark ${t}s steps(2) ${dl}s infinite alternate` }}
      paths={[
        { d: "M2 0h1v5H2zM0 2h5v1H0z", fill },
        { d: "M2 2h1v1H2z", fill: "var(--white)" },
      ]}
    />
  ));
}

const HALO_SPOTS: [string, string, number, number][] = [
  ["2%", "14%", 21, 0],
  ["78%", "6%", 28, 0.25],
  ["88%", "52%", 21, 0.5],
  ["-4%", "58%", 28, 0.75],
  ["40%", "-6%", 21, 1],
  ["60%", "76%", 21, 1.25],
];

export function Halo() {
  return HALO_SPOTS.map(([x, y, s, dl]) => (
    <Pixel
      key={x + y}
      view={7}
      size={s}
      className="absolute z-2"
      style={{ left: x, top: y, animation: `feed-pop 1.6s steps(3) ${dl}s infinite` }}
      paths={[
        { d: "M3 0h1v7H3zM0 3h7v1H0zM2 2h3v3H2z", fill: "var(--yellow)" },
        { d: "M3 2h1v3H3zM2 3h3v1H2z", fill: "var(--white)" },
      ]}
    />
  ));
}

const STONES: [string, number, number, number][] = [
  ["6%", 12, 30, 34],
  ["18%", 8, 22, 26],
  ["72%", 10, 26, 30],
  ["86%", 14, 34, 38],
  ["94%", 6, 20, 24],
];

function Graves() {
  return STONES.map(([x, b, w, h]) => (
    <svg key={x} aria-hidden="true" width={w} height={h} viewBox="0 0 9 10" shapeRendering="crispEdges" className="absolute" style={{ left: x, bottom: b }}>
      <path d="M3 0h3v1H3zM2 1h5v1H2zM1 2h7v8H1z" fill="var(--feed-stone)" />
      <path d="M4 3h1v4H4zM3 4h3v1H3z" fill="var(--feed-grave-2)" />
    </svg>
  ));
}

export function Backdrop({ scene, sparks }: { scene: FeedScene; sparks?: string }) {
  return (
    <>
      <span aria-hidden="true" className="absolute inset-0 flex flex-col">
        {BANDS[scene].map((flex, i) => (
          <span key={i} style={{ flex, background: `var(--feed-${scene}-${i + 1})` }} />
        ))}
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[34%] border-t-4"
        style={{ background: `var(--feed-${scene}-ground)`, borderColor: `var(--feed-${scene}-edge)` }}
      />
      {sparks && <Sparks count={4} fill={sparks} />}
      {scene === "grave" && <Graves />}
    </>
  );
}

export function sceneShadow(scene: FeedScene): string {
  return `0 5px 0 var(--feed-${scene}-shadow)`;
}

export function Kicker({ className, children }: { className: string; children: string }) {
  return <span className={cn("rounded-md border-3 border-ink px-2.5 pt-px pb-0.5 font-heading text-xl leading-[1.1] text-ink", className)}>{children}</span>;
}
