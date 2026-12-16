import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { PixelIcon } from "@/components/pixel-icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { locale, messages } from "../../shared/i18n";
import { type Finale, FINALE_TEXT, LEAGUE_COMBATS, type LeaguePage, type LeagueTry } from "../../shared/league";

const TryDialog = lazy(() => import("@/league/try-dialog").then((m) => ({ default: m.TryDialog })));

const t = messages({
  en: {
    log: "Log a try",
    fame: "Hall of Fame",
    entry: (n: number, attempt: number, at: string) => `Entry ${n} · try ${attempt} · ${at}`,
    you: "You",
    anilRooms: ["Lorelei", "Bruno", "Agatha", "Lance", "Blue"],
    combat: (n: number) => `Combat ${n}`,
    of: (n: number) => `${n} of ${LEAGUE_COMBATS}`,
    combats: (n: number) => `${n} of ${LEAGUE_COMBATS} combats won`,
    none: "No tries",
    count: (n: number) => (n === 1 ? "1 try" : `${n} tries`),
    open: (name: string) => `Open ${name}'s tries`,
    close: (name: string) => `Close ${name}'s tries`,
    title: (n: number) => `Try ${n}`,
    best: "Best",
    fellIn: (name: string, combat: number) => `${name}, fell in combat ${combat}`,
    team: "Team",
    edit: "Edit",
    editLabel: (name: string, n: number) => `Edit ${name}'s try ${n}`,
    tries: (finale: Finale) => `${finale.name} tries`,
    heldYou: (finale: Finale) => `Its Pokémon show once you reach ${finale.the}`,
    heldAll: (finale: Finale) => `Its Pokémon show once every player reaches ${finale.the}`,
  },
  es: {
    log: "Anotar un intento",
    fame: "Salón de la Fama",
    entry: (n: number, attempt: number, at: string) => `Entrada ${n} · intento ${attempt} · ${at}`,
    you: "Tú",
    anilRooms: ["Lorelei", "Bruno", "Agatha", "Lance", "Azul"],
    combat: (n: number) => `Combate ${n}`,
    of: (n: number) => `${n} de ${LEAGUE_COMBATS}`,
    combats: (n: number) => `${n} de ${LEAGUE_COMBATS} combates ganados`,
    none: "Sin intentos",
    count: (n: number) => (n === 1 ? "1 intento" : `${n} intentos`),
    open: (name: string) => `Abrir los intentos de ${name}`,
    close: (name: string) => `Cerrar los intentos de ${name}`,
    title: (n: number) => `Intento ${n}`,
    best: "Mejor",
    fellIn: (name: string, combat: number) => `${name}, cayó en el combate ${combat}`,
    team: "Equipo",
    edit: "Editar",
    editLabel: (name: string, n: number) => `Editar el intento ${n} de ${name}`,
    tries: (finale: Finale) => `Intentos de ${finale.the}`,
    heldYou: (finale: Finale) => `Sus Pokémon se ven cuando llegues a ${finale.the}`,
    heldAll: (finale: Finale) => `Sus Pokémon se ven cuando todos los jugadores lleguen a ${finale.the}`,
  },
});

const finales = messages(FINALE_TEXT);

export function finaleText(scored: boolean): Finale {
  return scored ? finales.weapon : finales.league;
}

export function combatsLabel(best: number | null): string {
  return best === null ? t.none : t.combats(best);
}

export function Pips({ won, size = "md" }: { won: number; size?: "sm" | "md" | "lg" }) {
  return (
    <span aria-hidden="true" className={cn("flex", size === "sm" ? "gap-0.75" : size === "md" ? "gap-1" : "gap-1.5")}>
      {Array.from({ length: LEAGUE_COMBATS }, (_, at) => (
        <span
          key={at}
          className={cn(
            "box-border",
            size === "sm" ? "size-3.5 rounded-sm border-2" : size === "md" ? "size-4.5 rounded-[5px] border-3" : "size-6.5 rounded-[7px] border-3",
            at < won ? cn("border-ink", at === LEAGUE_COMBATS - 1 ? "bg-yellow" : "bg-cyan") : "border-cell-hi bg-ink",
          )}
        />
      ))}
    </span>
  );
}

type Editing = { mode: "log" } | { mode: "edit"; one: LeagueTry };

