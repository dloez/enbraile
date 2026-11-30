import { Bookmark, BookmarkCheck, Check, Plus, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ItemIcon, MiniSeta, Mint } from "@/components/pc/bag";
import { MonSprite } from "@/components/pc/mon-sprite";
import { TypeTag } from "@/components/pc/summary";
import { UnknownMark } from "@/components/marks";
import { PLAYER_FILL } from "@/components/player-badge";
import { cn } from "@/lib/utils";
import { canLearn, currentAbility, displayName, STAT_LABELS, type Mon } from "../../../shared/mon";
import { describeItem, describeMove } from "../../../shared/describe";
import { freePoolLabel, MOVE_RULE_LABELS, type FreePool, type MoveRule } from "../../../shared/pool";
import { freeMoveAllowed, freeMoves, inFreePool } from "@/teams/dex";
import { useLearnset } from "@/teams/components/move-picker";
import { setasLabel } from "@/teams/components/editors";
import type { Member } from "@/teams/team";
import { messages } from "../../../shared/i18n";
import { PICK_SIZE } from "../../../shared/team";

const t = messages({
  en: {
    mintBag: "A mint from the bag",
    mintMoney: "A mint bought with money",
    leaveOut: (name: string) => `Leave ${name} out of the ${PICK_SIZE}`,
    putIn: (name: string) => `Put ${name} in the ${PICK_SIZE}`,
    leaveOutTitle: `Leave out of the ${PICK_SIZE}`,
    putInTitle: `Put in the ${PICK_SIZE}`,
    back: "Back to the analysis",
    summary: (name: string) => `Summary of ${name}`,
    lv: "Lv.",
    pc: (owner: string) => `${owner}'s PC`,
    free: "Free",
    setTitle: "Level, nature, EVs and IVs",
    set: "Set",
    saved: "Saved sets",
    savedAs: (name: string) => `Saved set: ${name}`,
    takeOut: (name: string) => `Take ${name} out`,
    takeOutTitle: "Take out of the team",
    added: "New",
    confirm: "Remove?",
    confirmOut: (name: string) => `Confirm taking ${name} out`,
    item: "Item",
    noItem: "No item",
    ability: "Ability: ",
    abilityShort: "Ability",
    natureShort: "Nature",
    moves: "Moves",
    stats: "Stats",
    costs: (setas: string) => `Costs ${setas}`,
    natureTitle: (nature: string) => `${nature} Nature`,
    nature: "Nature: ",
    noNature: "No nature",
    unlearnable: (name: string, move: string) => `${name} can't learn ${move} in this save`,
    outside: (name: string, filter: string) => `${name} is outside the Any Pokémon filter: ${filter}`,
    notInTms: (move: string, filter: string) => `${move} is not a level-up move or a TM the Any Pokémon filter allows: ${filter}`,
    ruled: (move: string, rule: string) => `${move} is outside the team's moves (${rule})`,
    emptySlots: (n: number) => (n === 1 ? "1 empty slot" : `${n} empty slots`),
    freeSlots: (n: number) => (n === 1 ? "1 slot free" : `${n} slots free`),
    add: "Add a Pokémon",
  },
  es: {
    mintBag: "Una menta de la mochila",
    mintMoney: "Una menta comprada con dinero",
    leaveOut: (name: string) => `Dejar a ${name} fuera de los ${PICK_SIZE}`,
    putIn: (name: string) => `Meter a ${name} en los ${PICK_SIZE}`,
    leaveOutTitle: `Dejar fuera de los ${PICK_SIZE}`,
    putInTitle: `Meter en los ${PICK_SIZE}`,
    back: "Volver al análisis",
    summary: (name: string) => `Resumen de ${name}`,
    lv: "Nv.",
    pc: (owner: string) => `PC de ${owner}`,
    free: "Libre",
    setTitle: "Nivel, naturaleza, EVs e IVs",
    set: "Set",
    saved: "Sets guardados",
    savedAs: (name: string) => `Set guardado: ${name}`,
    takeOut: (name: string) => `Sacar a ${name}`,
    takeOutTitle: "Sacar del equipo",
    added: "Nuevo",
    confirm: "¿Sacar?",
    confirmOut: (name: string) => `Confirmar sacar a ${name}`,
    item: "Objeto",
    noItem: "Sin objeto",
    ability: "Habilidad: ",
    abilityShort: "Hab.",
    natureShort: "Nat.",
    moves: "Movimientos",
    stats: "Estadísticas",
    costs: (setas: string) => `Cuesta ${setas}`,
    natureTitle: (nature: string) => `Naturaleza ${nature}`,
    nature: "Naturaleza: ",
    noNature: "Sin naturaleza",
    unlearnable: (name: string, move: string) => `${name} no puede aprender ${move} en esta partida`,
    outside: (name: string, filter: string) => `${name} está fuera del filtro de Cualquier Pokémon: ${filter}`,
    notInTms: (move: string, filter: string) => `${move} no es un movimiento por nivel ni una MT que permita el filtro de Cualquier Pokémon: ${filter}`,
    ruled: (move: string, rule: string) => `${move} queda fuera de los movimientos del equipo (${rule})`,
    emptySlots: (n: number) => (n === 1 ? "1 hueco vacío" : `${n} huecos vacíos`),
    freeSlots: (n: number) => (n === 1 ? "1 hueco libre" : `${n} huecos libres`),
    add: "Añadir un Pokémon",
  },
});

