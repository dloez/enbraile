import { Link } from "@tanstack/react-router";
import { type CSSProperties, useState } from "react";
import { Segmented } from "@/components/controls";
import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { Button } from "@/components/ui/button";
import { TournamentReveal } from "@/league/tournament-reveal";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { countWord, pointsText } from "@/lib/records";
import { messages } from "../../shared/i18n";
import { TOURNAMENT_MAX, type TournamentKind, type TournamentSlotView, tournamentProblem, tournamentShape, tournamentSlots, firstRound, type GroupRow, type LeagueTournament, type LeagueMode, type LeaguePage as League, leaguePage, MATCH_GAMES, played, winnerOf } from "../../shared/league";

const t = messages({
  en: {
    failed: "Something went wrong",
    first: "First round",
    triangular: "Losers' triangular",
    group: "Losers' group",
    final: "Final",
    semis: "Semifinals",
    semi: "Semifinal",
    quarters: "Quarterfinals",
    quarter: "Quarterfinal",
    roundOf: (n: number) => `Round of ${n}`,
    champion: "Champion",
    bracket: "Tournament bracket",
    tournament: "Tournament",
    toBeDecided: "To be decided",
    bo3: `Bo${MATCH_GAMES}`,
    seeds: (a: number, b: number) => `${a} vs ${b} · Bo${MATCH_GAMES}`,
    trainer: "Trainer",
    w: "W",
    games: "Games",
    mons: "Mons",
    teaserTitle: "The tournament is coming",
    whoEnters: "Who enters",
    enters: (name: string) => `${name} enters the tournament`,
    pts: (n: number) => `${pointsText(n)} ${n === 1 ? "pt" : "pts"}`,
    finished: "Finished the story",
    playing: "Still playing",
    submitted: "PC submitted",
    notSubmitted: "PC not submitted",
    submittedCount: (n: number, of: number) => `${n} of ${of} PCs submitted`,
    out: "Stays out",
    count: (n: number, ready: boolean) => (ready ? `${n} enter · first round` : n > TOURNAMENT_MAX ? `${n} enter · ${TOURNAMENT_MAX} at most` : `${n} enter · no bracket yet`),
    firstRound: "The tournament's first round",
    vs: "vs",
    start: "Start the tournament",
    open: "Open team building",
    building: "Team building",
    buildingNote: (n: number) => `Each entrant builds one team of ${countWord(n, "en")} from their Tournament snapshot. When an admin starts the tournament, every team locks as it stands and the matches open.`,
    scoredNote: (n: number, brought: number) =>
      `Each entrant builds one team of ${countWord(n, "en")} for the whole tournament from the PC they submit from the game. The tournament waits until every entrant has submitted theirs. They bring ${countWord(brought, "en")} to each game, with no bans. When an admin starts the tournament, every team locks as it stands and the matches open.`,
    locked: "Locked",
    stillBuilding: "Building",
    lockedCount: (n: number, of: number) => `${n} of ${of} locked`,
    confirmStart: "Start and lock every team",
    cancel: "Cancel team building",
    confirmCancel: "Cancel and delete every tournament team",
    mode: "Mode",
    modeLabel: "The tournament's mode",
    modes: { open: "Open", closed: "Closed" } satisfies Record<LeagueMode, string>,
    matchLabel: (a: string, b: string, score: string | null) => `${a} vs ${b}, ${score ?? "to play"}`,
  },
  es: {
    failed: "Algo ha fallado",
    first: "Primera ronda",
    triangular: "Triangular de perdedores",
    group: "Grupo de perdedores",
    final: "Final",
    semis: "Semifinales",
    semi: "Semifinal",
    quarters: "Cuartos de final",
    quarter: "Cuarto de final",
    roundOf: (n: number) => `Ronda de ${n}`,
    champion: "Campeón",
    bracket: "Cuadro del torneo",
    tournament: "Torneo",
    toBeDecided: "Por decidir",
    bo3: `Bo${MATCH_GAMES}`,
    seeds: (a: number, b: number) => `${a} contra ${b} · Bo${MATCH_GAMES}`,
    trainer: "Entrenador",
    w: "V",
    games: "Partidas",
    mons: "Pokémon",
    teaserTitle: "Se acerca el torneo",
    whoEnters: "Quién entra",
    enters: (name: string) => `${name} entra en el torneo`,
    pts: (n: number) => `${pointsText(n)} ${n === 1 ? "pt" : "pts"}`,
    finished: "Terminó la historia",
    playing: "Sigue jugando",
    submitted: "PC enviado",
    notSubmitted: "PC sin enviar",
    submittedCount: (n: number, of: number) => `${n} de ${of} PC enviados`,
    out: "Se queda fuera",
    count: (n: number, ready: boolean) => (ready ? `Entran ${n} · primera ronda` : n > TOURNAMENT_MAX ? `Entran ${n} · ${TOURNAMENT_MAX} como máximo` : `Entran ${n} · aún sin cuadro`),
    firstRound: "Primera ronda del torneo",
    vs: "vs",
    start: "Empezar el torneo",
    open: "Abrir la creación de equipos",
    building: "Creación de equipos",
    buildingNote: (n: number) => `Cada participante crea un equipo de ${countWord(n, "es")} con su instantánea de Torneo. Cuando un administrador empiece el torneo, todos los equipos se bloquean tal como estén y se abren los combates.`,
    scoredNote: (n: number, brought: number) =>
      `Cada participante crea un equipo de ${countWord(n, "es")} para todo el torneo con el PC que envía desde el juego. El torneo espera a que todos lo hayan enviado. Lleva ${countWord(brought, "es")} a cada partida, sin vetos. Cuando un administrador empiece el torneo, todos los equipos se bloquean tal como estén y se abren los combates.`,
    locked: "Bloqueado",
    stillBuilding: "Creando",
    lockedCount: (n: number, of: number) => `${n} de ${of} bloqueados`,
    confirmStart: "Empezar y bloquear todos los equipos",
    cancel: "Cancelar la creación de equipos",
    confirmCancel: "Cancelar y borrar todos los equipos del torneo",
    mode: "Modo",
    modeLabel: "Modo del torneo",
    modes: { open: "Abierto", closed: "Cerrado" } satisfies Record<LeagueMode, string>,
    matchLabel: (a: string, b: string, score: string | null) => `${a} contra ${b}, ${score ?? "por jugar"}`,
  },
});

