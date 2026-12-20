import { PlayerBadge, playerColour } from "@/components/player-badge";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import type { Trainer } from "../../shared/series";
import { Emblem, lateStop, type Place, type Stop } from "./badge-case";
import type { BadgeSet } from "./badge-sets";

const t = messages({
  en: {
    map: "Route",
    start: "Start",
    round: (n: number) => `League round ${n}`,
    roundShort: (n: number) => `Round ${n}`,
    snapshotsAt: (milestone: string) => `Snapshots at ${milestone}`,
  },
  es: {
    map: "Ruta",
    start: "Salida",
    round: (n: number) => `Ronda de liga ${n}`,
    roundShort: (n: number) => `Ronda ${n}`,
    snapshotsAt: (milestone: string) => `Capturas en ${milestone}`,
  },
});

type Node = number | "start" | "fork" | "join";

type Point = { x: number; y: number };

type Plan = { height: number; points: Map<Node, Point>; roads: [Node, Node][] };

type Course = { before: Node[]; pair: [number, number] | null; after: Node[] };

const COLUMNS = [12.8, 37.6, 62.4, 87.2] as const;

const ROW = 128;

const PER_ROW = 2;

const STACK_ROW = 38;

type Crowd = (node: Node) => number;

const above = (crowd: Crowd, node: Node, free: number) => Math.max(0, crowd(node) - free) * STACK_ROW;

function courseOf(stops: Stop[], late: number, start: boolean): Course {
  const all: Node[] = [...(start ? (["start"] as const) : []), ...stops.keys()];
  if (late === -1) return { before: all, pair: null, after: [] };
  const at = all.indexOf(late);
  return { before: all.slice(0, at), pair: [late, late + 1], after: all.slice(at + 2) };
}

function chain(nodes: Node[]): [Node, Node][] {
  return nodes.slice(1).map((node, index) => [nodes[index]!, node]);
}

function widePlan({ before, pair, after }: Course, crowd: Crowd): Plan {
  const points = new Map<Node, Point>();
  const width = before.length + after.length + (pair ? 2 : 0);
  const middle = 178;
  let used = 0;
  const next = () => ((used++ + 0.5) / width) * 100;
  const settle = (height: number, roads: Plan["roads"]): Plan => {
    const highest = Math.min(...[...points].map(([node, { y }]) => y - (typeof node === "number" ? 26 : 4) - crowd(node) * STACK_ROW));
    const down = Math.max(0, 12 - highest);
    for (const point of points.values()) point.y += down;
    return { height: height + down, points, roads };
  };
  before.forEach((node, index) => points.set(node, { x: next(), y: (index % 2 === 0 ? 150 : 206) - (pair ? 0 : 52) }));
  if (!pair) return settle(262, chain(before));
  const x = next();
  points.set(pair[0], { x, y: 92 });
  const lower = above(crowd, pair[1], 2);
  points.set(pair[1], { x, y: 264 + lower });
  points.set("join", { x: next(), y: middle });
  for (const node of after) points.set(node, { x: next(), y: middle });
  const last = before.at(-1);
  return settle(350 + lower, [...chain(before), ...pair.flatMap((node): [Node, Node][] => [...(last === undefined ? [] : [[last, node] as [Node, Node]]), [node, "join"]]), ...chain(["join", ...after])]);
}

