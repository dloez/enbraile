import { Bookmark, BookmarkCheck, Check, ChevronRight, Trash2 } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { ItemIcon, MiniSeta, Mint } from "@/components/pc/bag";
import { MonSprite } from "@/components/pc/mon-sprite";
import { tint, TypeTag } from "@/components/pc/summary";
import { UnknownMark } from "@/components/marks";
import { PLAYER_FILL } from "@/components/player-badge";
import { cn } from "@/lib/utils";
import { currentAbility, displayName, STAT_LABELS, STATS, type Mon, type StatID } from "../../../shared/mon";
import { describeItem, describeMove } from "../../../shared/describe";
import { categoryLabel } from "../../../shared/dex-text";
import { freePoolLabel, type FreePool, type MoveRule } from "../../../shared/pool";
import { inFreePool } from "@/teams/dex";
import { moveProblem, useAllowedMoves, type Focus, type PickToggle } from "@/teams/components/member-card";
import { setasLabel } from "@/teams/components/editors";
import { isFree, type Member } from "@/teams/team";
import { messages } from "../../../shared/i18n";

const t = messages({
  en: {
    summary: (name: string) => `Summary of ${name}`,
    back: "Back to the analysis",
    lv: (n: number | string) => `Lv. ${n}`,
    pc: (owner: string) => `${owner}'s PC`,
    free: "Free",
    item: "Item",
    noItem: "No item",
    ability: "Ability",
    nature: "Nature",
    noNature: "No nature",
    costs: (setas: string) => `Costs ${setas}`,
    mintBag: "A mint from the bag",
    mintMoney: "A mint bought with money",
    setTitle: "Level, nature, EVs and IVs",
    set: "Set",
    noEvs: "No EVs",
    saved: "Saved",
    savedTitle: "Saved sets: apply one or save this Pokémon as one",
    noSaved: "None",
    remove: "Remove",
    added: "New",
    confirm: "Confirm remove",
    takeOut: (name: string) => `Take ${name} out`,
    leaveOut: (name: string) => `Leave ${name} out of the six`,
    putIn: (name: string) => `Put ${name} in the six`,
    outside: (name: string, filter: string) => `${name} is outside the Any Pokémon filter: ${filter}`,
    moves: "Moves",
    stats: "Stats",
    empty: "Empty move slot",
  },
  es: {
    summary: (name: string) => `Resumen de ${name}`,
    back: "Volver al análisis",
    lv: (n: number | string) => `Nv. ${n}`,
    pc: (owner: string) => `PC de ${owner}`,
    free: "Libre",
    item: "Objeto",
    noItem: "Sin objeto",
    ability: "Habilidad",
    nature: "Naturaleza",
    noNature: "Sin naturaleza",
    costs: (setas: string) => `Cuesta ${setas}`,
    mintBag: "Una menta de la mochila",
    mintMoney: "Una menta comprada con dinero",
    setTitle: "Nivel, naturaleza, EVs e IVs",
    set: "Set",
    noEvs: "Sin EVs",
    saved: "Guardado",
    savedTitle: "Sets guardados: aplica uno o guarda este Pokémon como uno",
    noSaved: "Ninguno",
    remove: "Sacar",
    added: "Nuevo",
    confirm: "Confirmar",
    takeOut: (name: string) => `Sacar a ${name}`,
    leaveOut: (name: string) => `Dejar a ${name} fuera de los seis`,
    putIn: (name: string) => `Meter a ${name} en los seis`,
    outside: (name: string, filter: string) => `${name} está fuera del filtro de Cualquier Pokémon: ${filter}`,
    moves: "Movimientos",
    stats: "Estadísticas",
    empty: "Hueco de movimiento vacío",
  },
});

function evLine(evs: Record<StatID, number> | null): string {
  if (!evs) return "—";
  const some = STATS.filter((stat) => evs[stat] > 0).map((stat) => `${evs[stat]} ${STAT_LABELS[stat]}`);
  return some.length ? some.join(" / ") : t.noEvs;
}

const typeVar = (type: string | null | undefined) => (type ? `var(--type-${type.toLowerCase()}, var(--faint))` : "var(--faint)");