export function moveProblem(mon: Mon, id: string | null, moveRule: MoveRule, freePool: FreePool, allowed: ReturnType<typeof freeMoves> | null): string | null {
  if (id === null) return null;
  const move = describeMove(id).name;
  const name = displayName(mon);
  if (mon.free === true && !freeMoveAllowed(allowed, id)) return t.notInTms(move, freePoolLabel(freePool));
  if (canLearn(mon, id, "any") === "no") return t.unlearnable(name, move);
  if (canLearn(mon, id, moveRule) === "no") return t.ruled(move, MOVE_RULE_LABELS[moveRule]);
  return null;
}

export function useAllowedMoves(mon: Mon, freePool: FreePool) {
  const learned = useLearnset(mon.free && freePool.tms !== "any" ? mon.species.id : null);
  return learned ? freeMoves(learned, freePool) : null;
}

export type Focus = "look" | "item" | "ability" | "nature" | "set" | "sets" | { move: number } | null;

const field = (on: boolean) =>
  cn(
    "flex min-w-0 items-center rounded-[10px] border-3 text-left text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:cursor-pointer enabled:hover:border-primary disabled:cursor-default",
    on ? "border-primary bg-cell" : "border-cell bg-box",
  );

export interface PickToggle {
  in: boolean;
  off: boolean;
  onToggle: () => void;
}