export type Stage = { kind: TournamentKind; left: number | null; group: number };

export function stageName({ kind, left, group }: Stage, one = false): string {
  if (kind === "group") return group === 3 ? t.triangular : t.group;
  if (left === null) return t.first;
  if (left === 0) return t.final;
  if (left === 1) return one ? t.semi : t.semis;
  if (left === 2) return one ? t.quarter : t.quarters;
  return t.roundOf(2 ** (left + 1));
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

const MATCH = "/series/$number/league/matches/$id";

function emptyTournament(entrants: number): LeagueTournament {
  return {
    mode: "open",
    team: 0,
    brought: 0,
    state: "started",
    locked: [],
    submitted: null,
    seeds: Array.from({ length: entrants }, (_, at) => `seed-${at + 1}`),
    slots: tournamentSlots(entrants).map((slot) => ({
      key: slot.key,
      kind: slot.kind,
      left: slot.left,
      match: null,
      a: null,
      b: null,
      gamesA: null,
      gamesB: null,
      faintedA: null,
      faintedB: null,
      wonA: 0,
      wonB: 0,
    })),
    group: [],
    champion: null,
    at: "",
  };
}

function TournamentTeaser({ league, nameOf }: Named) {
  const size = [TOURNAMENT_MAX, 4, 2].find((n) => n <= league.standings.length) ?? 0;
  const tournament = size ? emptyTournament(size) : null;
  return (
    <section aria-labelledby="tournament-teaser" className="flex flex-col items-center gap-8 py-4 sm:gap-10 sm:py-6">
      <div className="flex flex-col items-center gap-3">
        <PixelIcon name="trophy" className="size-20 animate-track-bob text-yellow drop-shadow-[0_5px_0_var(--ink)] motion-reduce:animate-none sm:size-24" />
        <h2 id="tournament-teaser" className="m-0 text-center font-heading text-[2.75rem] leading-none font-normal sm:text-6xl">
          {t.teaserTitle}
        </h2>
      </div>
      {tournament && (
        <>
          <div className="hidden w-full overflow-x-auto pb-2 opacity-80 lg:block">
            <div className="mx-auto w-fit">
              <Bracket league={league} tournament={tournament} geometry={bracketGeometry(tournament)} nameOf={nameOf} />
            </div>
          </div>
          <div className="flex w-full flex-col gap-5 opacity-80 lg:hidden">
            <Flow league={league} tournament={tournament} nameOf={nameOf} />
          </div>
        </>
      )}
    </section>
  );
}

type Named = { league: League; nameOf: (id: string) => string };

export function TournamentView({ league, nameOf, onChange }: Named & { onChange: (league: League) => void }) {
  if (!league.tournament) {
    return league.admin ? (
      <TournamentStart league={league} nameOf={nameOf} onChange={onChange} />
    ) : (
      <TournamentTeaser league={league} nameOf={nameOf} />
    );
  }
  const tournament = league.tournament;
  const geometry = bracketGeometry(tournament);
  return (
    <>
      {tournament.state === "building" && <TournamentBuilding league={league} tournament={tournament} nameOf={nameOf} onChange={onChange} />}
      {tournament.state === "started" && (
        <div className="mb-4 flex justify-end">
          <TournamentReveal number={league.number} name={league.name} tournament={tournament} nameOf={nameOf} />
        </div>
      )}
      <div className="hidden overflow-x-auto pb-2 lg:block">
        <div className="mx-auto w-fit">
          <Bracket league={league} tournament={tournament} geometry={geometry} nameOf={nameOf} />
        </div>
      </div>
      <div className="flex flex-col gap-5 lg:hidden">
        <Flow league={league} tournament={tournament} nameOf={nameOf} />
      </div>
    </>
  );
}

function openSlot(tournament: LeagueTournament): TournamentSlotView | undefined {
  return tournament.slots.find((slot) => !(slot.a && slot.b && slot.gamesA !== null));
}

function stageKey(slot: TournamentSlotView): string {
  return slot.kind === "bracket" ? `b${slot.left}` : slot.kind;
}

export function tournamentStatus(tournament: LeagueTournament): string {
  if (tournament.state === "building") return t.building;
  const group = tournamentShape(tournament.seeds.length).half;
  const open = openSlot(tournament);
  if (tournament.champion || !open) return t.champion;
  return stageName({ kind: open.kind, left: open.left, group });
}

export function tournamentNow(tournament: LeagueTournament): { stage: string; slots: TournamentSlotView[] } {
  const at = openSlot(tournament) ?? tournament.slots.at(-1)!;
  const key = stageKey(at);
  return {
    stage: tournament.state === "building" ? t.building : stageName({ kind: at.kind, left: at.left, group: tournamentShape(tournament.seeds.length).half }),
    slots: tournament.slots.filter((slot) => stageKey(slot) === key),
  };
}

export function seedOf(tournament: LeagueTournament, player: string | null): number | null {
  if (!player) return null;
  const at = tournament.seeds.indexOf(player);
  return at < 0 ? null : at + 1;
}

function tagOf(tournament: LeagueTournament, slot: TournamentSlotView): string {
  if (slot.kind === "first") {
    const a = seedOf(tournament, slot.a);
    const b = seedOf(tournament, slot.b);
    if (a !== null && b !== null) return t.seeds(a, b);
  }
  return t.bo3;
}

function resultOf(slot: TournamentSlotView) {
  return slot.a && slot.b ? { a: slot.a, b: slot.b, gamesA: slot.gamesA, gamesB: slot.gamesB, faintedA: slot.faintedA, faintedB: slot.faintedB } : null;
}

const matchRow = "outline-none hover:border-primary hover:bg-row-hi focus-visible:ring-3 focus-visible:ring-ring/50";

type Placed = { className?: string; style?: CSSProperties };

function MatchCard({ league, tournament, slot, nameOf, className, style }: Named & Placed & { tournament: LeagueTournament; slot: TournamentSlotView }) {
  const result = resultOf(slot);
  const winner = result ? winnerOf(result) : null;
  const score = result && played(result) ? `${result.gamesA}–${result.gamesB}` : null;
  const sides = [
    { id: slot.a, games: slot.gamesA },
    { id: slot.b, games: slot.gamesB },
  ];
  const body = (
    <>
      <span className="flex min-h-7 items-center bg-box px-3 font-heading text-base text-muted-foreground sm:min-h-7.5 sm:text-[1.0625rem]">{tagOf(tournament, slot)}</span>
      {sides.map((side, index) => {
        const name = side.id ? nameOf(side.id) : t.toBeDecided;
        const won = winner !== null && winner === side.id;
        return (
          <span
            key={index}
            className={cn("flex min-h-11.5 items-center gap-2.5 border-t-2 border-cell px-3 sm:min-h-12.5", winner !== null && !won && "opacity-50")}
          >
            <span className="w-4 font-heading text-[1.0625rem] text-faint sm:w-4.5 sm:text-lg">{seedOf(tournament, side.id) ?? ""}</span>
            {side.id ? (
              <PlayerBadge name={name} colour={playerColour(name)} size="xs" />
            ) : (
              <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-[7px] border-3 border-cell-hi bg-cell font-heading text-lg text-faint">
                ?
              </span>
            )}
            <span className={cn("min-w-0 flex-1 truncate font-heading text-[1.4375rem] sm:text-2xl", won ? "text-yellow" : side.id ? "text-foreground" : "text-faint")}>{name}</span>
            <span className={cn("font-heading text-[1.625rem] sm:text-[1.75rem]", won ? "text-yellow" : "text-foreground")}>{side.games ?? ""}</span>
          </span>
        );
      })}
    </>
  );
  const frame = cn("flex flex-col overflow-hidden rounded-[14px] border-3 bg-card text-foreground", className);
  if (!slot.match || !slot.a || !slot.b)
    return (
      <div className={frame} style={style}>
        {body}
      </div>
    );
  return (
    <Link
      to={MATCH}
      style={style}
      params={{ number: String(league.number), id: slot.match }}
      aria-label={t.matchLabel(nameOf(slot.a), nameOf(slot.b), score)}
      className={cn(frame, matchRow)}
    >
      {body}
    </Link>
  );
}

function signed(n: number): string {
  return n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0";
}

function GroupBox({ league, tournament, nameOf, className, style, titled = false }: Named & Placed & { tournament: LeagueTournament; titled?: boolean }) {
  const group = tournamentShape(tournament.seeds.length).half;
  const losers: GroupRow[] = tournament.group;
  const matches = tournament.slots.filter((slot) => slot.kind === "group" && slot.a && slot.b);
  return (
    <section aria-label={stageName({ kind: "group", left: null, group })} className={cn("flex flex-col overflow-hidden rounded-[14px] border-3 bg-card", className)} style={style}>
      {titled && (
        <div className="flex min-h-11 flex-col justify-center bg-box px-3.5 py-1">
          <h2 className="m-0 font-heading text-2xl font-normal">{stageName({ kind: "group", left: null, group })}</h2>
        </div>
      )}
      <div
        className={cn(
          "grid min-h-8 grid-cols-[minmax(0,1fr)_44px_60px_60px] items-center px-3 font-heading text-[1.0625rem] text-muted-foreground lg:grid-cols-[minmax(0,1fr)_44px_56px_56px]",
          titled ? "border-t-2 border-cell" : "bg-box",
        )}
      >
        <span>{t.trainer}</span>
        <span className="text-center">{t.w}</span>
        <span className="text-center">{t.games}</span>
        <span className="text-center">{t.mons}</span>
      </div>
      {losers.length === 0 && (
        <span className="border-t-2 border-cell px-3 py-2.5 font-heading text-xl text-faint">{t.toBeDecided}</span>
      )}
      {losers.map((row, index) => {
        const name = nameOf(row.player);
        const lead = row.through || (index === 0 && row.wins > 0 && !tournament.group.some((r) => r.through));
        return (
          <div
            key={row.player}
            className={cn("grid min-h-11.5 grid-cols-[minmax(0,1fr)_44px_60px_60px] items-center border-t-2 border-cell px-3 lg:grid-cols-[minmax(0,1fr)_44px_56px_56px]", row.through && "bg-green/8")}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <PlayerBadge name={name} colour={playerColour(name)} size="cell" />
              <span className={cn("truncate font-heading text-[1.4375rem]", lead ? "text-yellow" : "text-foreground")}>{name}</span>
            </span>
            <span className="text-center font-heading text-[1.4375rem]">{row.wins}</span>
            <span className="flex justify-center">
              <span
                className={cn(
                  "min-w-9 rounded-md border-2 px-1.5 text-center font-heading text-[1.3125rem] sm:text-[1.375rem]",
                  row.through ? "border-mult-2" : "border-transparent",
                  row.gameDiff > 0 ? "text-green" : row.gameDiff < 0 ? "text-coral" : "text-subtle",
                )}
              >
                {signed(row.gameDiff)}
              </span>
            </span>
            <span className="text-center font-heading text-[1.3125rem] text-subtle sm:text-[1.375rem]">{signed(row.monDiff)}</span>
          </div>
        );
      })}
      {matches.map((slot) => {
        const result = resultOf(slot)!;
        const winner = winnerOf(result);
        const score = played(result) ? `${result.gamesA}–${result.gamesB}` : null;
        return slot.match ? (
          <Link
            key={slot.key}
            to={MATCH}
            params={{ number: String(league.number), id: slot.match }}
            aria-label={t.matchLabel(nameOf(result.a), nameOf(result.b), score)}
            className="grid min-h-9 grid-cols-[minmax(0,1fr)_64px_minmax(0,1fr)] items-center border-t-2 border-cell px-3 font-heading text-[1.3125rem] text-foreground outline-none hover:bg-row-hi focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className={cn("truncate", winner === null ? "text-foreground" : winner === result.a ? "text-yellow" : "text-muted-foreground")}>{nameOf(result.a)}</span>
            <span className={cn("text-center", score ? "text-white" : "text-faint")}>{score ?? "–"}</span>
            <span className={cn("truncate text-right", winner === null ? "text-foreground" : winner === result.b ? "text-yellow" : "text-muted-foreground")}>
              {nameOf(result.b)}
            </span>
          </Link>
        ) : null;
      })}
    </section>
  );
}

function ChampionBox({ tournament, nameOf, className, style }: Placed & { tournament: LeagueTournament; nameOf: (id: string) => string }) {
  return (
    <div className={cn("flex items-center justify-center gap-2 rounded-[14px] border-3 border-trophy-rim bg-trophy p-3", className)} style={style}>
      <PixelIcon name="trophy" className="size-11 text-yellow lg:size-14" />
      <span className="flex flex-col items-center leading-[1.05]">
        <span className="font-heading text-[1.75rem] text-yellow lg:text-[1.625rem]">{t.champion}</span>
        {tournament.champion && <span className="font-heading text-2xl text-foreground">{nameOf(tournament.champion)}</span>}
      </span>
    </div>
  );
}

function Flow({ league, tournament, nameOf }: Named & { tournament: LeagueTournament }) {
  const group = tournamentShape(tournament.seeds.length).half;
  const stages: { key: string; stage: Stage; slots: TournamentSlotView[] }[] = [];
  for (const slot of tournament.slots) {
    const key = stageKey(slot);
    const held = stages.find((s) => s.key === key);
    if (held) held.slots.push(slot);
    else stages.push({ key, stage: { kind: slot.kind, left: slot.left, group }, slots: [slot] });
  }
  return (
    <>
      {stages.map(({ key, stage, slots }) => (
        <section key={key} aria-label={stageName(stage)} className="flex flex-col gap-2">
          <h2 className="m-0 px-1 font-heading text-[1.625rem] font-normal text-subtle">{stageName(stage)}</h2>
          {stage.kind === "group" ? (
            <GroupBox league={league} tournament={tournament} nameOf={nameOf} />
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {slots.map((slot) => (
                <MatchCard key={slot.key} league={league} tournament={tournament} slot={slot} nameOf={nameOf} />
              ))}
            </div>
          )}
          {stage.kind !== "group" && stage.left === 0 && <ChampionBox tournament={tournament} nameOf={nameOf} className="min-h-21" />}
        </section>
      ))}
    </>
  );
}

const BOX_W = 250;
const BOX_H = 140;
const TOP = 56;
const STEP = 180;
const HALF_GAP = 40;
const GROUP_X = 280;
const GROUP_W = 300;
const GROUP_HEAD = 44 + 32;
const GROUP_ROW = 46;
const GROUP_MATCH = 36;
const COLUMN = 290;
const FIRST_BEND = 30;
const BEND = 20;
const GROUP_LINE = 22;
const CHAMPION_W = 150;

type Box = { slot: TournamentSlotView; x: number; y: number };

type Geometry = {
  width: number;
  height: number;
  boxes: Box[];
  heads: { x: number; title: string }[];
  group: { x: number; y: number } | null;
  lines: string;
  open: string;
  champion: { x: number; y: number };
};

function leafKeys(entrants: number): (string | null)[] {
  const { rounds } = tournamentShape(entrants);
  if (rounds === 0) return ["f1"];
  return tournamentSlots(entrants)
    .filter((slot) => slot.kind === "bracket" && slot.left === rounds - 1)
    .flatMap((slot) => [slot.a, slot.b].map((feed) => ("winner" in feed ? feed.winner : null)));
}

function bracketGeometry(tournament: LeagueTournament): Geometry {
  const { half, plain, rounds } = tournamentShape(tournament.seeds.length);
  const keys = leafKeys(tournament.seeds.length);
  const fromGroup = keys.flatMap((key, at) => (key === null ? [at] : []));
  const leafY = (at: number) => TOP + at * STEP + (keys.length > 1 && at >= keys.length / 2 ? HALF_GAP : 0);
  const columnX = (depth: number) => (depth === 0 ? 0 : plain ? depth * (BOX_W + 70) : GROUP_X + GROUP_W + 60 + (depth - 1) * COLUMN);
  const byKey = new Map(tournament.slots.map((slot) => [slot.key, slot]));
  const groupY = fromGroup.length ? leafY(fromGroup[0]!) - 76 : 0;
  const boxes: Box[] = [];
  const centre = new Map<string, number>();
  keys.forEach((key, at) => {
    if (key === null) return;
    boxes.push({ slot: byKey.get(key)!, x: 0, y: leafY(at) });
    centre.set(key, leafY(at) + BOX_H / 2);
  });
  const lines: string[] = [];
  const open: string[] = [];
  const decided = (key: string | undefined) => {
    if (!key) return tournament.group.some((row) => row.through);
    const slot = byKey.get(key);
    return !!slot && slot.gamesA !== null && slot.gamesB !== null;
  };
  let last = { x: 0, y: TOP };
  for (let depth = 1; depth <= rounds; depth++) {
    const x = columnX(depth);
    const feeders = depth === 1 ? keys : tournament.slots.filter((slot) => slot.kind === "bracket" && slot.left === rounds - depth + 1).map((slot) => slot.key);
    tournament.slots
      .filter((slot) => slot.kind === "bracket" && slot.left === rounds - depth)
      .forEach((slot, index) => {
        const ends = [2 * index, 2 * index + 1].map((at) => {
          const key = feeders[at];
          return key ? { x: columnX(depth - 1) + BOX_W, y: centre.get(key)! } : { x: GROUP_X + GROUP_W, y: groupY + GROUP_LINE + fromGroup.indexOf(at) * STEP };
        });
        const mid = (ends[0]!.y + ends[1]!.y) / 2;
        const bend = x - (depth === 1 ? FIRST_BEND : BEND);
        ends.forEach((end, side) => (decided(feeders[2 * index + side] ?? undefined) ? lines : open).push(`M${end.x} ${end.y}H${bend}V${mid}H${x}`));
        centre.set(slot.key, mid);
        last = { x, y: mid - BOX_H / 2 };
        boxes.push({ slot, x, y: last.y });
      });
  }
  const champion = { x: last.x + BOX_W + 30, y: last.y };
  (tournament.champion ? lines : open).push(`M${last.x + BOX_W} ${last.y + BOX_H / 2}H${champion.x}`);
  const heads = Array.from({ length: rounds + 1 }, (_, depth) => ({
    x: columnX(depth),
    title: depth === 0 ? stageName({ kind: "first", left: plain ? rounds : null, group: half }) : stageName({ kind: "bracket", left: rounds - depth, group: half }),
  }));
  const groupBottom = fromGroup.length ? groupY + GROUP_HEAD + half * GROUP_ROW + ((half * (half - 1)) / 2) * GROUP_MATCH + 12 : 0;
  return {
    width: champion.x + CHAMPION_W,
    height: Math.max(leafY(keys.length - 1) + BOX_H, groupBottom) + 8,
    boxes,
    heads,
    group: fromGroup.length ? { x: GROUP_X, y: groupY } : null,
    lines: lines.join(""),
    open: open.join(""),
    champion,
  };
}

function Bracket({ league, tournament, geometry, nameOf }: Named & { tournament: LeagueTournament; geometry: Geometry }) {
  return (
    <div role="group" aria-label={t.bracket} className="relative" style={{ width: geometry.width, height: geometry.height }}>
      <svg width={geometry.width} height={geometry.height} aria-hidden="true" className="absolute inset-0">
        <path d={geometry.lines} fill="none" strokeWidth="3" className="stroke-faint" />
        <path d={geometry.open} fill="none" strokeWidth="3" strokeDasharray="8 6" className="stroke-cell-hi" />
      </svg>
      {geometry.heads.map((head) => (
        <h2 key={head.x} className="absolute top-0 m-0 text-center font-heading text-[1.75rem] font-normal text-subtle" style={{ left: head.x, width: BOX_W }}>
          {head.title}
        </h2>
      ))}
      {geometry.boxes.map(({ slot, x, y }) => (
        <MatchCard key={slot.key} league={league} tournament={tournament} slot={slot} nameOf={nameOf} className="absolute h-35 w-62.5" style={{ left: x, top: y }} />
      ))}
      {geometry.group && <GroupBox league={league} tournament={tournament} nameOf={nameOf} titled className="absolute w-75" style={{ left: geometry.group.x, top: geometry.group.y }} />}
      <ChampionBox tournament={tournament} nameOf={nameOf} className="absolute h-35 w-37.5 flex-col" style={{ left: geometry.champion.x, top: geometry.champion.y }} />
    </div>
  );
}

function TournamentBuilding({ league, tournament, nameOf, onChange }: Named & { tournament: LeagueTournament; onChange: (league: League) => void }) {
  const [confirming, setConfirming] = useState<"start" | "cancel" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const move = async (which: "start" | "cancel") => {
    if (confirming !== which) {
      setConfirming(which);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const path = `/series/${league.number}/league/tournament`;
      onChange(await api(which === "start" ? `${path}/start` : path, leaguePage, { method: which === "start" ? "POST" : "DELETE" }));
    } catch (caught) {
      setError(message(caught));
    }
    setConfirming(null);
    setBusy(false);
  };

  return (
    <section aria-labelledby="tournament-building" className="mb-5 flex flex-col gap-3 rounded-[18px] border-3 bg-card px-3.5 pt-3.5 pb-4 sm:px-5 sm:pt-4.5 sm:pb-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="tournament-building" className="m-0 font-heading text-[1.875rem] font-normal">
          {t.building}
        </h2>
        <span className="font-heading text-xl text-muted-foreground">{tournament.submitted && tournament.submitted.length < tournament.seeds.length ? t.submittedCount(tournament.submitted.length, tournament.seeds.length) : t.lockedCount(tournament.locked.length, tournament.seeds.length)}</span>
      </div>
      <p className="m-0 text-sm text-muted-foreground">{league.scored ? t.scoredNote(tournament.team, tournament.brought) : t.buildingNote(tournament.team)}</p>
      <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {tournament.seeds.map((player, at) => {
          const name = nameOf(player);
          const locked = tournament.locked.includes(player);
          const missing = tournament.submitted !== null && !tournament.submitted.includes(player);
          return (
            <li key={player} className="flex min-h-13 items-center gap-2.5 rounded-xl border-3 bg-box px-3">
              <span className="w-4 flex-none font-heading text-lg text-faint">{at + 1}</span>
              <PlayerBadge name={name} colour={playerColour(name)} size="cell" />
              <span className="min-w-0 flex-1 truncate font-heading text-[1.4375rem]">{name}</span>
              <span className={cn("font-heading text-xl", missing ? "text-coral" : locked ? "text-green" : "text-warning")}>{missing ? t.notSubmitted : locked ? t.locked : t.stillBuilding}</span>
            </li>
          );
        })}
      </ul>
      {error && (
        <p role="alert" className="m-0 text-sm font-bold text-destructive">
          {error}
        </p>
      )}
      {league.admin && (
        <div className="flex flex-wrap items-center gap-2.5">
          <Button type="button" variant="go" disabled={busy} onClick={() => void move("start")} className="min-h-14 px-6 text-[1.625rem]">
            {confirming === "start" ? t.confirmStart : t.start}
          </Button>
          <Button type="button" variant={confirming === "cancel" ? "destructive" : "default"} disabled={busy} onClick={() => void move("cancel")} className="min-h-14 px-5 text-[1.375rem]">
            {confirming === "cancel" ? t.confirmCancel : t.cancel}
          </Button>
        </div>
      )}
    </section>
  );
}

function TournamentStart({ league, nameOf, onChange }: Named & { onChange: (league: League) => void }) {
  const [out, setOut] = useState<string[]>([]);
  const [mode, setMode] = useState<LeagueMode | "">(league.rounds.at(-1)?.mode ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const order = league.standings.map((row) => row.player);
  const entrants = order.filter((player) => !out.includes(player));
  const n = entrants.length;
  const startable = tournamentProblem(order, entrants) === null;
  const pairs = n > TOURNAMENT_MAX ? [] : firstRound(n).map(([a, b]) => [a - 1, b - 1] as const);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      onChange(await api(`/series/${league.number}/league/tournament`, leaguePage, { method: "POST", body: { players: entrants, mode } }));
    } catch (caught) {
      setError(message(caught));
    }
    setBusy(false);
  };

  const Seeded = ({ at, end = false }: { at: number; end?: boolean }) => {
    const name = nameOf(entrants[at]!);
    return (
      <span className={cn("flex min-w-0 items-center gap-2", end && "flex-row-reverse")}>
        <span className="w-4 flex-none font-heading text-lg text-faint">{at + 1}</span>
        <PlayerBadge name={name} colour={playerColour(name)} size="cell" />
        <span className="truncate font-heading text-[1.4375rem]">{name}</span>
      </span>
    );
  };

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-5">
      <section aria-labelledby="enter" className="flex flex-col gap-3 rounded-[18px] border-3 bg-card px-3.5 pt-3.5 pb-4 sm:px-5 sm:pt-4.5 sm:pb-5">
        <h2 id="enter" className="m-0 font-heading text-[1.875rem] font-normal">
          {t.whoEnters}
        </h2>
        <div className="overflow-hidden rounded-xl border-3 bg-box">
          {league.standings.map((row, index) => {
            const name = nameOf(row.player);
            const on = !out.includes(row.player);
            const seed = entrants.indexOf(row.player) + 1;
            const done = league.finished?.includes(row.player) ?? false;
            const [yes, no] = league.scored ? [t.submitted, t.notSubmitted] : [t.finished, t.playing];
            const status = on ? (done ? yes : no) : t.out;
            const tone = on ? (done ? "text-green" : "text-muted-foreground") : "text-coral";
            return (
              <label
                key={row.player}
                className={cn(
                  "grid min-h-16 cursor-pointer grid-cols-[44px_36px_minmax(0,1fr)_auto] items-center pr-3 sm:min-h-18 sm:grid-cols-[56px_48px_minmax(0,1fr)_110px_220px] sm:pr-5",
                  !on && "bg-ink/50",
                  index < league.standings.length - 1 && "border-b-3",
                )}
              >
                <span className="grid place-items-center">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => setOut(on ? [...out, row.player] : out.filter((player) => player !== row.player))}
                    aria-label={t.enters(name)}
                    className="size-6 cursor-pointer accent-green"
                  />
                </span>
                <span className={cn("text-center font-heading text-[1.875rem]", on && seed === 1 ? "text-yellow" : "text-faint")}>{on ? seed : "–"}</span>
                <span className={cn("flex min-w-0 items-center gap-3", !on && "opacity-45")}>
                  <PlayerBadge name={name} colour={playerColour(name)} size="sm" />
                  <span className="flex min-w-0 flex-col leading-[1.05]">
                    <span className="truncate font-heading text-[1.75rem]">{name}</span>
                    <span className={cn("font-heading text-lg sm:hidden", tone)}>{status}</span>
                  </span>
                </span>
                <span className={cn("text-center font-heading text-[1.625rem] text-subtle", !on && "opacity-45")}>{t.pts(row.points)}</span>
                <span className={cn("hidden font-heading text-xl sm:block", tone)}>{status}</span>
              </label>
            );
          })}
        </div>
      </section>
      <aside aria-label={t.firstRound} className="flex flex-col gap-3 rounded-[18px] border-3 bg-card px-3.5 pt-3.5 pb-4 sm:px-5 sm:pt-4.5 sm:pb-5">
        <h2 className="m-0 font-heading text-[1.875rem] font-normal">{t.count(n, startable)}</h2>
        {pairs.map(([a, b]) => (
          <div key={a} className="grid min-h-13 grid-cols-[minmax(0,1fr)_36px_minmax(0,1fr)] items-center rounded-xl border-3 bg-box px-3.5">
            <Seeded at={a} />
            <span className="text-center font-heading text-[1.1875rem] text-faint">{t.vs}</span>
            <Seeded at={b} end />
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2.5">
          <span id="tournament-mode" className="sr-only">
            {t.modeLabel}
          </span>
          <span aria-hidden="true" className="font-heading text-xl text-muted-foreground">
            {t.mode}
          </span>
          <Segmented<LeagueMode | "">
            labelledBy="tournament-mode"
            options={[
              { value: "open", label: t.modes.open },
              { value: "closed", label: t.modes.closed },
            ]}
            value={mode}
            onChange={setMode}
          />
        </div>
        {error && (
          <p role="alert" className="m-0 text-sm font-bold text-destructive">
            {error}
          </p>
        )}
        <Button type="button" variant="go" disabled={busy || !startable || mode === ""} onClick={() => void start()} className="min-h-14 text-[1.625rem]">
          {t.open}
        </Button>
      </aside>
    </div>
  );
}