const ROOM_FILL = ["var(--type-ice)", "var(--type-fighting)", "var(--type-ghost)", "var(--type-dragon)", "var(--yellow)"];

function roomNames(game: string | null): string[] {
  return (game ?? "").startsWith("Pokémon Añil") ? t.anilRooms : Array.from({ length: LEAGUE_COMBATS }, (_, at) => t.combat(at + 1));
}

function when(at: string): string {
  return new Date(at).toLocaleDateString(locale, { day: "numeric", month: "short" });
}

const TRACK = "grid grid-cols-5 gap-1 sm:gap-1.5";

export function Tries({ league, me, nameOf, onChange }: { league: LeaguePage; me: string | null; nameOf: (id: string) => string; onChange: (page: LeaguePage) => void }) {
  const [open, setOpen] = useState<string | null>(me);
  const [editing, setEditing] = useState<Editing | null>(null);
  const canLog = league.admin || me !== null;
  const finale = finaleText(league.scored);
  const held = (league.enrolled ? t.heldYou : t.heldAll)(finale);
  const rooms = roomNames(league.game);
  const rows = league.standings
    .map((row) => {
      const tries = league.tries.filter((one) => one.player === row.player);
      return { player: row.player, tries, best: tries.find((one) => one.best) ?? null };
    })
    .sort((x, y) => (y.best?.combatsWon ?? -1) - (x.best?.combatsWon ?? -1));
  const fame = rows.filter((row) => row.best?.combatsWon === LEAGUE_COMBATS).sort((x, y) => x.best!.at.localeCompare(y.best!.at));
  return (
    <>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <h2 className="m-0 font-heading text-[2.5rem] leading-none font-normal sm:text-5xl">{finale.name}</h2>
        {canLog && (
          <Button variant="go" onClick={() => setEditing({ mode: "log" })} className="w-full pb-1 text-[1.5625rem] sm:ml-auto sm:min-h-13 sm:w-auto sm:px-5 sm:text-[1.625rem]">
            <Plus className="size-3.5" strokeWidth={4} />
            {t.log}
          </Button>
        )}
      </div>
      {fame.length > 0 && (
        <section aria-labelledby="fame-title" className="flex flex-col gap-3 sm:gap-4">
          <h3 id="fame-title" className="m-0 flex items-center gap-2.5 font-heading text-3xl font-normal text-yellow sm:text-4xl">
            <PixelIcon name="cup" className="size-6 animate-track-bob drop-shadow-[0_3px_0_var(--ink)] motion-reduce:animate-none sm:size-7" />
            {t.fame}
          </h3>
          <ol className="m-0 grid list-none grid-cols-1 gap-3 p-0 min-[30rem]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {fame.map(({ player, best }, entry) => {
              const name = nameOf(player);
              return (
                <li key={player} className="flex flex-col gap-3 rounded-2xl border-3 border-trophy-rim bg-yellow/6 p-3 sm:p-3.5">
                  <span className="flex items-center gap-2.5">
                    <PlayerBadge name={name} colour={playerColour(name)} size="sm" />
                    <span className="flex min-w-0 flex-col leading-none">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate font-heading text-[1.75rem]">{name}</span>
                        {player === me && <span className="rounded-sm bg-yellow px-1.5 font-heading text-sm text-ink">{t.you}</span>}
                      </span>
                      <span className="font-heading text-base text-muted-foreground">{t.entry(entry + 1, best!.number, when(best!.at))}</span>
                    </span>
                  </span>
                  {best!.members === null ? (
                    <p className="m-0 flex aspect-[3/2] items-center justify-center rounded-xl border-2 border-dashed border-trophy-rim px-3 text-center font-heading text-lg text-subtle">{held}</p>
                  ) : (
                    <ul className="m-0 grid list-none grid-cols-3 gap-1.5 p-0">
                      {best!.members.map((member, at) => (
                        <li key={at} className="relative aspect-square overflow-hidden rounded-lg bg-ink/35">
                          {member.sprite ? (
                            <img
                              src={member.sprite}
                              alt={member.fell ? t.fellIn(member.name, member.fell) : member.name}
                              width={96}
                              height={96}
                              className={cn("absolute inset-0 size-full object-contain [image-rendering:pixelated]", member.fell && "opacity-45 grayscale")}
                            />
                          ) : (
                            <span className="absolute inset-0 grid place-items-center px-1 text-center text-xs font-bold text-muted-foreground">{member.name}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}
      <section aria-labelledby="gauntlet-title" className="flex flex-col">
        <h3 id="gauntlet-title" className="sr-only">
          {t.tries(finale)}
        </h3>
        <div aria-hidden="true" className="hidden items-end gap-4 pb-2 sm:grid sm:grid-cols-[minmax(10rem,14rem)_minmax(0,1fr)_7.5rem]">
          <span />
          <span className={TRACK}>
            {rooms.map((room, at) => (
              <span key={room} className="flex items-center gap-1.5 font-heading text-lg text-subtle">
                <span className="size-3 rounded-[3px] border-2 border-ink" style={{ background: ROOM_FILL[at] }} />
                {room}
              </span>
            ))}
          </span>
          <span />
        </div>
        {rows.map(({ player, tries, best }) => {
          const name = nameOf(player);
          const won = best?.combatsWon ?? 0;
          const shown = open === player && tries.length > 0;
          return (
            <div key={player} className={cn("border-t-2 border-border/60", player === me && "bg-yellow/6")}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-1 py-3 sm:grid-cols-[minmax(10rem,14rem)_minmax(0,1fr)_7.5rem] sm:gap-4 sm:py-3.5">
                <span className="flex min-w-0 items-center gap-2.5">
                  <PlayerBadge name={name} colour={playerColour(name)} size="sm" />
                  <span className="truncate font-heading text-[1.625rem] leading-none sm:text-[1.75rem]">{name}</span>
                  {player === me && <span className="rounded-sm bg-yellow px-1.5 font-heading text-sm text-ink sm:text-base">{t.you}</span>}
                </span>
                <span className="col-span-2 row-start-2 flex flex-col gap-1 sm:col-span-1 sm:col-start-2 sm:row-start-1">
                  <span className={TRACK}>
                    {rooms.map((room, at) => {
                      const cleared = at < won;
                      const fell = best !== null && at === won;
                      return (
                        <span
                          key={room}
                          title={room}
                          className={cn(
                            "grid h-9 place-items-center rounded-md border-3 font-heading text-lg leading-none sm:h-11 sm:text-xl",
                            cleared ? "border-ink text-white shadow-[inset_0_-5px_0_var(--edge)]" : fell ? "border-dashed border-destructive text-destructive" : "border-cell bg-ink/30 text-faint",
                            cleared && at === LEAGUE_COMBATS - 1 && "text-ink",
                          )}
                          style={cleared ? { background: ROOM_FILL[at] } : undefined}
                        >
                          {cleared ? at === LEAGUE_COMBATS - 1 ? <PixelIcon name="cup" className="size-5 sm:size-6" /> : <Check /> : fell ? "✕" : ""}
                        </span>
                      );
                    })}
                  </span>
                  <span className="sr-only">{best ? t.combats(won) : t.none}</span>
                </span>
                <span className="flex items-center justify-end gap-2.5">
                  <span className="font-heading text-lg whitespace-nowrap text-muted-foreground sm:text-xl">{tries.length ? t.count(tries.length) : t.none}</span>
                  {tries.length > 0 && (
                    <button
                      type="button"
                      aria-expanded={shown}
                      aria-label={shown ? t.close(name) : t.open(name)}
                      onClick={() => setOpen(shown ? null : player)}
                      className="grid size-11 flex-none cursor-pointer place-items-center rounded-[10px] border-3 border-cell-hi bg-cell outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <svg width="16" height="12" viewBox="0 0 22 16" aria-hidden="true" className={cn("fill-primary", shown && "rotate-180")}>
                        <path d="M2 3h18l-9 11z" />
                      </svg>
                    </button>
                  )}
                </span>
              </div>
              {shown && (
                <div className="flex flex-col gap-2 pb-4 sm:gap-2.5 sm:pl-[calc(min(14rem,100%)+1rem)]">
                  {tries.map((one) => (
                    <TryCard key={one.id} one={one} name={name} held={held} canEdit={league.admin || one.player === me} onEdit={() => setEditing({ mode: "edit", one })} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>
      {editing && (
        <Suspense fallback={null}>
          <TryDialog
            number={league.number}
            finale={finale}
            editing={editing.mode === "edit" ? { one: editing.one, name: nameOf(editing.one.player) } : null}
            me={me}
            players={league.standings.map((row) => ({ id: row.player, name: nameOf(row.player) }))}
            admin={league.admin}
            onClose={() => setEditing(null)}
            onSaved={(page) => {
              onChange(page);
              setEditing(null);
            }}
          />
        </Suspense>
      )}
    </>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 8 8" aria-hidden="true" shapeRendering="crispEdges" className="size-4 fill-current drop-shadow-[0_2px_0_var(--ink)] sm:size-4.5">
      <path d="M6 1h1v1H6zM5 2h1v1H5zM4 3h1v1H4zM0 4h1v1H0zM3 4h1v1H3zM1 5h1v1H1zM2 5h1v1H2zM2 6h1v1H2z" />
    </svg>
  );
}

function TryCard({ one, name, held, canEdit, onEdit }: { one: LeagueTry; name: string; held: string; canEdit: boolean; onEdit: () => void }) {
  const actions = (
    <>
      {one.team && (
        <Link
          to="/teams/$id"
          params={{ id: one.team }}
          className="flex min-h-11 items-center font-heading text-[1.1875rem] text-primary no-underline outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-xl"
        >
          {t.team}
        </Link>
      )}
      {canEdit && (
        <Button aria-label={t.editLabel(name, one.number)} onClick={onEdit} className="min-h-9 px-2.5 text-lg sm:min-h-10 sm:px-3.5 sm:text-xl">
          {t.edit}
        </Button>
      )}
    </>
  );
  return (
    <div className={cn("flex flex-col gap-2 rounded-xl border-3 bg-card p-2.5 pb-3 sm:flex-row sm:items-center sm:gap-4.5 sm:px-3.5 sm:py-2.5", one.best ? "border-mult-2" : "border-border")}>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 sm:contents">
        <span className="flex items-baseline gap-2.5 leading-[1.1] sm:w-23 sm:flex-none sm:flex-col sm:gap-0">
          <span className="font-heading text-[1.4375rem] sm:text-2xl">{t.title(one.number)}</span>
          {one.best && <span className="font-heading text-base text-green sm:font-sans sm:text-[0.8125rem] sm:font-bold">{t.best}</span>}
        </span>
        <span className="sm:hidden">
          <Pips won={one.combatsWon} size="sm" />
        </span>
        <span className="hidden sm:block">
          <Pips won={one.combatsWon} size="md" />
        </span>
        <span className="sr-only">{t.combats(one.combatsWon)}</span>
        <span className="flex-1 sm:hidden" />
        <span className="flex items-center gap-2.5 sm:hidden">{actions}</span>
      </div>
      {one.members === null ? (
        <p className="m-0 flex min-h-12.5 items-center rounded-lg border-2 border-dashed bg-box px-3 py-1.5 font-heading leading-[1.15] text-lg text-subtle sm:min-h-15 sm:rounded-[10px] sm:text-xl">{held}</p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-6 gap-1 p-0 sm:flex">
          {one.members.map((member, at) => (
            <li
              key={at}
              className="relative flex h-12.5 items-center justify-center overflow-hidden rounded-lg border-2 bg-box sm:h-15 sm:w-17 sm:rounded-[10px]"
            >
              {member.sprite ? (
                <img
                  src={member.sprite}
                  alt={member.fell ? t.fellIn(member.name, member.fell) : member.name}
                  width={68}
                  height={68}
                  className={cn("block size-full object-contain [image-rendering:pixelated]", member.fell && "opacity-45 grayscale")}
                />
              ) : (
                <span className="px-1 text-center text-xs font-bold text-muted-foreground">{member.fell ? t.fellIn(member.name, member.fell) : member.name}</span>
              )}
              {member.fell && (
                <span aria-hidden="true" className="absolute right-0.5 bottom-0.5 h-4.25 min-w-4.25 rounded-sm bg-red px-0.75 text-center font-heading text-sm leading-4.25 text-white sm:right-0.75 sm:bottom-0.75 sm:h-5 sm:min-w-5 sm:rounded-[5px] sm:px-1 sm:text-base sm:leading-5">
                  {member.fell}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <span className="hidden flex-1 sm:block" />
      <span className="hidden items-center gap-3.5 sm:flex">{actions}</span>
    </div>
  );
}
