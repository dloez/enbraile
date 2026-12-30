import type { CSSProperties } from "react";
import type { FeedKind } from "../../shared/feed";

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
  giftEgg: GIFT,
  received: GIFT,
  unfinished: [{ d: "M5 0h2v6H5zM3 2h1v1H3zM8 2h1v1H8zM2 3h1v1H2zM9 3h1v1H9zM1 4h1v4H1zM10 4h1v4H10zM2 8h1v1H2zM9 8h1v1H9zM3 9h1v1H3zM8 9h1v1H8zM4 10h4v1H4z", fill: "var(--subtle)" }],
  reset: [{ d: "M4 1h4v1H4zM2 2h3v1H2zM7 2h3v1H7zM1 3h2v2H1zM9 3h2v1H9zM1 5h1v2H1zM1 7h2v2H1zM9 8h2v1H9zM2 9h3v1H2zM7 9h3v1H7zM4 10h4v1H4zM8 4h4v1H8zM11 1h1v3H11z", fill: "var(--primary)" }],
  credits: [
    { d: "M2 1h1v10H2z", fill: "var(--white)" },
    { d: "M3 1h6v5H3zM9 2h1v3H9z", fill: "var(--yellow)" },
  ],
  evolution: [{ d: "M5 1h2v1H5zM4 2h4v1H4zM3 3h6v1H3zM2 4h8v1H2zM4 5h4v6H4z", fill: "var(--orange)" }],
  hatch: [
    { d: "M5 1h2v1H5zM4 2h4v1H4zM3 3h6v2H3zM2 5h8v4H2zM3 9h6v1H3zM4 10h4v1H4z", fill: "var(--white)" },
    { d: "M5 3h2v2H5zM3 6h2v2H3zM7 7h2v2H7z", fill: "var(--stat-down)" },
  ],
  choice: [
    { d: "M1 4h3v4H1zM8 4h3v4H8z", fill: "var(--muted-foreground)" },
    { d: "M4 2h4v8H4z", fill: "var(--coral)" },
  ],
  trade: [
    { d: "M7 1h1v1H7zM7 2h2v1H7zM1 3h9v1H1zM7 4h2v1H7zM7 5h1v1H7z", fill: "var(--muted-foreground)" },
    { d: "M4 6h1v1H4zM3 7h2v1H3zM2 8h9v1H2zM3 9h2v1H3zM4 10h1v1H4z", fill: "var(--player-7)" },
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