const line = (on: boolean) =>
  cn(
    "group/line flex min-h-8 min-w-0 items-center gap-2 rounded-lg px-2 text-left text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:cursor-pointer enabled:hover:bg-cell disabled:cursor-default",
    on && "bg-cell ring-3 ring-primary",
  );

const value = "decoration-faint decoration-dashed decoration-2 underline-offset-4 group-enabled/line:underline group-enabled/line:group-hover/line:text-primary group-enabled/line:group-hover/line:decoration-primary";

function Line({ label, on, editable, title, onClick, children }: { label: string; on: boolean; editable: boolean; title?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} disabled={!editable} onClick={onClick} title={title} className={line(on)}>
      <span className="w-17 flex-none font-heading text-base leading-none text-muted-foreground">{label}</span>
      {children}
    </button>
  );
}

export function MemberRow({ member, mon, from, focus, glow, editable, pick, natureFrom, setaCost, moveRule, freePool, saved, tagBar, onLook, onItem, onAbility, onNature, onMove, onSet, onSaved, onRemove }: {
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
  const types = mon.showdownTypes ?? mon.types;
  const item = member.item ? describeItem({ item: member.item, quantity: 1 }) : null;
  const abilityId = member.ability ?? currentAbility(mon);
  const ability = mon.abilities.find((a) => a.id === abilityId);
  const costs = from !== null && member.ability !== null;
  const mintTitle = natureFrom === "mint" ? t.mintBag : t.mintMoney;
  const nature = mon.nature;
  const looking = focus === "look";
  const lit = focus !== null && !looking;
  const outside = mon.free === true && !inFreePool(mon.species.id, freePool);
  const allowed = useAllowedMoves(mon, freePool);
  const [confirming, setConfirming] = useState(false);
  const stats = mon.stats ?? [];
  const known = stats.length > 0 && stats.every((s) => s.current !== null);
  return (
    <article
      aria-label={name}
      style={{ "--tint": typeVar(types[0]) } as CSSProperties}
      className={cn(
        "relative grid min-w-0 flex-1 group/row grid-cols-[18rem_17rem_minmax(0,1fr)_16rem] items-stretch gap-4 overflow-hidden rounded-[14px] border-3 bg-[linear-gradient(90deg,color-mix(in_srgb,var(--tint)_24%,var(--card))_0,var(--card)_20rem)] py-2.5 pr-4 pl-2.5",
        lit ? "border-primary" : pick?.in ? "border-green" : "border-border",
        pick && !pick.in && "opacity-55",
      )}
    >
      <div className="relative flex min-w-0">
        <button
          type="button"
          aria-pressed={looking}
          onClick={onLook}
          title={looking ? t.back : t.summary(name)}
          className={cn(
            "flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-[10px] pr-2 text-left text-foreground outline-none hover:bg-white/6 focus-visible:ring-3 focus-visible:ring-ring/50",
            looking && "bg-white/8 ring-3 ring-primary",
          )}
        >
          <span className="flex size-24 flex-none items-center justify-center">
            <MonSprite mon={mon} className="size-full object-contain" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate font-heading text-[2rem] leading-[0.85]">{name}</span>
              {glow && <span className="flex-none rounded-[5px] bg-yellow px-1.5 font-heading text-base leading-5 text-ink">{t.added}</span>}
            </span>
            <span className="flex min-w-0 flex-wrap gap-1">
              {types.map((type) => (
                <TypeTag key={type} type={type} className="flex-none px-2 text-[1.0625rem] leading-5.25" />
              ))}
            </span>
            <span className="flex min-w-0 items-center gap-1.5 font-heading text-lg leading-none text-muted-foreground">
              <span className="flex-none text-subtle">{t.lv(mon.level ?? "?")}</span>
              <span aria-hidden="true">·</span>
              {from ? (
                <>
                  <span aria-hidden="true" className={cn("size-2.5 flex-none rounded-full", PLAYER_FILL[from.colour % PLAYER_FILL.length])} />
                  <span className="truncate">{t.pc(from.owner)}</span>
                </>
              ) : (
                <span title={outside ? t.outside(name, freePoolLabel(freePool)) : undefined} className={cn("truncate", outside && "text-warning")}>
                  {t.free}
                  {outside && <span className="sr-only">: {t.outside(name, freePoolLabel(freePool))}</span>}
                </span>
              )}
            </span>
          </span>
          <ChevronRight aria-hidden="true" className={cn("size-5 flex-none", looking ? "text-primary" : "text-faint")} />
        </button>
        {pick && (
          <button
            type="button"
            role="checkbox"
            aria-checked={pick.in}
            aria-label={pick.in ? t.leaveOut(name) : t.putIn(name)}
            disabled={pick.off}
            onClick={pick.onToggle}
            className={cn(
              "absolute top-0 left-0 grid size-6.5 place-items-center rounded-md border-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:cursor-pointer",
              pick.in ? "border-green bg-green text-ink" : "border-cell-hi bg-ink enabled:hover:border-green",
              pick.off && "opacity-45",
            )}
          >
            {pick.in && <Check className="size-4" strokeWidth={3.5} aria-hidden="true" />}
          </button>
        )}
      </div>
      <div className="flex min-w-0 flex-col justify-center gap-0.5">
        <Line label={t.item} on={focus === "item"} editable={editable} title={item?.desc} onClick={onItem}>
          {item && <ItemIcon item={item} />}
          <span className={cn("min-w-0 truncate text-sm font-extrabold", value, !item && "text-muted-foreground")}>
            {item ? item.name : t.noItem}
            {item?.marked && <UnknownMark />}
          </span>
        </Line>
        <Line label={t.ability} on={focus === "ability"} editable={editable} title={ability?.desc} onClick={onAbility}>
          <span className={cn("min-w-0 truncate text-sm font-extrabold", value)}>{ability?.name ?? "—"}</span>
          {costs && (
            <span title={t.costs(setasLabel(setaCost))} className="grid size-5 flex-none place-items-center">
              <MiniSeta className="size-4" />
              <span className="sr-only">{t.costs(setasLabel(setaCost))}</span>
            </span>
          )}
        </Line>
        <Line label={t.nature} on={focus === "nature"} editable={editable} title={natureFrom ? mintTitle : undefined} onClick={onNature}>
          <span className={cn("min-w-0 truncate text-sm font-extrabold", value)}>{nature?.name ?? t.noNature}</span>
          {nature?.plus && nature.minus && nature.plus !== nature.minus && (
            <span className="flex flex-none items-center gap-1.5 font-heading text-base leading-none">
              <span className="text-stat-up">+{STAT_LABELS[nature.plus]}</span>
              <span className="text-stat-down">−{STAT_LABELS[nature.minus]}</span>
            </span>
          )}
          <span className="flex-1" />
          {natureFrom && (
            <span title={mintTitle} className="flex flex-none items-center gap-0.5">
              <Mint className="size-4" />
              {natureFrom === "money" && <span className="font-heading text-base leading-none text-warning">$</span>}
              <span className="sr-only">{mintTitle}</span>
            </span>
          )}
        </Line>
        {editable && isFree(member) && (
          <Line label={t.set} on={focus === "set"} editable={editable} title={t.setTitle} onClick={onSet}>
            <span className={cn("min-w-0 truncate text-sm font-extrabold", value)}>{evLine(member.evs)}</span>
          </Line>
        )}
        {tagBar && <div className="px-2 pt-0.5">{tagBar}</div>}
        {onSaved && (
          <Line label={t.saved} on={focus === "sets"} editable title={t.savedTitle} onClick={onSaved}>
            {saved ? <BookmarkCheck className="size-4 flex-none text-primary" aria-hidden="true" /> : <Bookmark className="size-4 flex-none text-faint" aria-hidden="true" />}
            <span className={cn("min-w-0 truncate text-sm font-extrabold", value, !saved && "text-muted-foreground")}>{saved ?? t.noSaved}</span>
          </Line>
        )}
      </div>
      <ol aria-label={t.moves} className="m-0 grid min-w-0 list-none grid-cols-2 grid-rows-2 gap-2 self-center p-0">
        {member.moves.map((id, at) => {
          const move = id ? describeMove(id) : null;
          const problem = moveProblem(mon, id, moveRule, freePool, allowed);
          const on = typeof focus === "object" && focus !== null && focus.move === at;
          return (
            <li key={at} className="flex min-w-0">
              <button
                type="button"
                aria-pressed={on}
                aria-label={move ? undefined : t.empty}
                disabled={!editable}
                onClick={() => onMove(at)}
                title={problem ?? move?.desc}
                className={cn(
                  "group/line flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-[10px] px-3 py-1.5 text-left text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:cursor-pointer enabled:hover:bg-cell disabled:cursor-default",
                  problem ? "bg-destructive-soft ring-2 ring-destructive" : "bg-ink/45",
                  on && "bg-cell ring-3 ring-primary",
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="min-w-0 truncate">
                    <span className={cn("text-base font-extrabold", value, !move && "text-muted-foreground")}>
                      {move ? move.name : "—"}
                      {move?.marked && <UnknownMark />}
                    </span>
                  </span>
                  {move && (
                    <span className="flex min-w-0 items-center gap-2">
                      <TypeTag type={move.type} className="flex-none px-2 text-[0.9375rem] leading-5" />
                      {move.category && <span className="truncate font-heading text-base leading-none text-muted-foreground">{categoryLabel(move.category)}</span>}
                    </span>
                  )}
                </span>
                {move && (move.power !== null || move.accuracy !== null) && (
                  <span className="flex-none font-heading text-xl leading-none text-subtle">
                    {move.power}
                    {move.power !== null && move.accuracy !== null && <span className="text-muted-foreground"> · </span>}
                    {move.accuracy !== null && <span className="text-muted-foreground">{move.accuracy}%</span>}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      <dl aria-label={t.stats} className="m-0 grid grid-cols-[2.75rem_2.25rem_minmax(0,1fr)] content-center items-center gap-x-2 gap-y-1">
        {stats.map((s) => {
          const up = nature?.plus === s.stat && nature.minus !== s.stat;
          const down = nature?.minus === s.stat && nature.plus !== s.stat;
          return (
            <div key={s.stat} className="contents">
              <dt className={cn("font-heading text-base leading-none", up ? "text-stat-up" : down ? "text-stat-down" : "text-muted-foreground")}>
                {STAT_LABELS[s.stat]}
                {up ? "+" : down ? "−" : ""}
              </dt>
              <dd className="m-0 text-right font-heading text-lg leading-none">{known ? s.current : s.base}</dd>
              <span aria-hidden="true" className="block h-1.5 overflow-hidden rounded-full bg-ink">
                <span className={cn("block h-full rounded-full", tint(s.base / 180))} style={{ width: `${Math.min(100, Math.round((s.base / 180) * 100))}%` }} />
              </span>
            </div>
          );
        })}
      </dl>
      {editable && (
        <button
          type="button"
          aria-label={t.takeOut(name)}
          title={t.takeOut(name)}
          onClick={() => (confirming ? onRemove() : setConfirming(true))}
          onMouseLeave={() => setConfirming(false)}
          onBlur={() => setConfirming(false)}
          className={cn(
            "absolute inset-y-0 right-0 flex cursor-pointer items-center justify-end gap-2 border-none pr-5 font-heading text-xl text-white outline-none transition-[opacity,width]",
            confirming
              ? "w-64 bg-[linear-gradient(270deg,var(--destructive)_0,color-mix(in_srgb,var(--destructive)_85%,var(--card))_55%,transparent)] opacity-100"
              : "w-40 bg-[linear-gradient(270deg,color-mix(in_srgb,var(--destructive)_55%,var(--card))_0,color-mix(in_srgb,var(--destructive)_30%,transparent)_45%,transparent)] opacity-0 group-hover/row:opacity-100 hover:bg-[linear-gradient(270deg,color-mix(in_srgb,var(--destructive)_80%,var(--card))_0,color-mix(in_srgb,var(--destructive)_45%,transparent)_55%,transparent)] focus-visible:opacity-100",
          )}
        >
          <Trash2 className="size-5" aria-hidden="true" />
          {confirming ? t.confirm : t.remove}
        </button>
      )}
    </article>
  );
}