function narrowPlan({ before, pair, after }: Course, crowd: Crowd): Plan {
  const points = new Map<Node, Point>();
  let y = 72;
  let leftward = false;
  const column = (index: number) => COLUMNS[leftward ? 3 - index : index]!;
  const rows = (nodes: Node[], toEdge: boolean) => {
    for (let from = 0; from < nodes.length; from += 4) {
      const row = nodes.slice(from, from + 4);
      const spread = toEdge && row.length < 4;
      const [first, last] = [column(0), column(3)];
      y += Math.max(...row.map((node) => above(crowd, node, 1)));
      row.forEach((node, index) => points.set(node, { x: spread ? (row.length === 1 ? last : first + ((last - first) * index) / (row.length - 1)) : column(index), y }));
      leftward = !leftward;
      y += ROW;
    }
  };
  rows(before, pair !== null);
  if (!pair) return { height: y - ROW + 92, points, roads: chain(before) };
  const [beside, ...rest] = after;
  y += 36 + Math.max(...[pair[0], "join" as const, ...(beside === undefined ? [] : [beside])].map((node) => above(crowd, node, 1)));
  const lower = above(crowd, pair[1], 1);
  points.set("fork", { x: column(0), y });
  points.set(pair[0], { x: column(1), y: y - 60 });
  points.set(pair[1], { x: column(1), y: y + 66 + lower });
  points.set("join", { x: column(2), y });
  if (beside !== undefined) points.set(beside, { x: column(3), y });
  leftward = !leftward;
  y += ROW + 12 + lower;
  rows(rest, false);
  const last = before.at(-1);
  return {
    height: (rest.length > 0 ? y - ROW : y - ROW - 12 + 66) + 92,
    points,
    roads: [...chain(before), ...(last === undefined ? [] : [[last, "fork"] as [Node, Node]]), ...pair.flatMap((node): [Node, Node][] => [["fork", node], [node, "join"]]), ...chain(["join", ...after])],
  };
}

function roadPath({ points, roads }: Plan): string {
  return roads
    .map(([from, to]) => {
      const a = points.get(from)!;
      const b = points.get(to)!;
      return a.x === b.x || a.y === b.y ? `M${a.x} ${a.y}L${b.x} ${b.y}` : `M${a.x} ${a.y}H${(a.x + b.x) / 2}V${b.y}H${b.x}`;
    })
    .join("");
}

export type Traveller = { trainer: Trainer; place: Place };

function nodeOf({ here, reached }: Place, late: number): Node {
  if (here === -1) return "start";
  return late !== -1 && here === late + 1 && reached.has(late) ? "join" : here;
}

type Props = {
  stops: Stop[];
  set: BadgeSet | null;
  travellers: Traveller[];
  followed: Traveller | null;
  me: string | null;
  milestone: string | null;
  onPick?: (milestone: string) => void;
};

export function RouteMap(props: Props) {
  const late = lateStop(props.set, props.stops);
  const course = courseOf(props.stops, late, props.travellers.some(({ place }) => place.here === -1));
  const crowd: Crowd = (node) => Math.ceil(props.travellers.filter(({ place }) => nodeOf(place, late) === node).length / PER_ROW);
  return (
    <div role="group" aria-label={t.map} className="overflow-hidden rounded-2xl border-3 bg-pc [background-image:repeating-conic-gradient(var(--pc-check)_0_25%,transparent_0_50%)] [background-size:56px_56px]">
      <Course {...props} late={late} plan={narrowPlan(course, crowd)} className="lg:hidden" />
      <Course {...props} late={late} plan={widePlan(course, crowd)} className="hidden lg:block" />
    </div>
  );
}