export function MemberCard({ member, mon, from, focus, glow, editable, pick, natureFrom, setaCost, moveRule, freePool, saved, tagBar, onLook, onItem, onAbility, onNature, onMove, onSet, onSaved, onRemove }: {
  member: Member;
  mon: Mon;
  from: { owner: string; colour: number } | null;
  focus: Focus;
  glow: boolean;
  editable: boolean;
  pick?: PickToggle;
  natureFrom: "mint" | "money" | null;
  setaCost: number;
  moveRule: MoveRule;
  freePool: FreePool;
  saved?: string | null;
  tagBar?: ReactNode;
  onLook: () => void;
  onItem: () => void;
  onAbility: () => void;
  onNature: () => void;
  onMove: (at: number) => void;
  onSet: () => void;
  onSaved?: () => void;
  onRemove: () => void;
}) {
  const name = displayName(mon);
  const item = member.item ? describeItem({ item: member.item, quantity: 1 }) : null;
  const current = currentAbility(mon);
  const abilityId = member.ability ?? current;
  const ability = mon.abilities.find((a) => a.id === abilityId);
  const costs = from !== null && member.ability !== null;
  const mintTitle = natureFrom === "mint" ? t.mintBag : t.mintMoney;
  const looking = focus === "look";
  const lit = focus !== null && !looking;
  const outside = mon.free === true && !inFreePool(mon.species.id, freePool);
  const allowed = useAllowedMoves(mon, freePool);
  const [confirming, setConfirming] = useState(false);
  return (
    <article
      aria-label={name}
      className={cn(
        "relative flex min-w-0 flex-1 flex-col gap-1.5 rounded-[14px] border-3 bg-card p-2",
        lit ? "border-primary" : pick?.in ? "border-green" : "border-border",
        pick && !pick.in && "opacity-55",
      )}
    >
      {pick && (
        <button
          type="button"
          role="checkbox"
          aria-checked={pick.in}
          aria-label={pick.in ? t.leaveOut(name) : t.putIn(name)}
          title={pick.in ? t.leaveOutTitle : t.putInTitle}
          disabled={pick.off}
          onClick={pick.onToggle}
          className="group absolute top-0 left-0 z-1 grid size-11 place-items-center rounded-[14px] border-none bg-transparent p-0 outline-none enabled:cursor-pointer disabled:cursor-default"
        >
          <span
            className={cn(
              "grid size-6.5 place-items-center rounded-md border-3 group-focus-visible:ring-3 group-focus-visible:ring-ring/50",
              pick.in ? "border-green bg-green text-ink" : "border-cell-hi bg-ink group-enabled:group-hover:border-green",
              pick.off && "opacity-45",
            )}
          >
            {pick.in && <Check className="size-4" strokeWidth={3.5} aria-hidden="true" />}
          </span>
        </button>
      )}
      <div className="flex min-h-15 items-center gap-2">
        <button
          type="button"
          aria-pressed={looking}
          onClick={onLook}
          title={looking ? t.back : t.summary(name)}
          className={cn(
            "flex min-h-15 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-[10px] border-3 py-1 pr-2.5 text-left text-foreground outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50",
            looking ? "border-primary bg-cell" : "border-cell bg-box",
          )}
        >
          <span className="flex size-16 flex-none items-center justify-center overflow-hidden">
            <MonSprite mon={mon} className="size-full object-contain" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex min-w-0 items-center gap-2">
              <span className="min-w-0 truncate font-heading text-[1.75rem] leading-[0.9]">{name}</span>
              {glow && <span className="flex-none rounded-[5px] bg-yellow px-1.5 font-heading text-base leading-5 text-ink">{t.added}</span>}
              <span className="flex-1" />
              {from ? (
                <span className={cn("flex-none rounded-sm px-1.75 font-heading text-[1.0625rem] text-ink", PLAYER_FILL[from.colour % PLAYER_FILL.length])}>{t.pc(from.owner)}</span>
              ) : (
                <span
                  title={outside ? t.outside(name, freePoolLabel(freePool)) : undefined}
                  className={cn("flex-none rounded-sm border-2 border-dashed px-1.5 font-heading text-[1.0625rem]", outside ? "border-warning text-warning" : "border-faint text-subtle")}
                >
                  {t.free}
                  {outside && <span className="sr-only">: {t.outside(name, freePoolLabel(freePool))}</span>}
                </span>
              )}
            </span>
            <span className="flex min-w-0 items-center gap-1.25 overflow-hidden">
              {(mon.showdownTypes ?? mon.types).map((type) => (
                <TypeTag key={type} type={type} className="flex-none px-2 text-[1.0625rem] leading-5.25" />
              ))}
              <span className="ml-auto flex-none font-heading text-[1.1875rem] text-muted-foreground">
                {t.lv} {mon.level ?? "?"}
              </span>
            </span>
          </span>
        </button>
        {editable && !from && (
          <button
            type="button"
            aria-pressed={focus === "set"}
            onClick={onSet}
            title={t.setTitle}
            className={cn(
              "h-8.5 flex-none cursor-pointer rounded-lg border-3 bg-cell px-2.25 font-heading text-lg text-subtle outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50",
              focus === "set" ? "border-primary" : "border-cell-hi",
            )}
          >
            {t.set}
          </button>
        )}
        {onSaved && (
          <button
            type="button"
            aria-pressed={focus === "sets"}
            aria-label={saved ? t.savedAs(saved) : t.saved}
            title={saved ? t.savedAs(saved) : t.saved}
            onClick={onSaved}
            className={cn(
              "grid size-8.5 flex-none cursor-pointer place-items-center rounded-lg border-3 bg-cell outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50",
              focus === "sets" ? "border-primary" : "border-cell-hi",
              saved ? "text-primary" : "text-subtle",
            )}
          >
            {saved ? <BookmarkCheck className="size-4" aria-hidden="true" /> : <Bookmark className="size-4" aria-hidden="true" />}
          </button>
        )}
        {editable && (
          <button
            type="button"
            aria-label={confirming ? t.confirmOut(name) : t.takeOut(name)}
            title={t.takeOutTitle}
            onClick={() => (confirming ? onRemove() : setConfirming(true))}
            onBlur={() => setConfirming(false)}
            className={cn(
              "grid h-8.5 min-w-8.5 flex-none cursor-pointer place-items-center rounded-lg border-3 px-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              confirming ? "border-destructive bg-destructive font-heading text-lg text-white" : "border-cell-hi bg-cell text-subtle hover:border-primary hover:text-white",
            )}
          >
            {confirming ? t.confirm : <X className="size-4" aria-hidden="true" />}
          </button>
        )}
      </div>
      {tagBar && <div className="px-1">{tagBar}</div>}
      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          aria-pressed={focus === "item"}
          disabled={!editable}
          onClick={onItem}
          title={item?.desc}
          className={cn(field(focus === "item"), "h-9 gap-1.5 pr-2 pl-1")}
        >
          {item ? <ItemIcon item={item} /> : <span aria-hidden="true" className="w-7 flex-none text-center font-heading text-xl text-muted-foreground">@</span>}
          <span className={cn("min-w-0 flex-1 truncate text-sm font-extrabold", !item && "text-muted-foreground")}>
            {item ? item.name : t.noItem}
            {item?.marked && <UnknownMark />}
          </span>
        </button>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            aria-pressed={focus === "ability"}
            disabled={!editable}
            onClick={onAbility}
            title={ability?.desc}
            className={cn(field(focus === "ability"), "h-9 gap-1.5 px-2")}
          >
            <span className="flex-none font-heading text-base text-muted-foreground">{t.abilityShort}</span>
            <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{ability?.name ?? "—"}</span>
            {costs && (
              <span title={t.costs(setasLabel(setaCost))} className="grid size-5 flex-none place-items-center">
                <MiniSeta className="size-4" />
                <span className="sr-only">{t.costs(setasLabel(setaCost))}</span>
              </span>
            )}
          </button>
          <button
            type="button"
            aria-pressed={focus === "nature"}
            disabled={!editable}
            onClick={onNature}
            title={mon.nature ? `${t.natureTitle(mon.nature.name)}${natureFrom ? `: ${mintTitle.toLowerCase()}` : ""}` : undefined}
            className={cn(field(focus === "nature"), "h-9 gap-1.5 px-2")}
          >
            <span className="flex-none font-heading text-base text-muted-foreground">{t.natureShort}</span>
            <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{mon.nature?.name ?? t.noNature}</span>
            {natureFrom && (
              <span title={mintTitle} className="flex flex-none items-center gap-0.5">
                <Mint className="size-4" />
                {natureFrom === "money" && <span className="font-heading text-base leading-none text-warning">$</span>}
                <span className="sr-only">{mintTitle}</span>
              </span>
            )}
          </button>
        </div>
      </div>
      <StatStrip mon={mon} />
      <ol aria-label={t.moves} className="m-0 flex list-none flex-col gap-1 p-0">
        {member.moves.map((id, at) => {
          const move = id ? describeMove(id) : null;
          const problem = moveProblem(mon, id, moveRule, freePool, allowed);
          const wrong = problem !== null;
          const on = typeof focus === "object" && focus !== null && focus.move === at;
          return (
            <li key={at} className="flex">
              <button
                type="button"
                aria-pressed={on}
                disabled={!editable}
                onClick={() => onMove(at)}
                title={problem ?? move?.desc}
                className={cn(
                  field(on),
                  "grid h-8.5 flex-1 grid-cols-[4.25rem_minmax(0,1fr)_2rem_2.75rem] items-center gap-x-2 pr-2 pl-1",
                  wrong && !on && "border-destructive bg-destructive-soft",
                )}
              >
                <TypeTag type={move?.type ?? null} className="px-0 text-[0.9375rem] leading-5" />
                <span className={cn("min-w-0 truncate text-sm font-extrabold", !move && "text-muted-foreground")}>
                  {move ? move.name : "—"}
                  {move?.marked && <UnknownMark />}
                </span>
                <span className="text-right font-heading text-lg leading-none text-subtle">{move ? (move.power ?? "—") : ""}</span>
                <span className="text-right font-heading text-base leading-none text-muted-foreground">{move ? (move.accuracy === null ? "—" : `${move.accuracy}%`) : ""}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </article>
  );
}

function StatStrip({ mon }: { mon: Mon }) {
  const stats = mon.stats ?? [];
  if (!stats.length) return null;
  const known = stats.every((s) => s.current !== null);
  const n = mon.nature;
  return (
    <dl aria-label={t.stats} className="m-0 grid grid-cols-6 rounded-[10px] border-3 border-cell bg-box py-1">
      {stats.map((s) => {
        const up = n?.plus === s.stat && n.minus !== s.stat;
        const down = n?.minus === s.stat && n.plus !== s.stat;
        return (
          <div key={s.stat} className="flex flex-col items-center gap-0.5">
            <dt className={cn("font-heading text-sm leading-none", up ? "text-stat-up" : down ? "text-stat-down" : "text-muted-foreground")}>
              {STAT_LABELS[s.stat]}
              {up ? "+" : down ? "−" : ""}
            </dt>
            <dd className="m-0 font-heading text-lg leading-none">{known ? s.current : s.base}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export function EmptyCard({ editable, open, on, onAdd }: { editable: boolean; open: number; on: boolean; onAdd: () => void }) {
  if (!editable) {
    return (
      <span className="grid min-h-82.5 flex-1 place-items-center rounded-[14px] border-3 border-dashed font-heading text-2xl text-faint lg:min-h-[9.9rem]">
        {t.emptySlots(open)}
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onAdd}
      className={cn(
        "flex min-h-82.5 flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-[14px] border-3 border-dashed font-heading text-muted-foreground outline-none hover:border-primary hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50 lg:min-h-[9.9rem]",
        on ? "border-primary bg-primary/10" : "border-cell-hi bg-transparent",
      )}
    >
      <Plus className="size-7" aria-hidden="true" />
      <span className="text-[1.625rem] leading-none">{t.add}</span>
      <span className="text-lg leading-none text-faint">{t.freeSlots(open)}</span>
    </button>
  );
}