function Course({ stops, set, travellers, followed, me, milestone, onPick, late, plan, className }: Props & { late: number; plan: Plan; className: string }) {
  const at = ({ x, y }: Point) => ({ left: `${x}%`, top: y });
  const walked = (node: Node) => {
    if (!followed) return false;
    const { reached } = followed.place;
    if (node === "start") return true;
    if (node === "fork") return reached.has(late) || reached.has(late + 1);
    if (node === "join") return reached.has(late) && reached.has(late + 1);
    return reached.has(node);
  };
  const trail = !followed || followed.trainer.id === me ? "var(--yellow)" : `var(--player-${playerColour(followed.trainer.name) + 1})`;
  const everywhere = roadPath(plan);
  const done = roadPath({ ...plan, roads: plan.roads.filter(([from, to]) => walked(from) && walked(to)) });
  const road = { vectorEffect: "non-scaling-stroke", strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
  const lateRound = late === -1 ? 0 : stops[late + 1]!.round;

  return (
    <div className={cn("relative", className)} style={{ height: plan.height }}>
      <svg aria-hidden="true" viewBox={`0 0 100 ${plan.height}`} preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path d={everywhere} {...road} stroke="var(--ink)" strokeWidth={22} />
        <path d={everywhere} {...road} stroke="var(--subtle)" strokeWidth={12} />
        <path d={done} {...road} stroke={trail} strokeWidth={12} />
      </svg>
      {stops.map((stop, index) => {
        const point = plan.points.get(index)!;
        const picked = stop.name === milestone;
        const tile = cn("grid size-13 place-items-center rounded-xl border-3 bg-ink lg:size-14", picked ? "border-primary ring-3 ring-primary/50" : "border-cell-hi");
        const border = !picked && walked(index) ? { borderColor: trail } : undefined;
        const emblem = <Emblem stop={stop} set={set} reached={!onPick || travellers.some(({ place }) => place.reached.has(index))} />;
        const round = index === late + 1 && late !== -1 ? 0 : stop.round;
        return (
          <div key={stop.name} className="absolute flex w-21 -translate-x-1/2 -translate-y-6.5 flex-col items-center gap-1 lg:-translate-y-7" style={at(point)}>
            {onPick ? (
              <button type="button" aria-pressed={picked} aria-label={t.snapshotsAt(stop.name)} title={t.snapshotsAt(stop.name)} onClick={() => onPick(stop.name)} style={border} className={cn(tile, "cursor-pointer outline-none hover:border-primary! focus-visible:ring-3 focus-visible:ring-ring/50")}>
                {emblem}
              </button>
            ) : (
              <span className={tile}>{emblem}</span>
            )}
            <span className="rounded-sm bg-ink px-1.5 pb-0.5 text-center font-heading text-lg leading-[0.9] text-balance text-foreground">{stop.name}</span>
            {round > 0 && <RoundTag round={round} />}
          </div>
        );
      })}
      {plan.points.has("start") && (
        <span className="absolute -translate-x-1/2 translate-y-4 rounded-sm bg-ink px-1.5 pb-0.5 font-heading text-lg leading-none" style={at(plan.points.get("start")!)}>
          {t.start}
        </span>
      )}
      {lateRound > 0 && (
        <span className="absolute flex -translate-x-1/2 translate-y-3.5" style={at(plan.points.get("join")!)}>
          <RoundTag round={lateRound} />
        </span>
      )}
      {[...plan.points].map(([node, point]) => {
        const here = travellers.filter(({ place }) => nodeOf(place, late) === node).toSorted((a, b) => Number(a.trainer.id === me) - Number(b.trainer.id === me));
        if (here.length === 0) return null;
        return (
          <span
            key={node}
            className={cn("pointer-events-none absolute z-1 flex w-18 -translate-x-1/2 flex-wrap-reverse justify-center gap-1.5", typeof node === "number" ? "-translate-y-[calc(100%+1.5rem)] lg:-translate-y-[calc(100%+1.625rem)]" : "-translate-y-[calc(100%+0.25rem)]")}
            style={at(point)}
          >
            {here.map(({ trainer }) => (
              <span key={trainer.id} className={cn("pointer-events-auto", trainer.id === me && "animate-track-bob motion-reduce:animate-none")}>
                <PlayerBadge name={trainer.name} colour={playerColour(trainer.name)} size="xs" />
              </span>
            ))}
          </span>
        );
      })}
    </div>
  );
}

function RoundTag({ round }: { round: number }) {
  return (
    <span className="rounded-sm bg-round px-1 font-heading text-base leading-4.5 whitespace-nowrap text-white">
      <span className="max-lg:sr-only">{t.round(round)}</span>
      <span aria-hidden="true" className="lg:hidden">
        {t.roundShort(round)}
      </span>
    </span>
  );
}
