import { Link, useParams } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";
import { knownSpriteOfName } from "@/analysis/sprite";
import { AdminNav } from "@/components/admin-nav";
import { adminPage, AdminGameFrame } from "@/components/page-frames";
import { GiftForms, giftLabel } from "@/components/gift-forms";
import { MonSprite } from "@/components/pc/mon-sprite";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { fieldClass } from "@/components/controls";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { setAt } from "@/lib/admin-format";
import { money, playTime, syncedAgo } from "@/lib/records";
import { cn } from "@/lib/utils";
import type { BattleEnding } from "../../shared/feed";
import { describeAbility, describeNature } from "../../shared/describe";
import { messages } from "../../shared/i18n";
import { ACTION_REASON_MAX, type AdminGame, adminGame, type GameActionInput, type GameFlag, type TeamChange } from "../../shared/sync";

const t = messages({
  en: {
    failed: "Something went wrong",
    title: (name: string, series: string) => `${name}'s game in ${series}`,
    game: "Game",
    neverSynced: "This player's game has not synced yet.",
    lastSync: "Last sync",
    stateAt: "State written",
    package: "Package",
    minimum: (n: number | null) => (n === null ? "No minimum" : `Minimum v${n}`),
    settings: "Settings",
    version: (n: number | null) => (n === null ? "—" : `v${n}`),
    of: (current: number | null) => (current === null ? "The series holds no settings" : `Current v${current}`),
    answered: (n: number | null) => (n === null ? "No version answered yet" : `Last answer named v${n}`),
    lastEvent: "Last event",
    tournamentPc: "PC for the tournament",
    submitted: (at: string) => `Submitted ${at}`,
    notSubmitted: "Not submitted yet",
    lastReset: (at: string) => `The player reset their progress on ${at}: nothing dated before it is kept`,
    flags: "Flags",
    noFlags: "No flags",
    wipe: "Every Pokémon has fallen",
    wipeNote: (since: string) => `Nothing alive in the party or the PC · since ${since}`,
    oldSettings: "Uploads on old settings",
    oldSettingsNote: (running: number, current: number, since: string) => `Runs v${running}, current v${current} · since ${since}`,
    olderSave: "The site holds events the save does not count",
    olderSaveNote: (events: number, since: string) => `${events === 1 ? "1 event" : `${events} events`} above the save's own count · the first on ${since}`,
    olderSaveDeaths: "Deaths among them",
    olderSaveCause: "An older copy of the save was put back, which undoes them in the game, another save was played with no reset, or the PC's clock was set back, which undoes nothing: all three leave the same mark. Everything the site holds still counts.",
    missingDeaths: "The game counts more deaths than the site",
    missingDeathsNote: (game: number, site: number) => `${game} in the game, ${site} on the site`,
    missingDeathsCause: "The site never got some of them, or the player reset their progress and went on with the old save. The run's points count only the site's.",
    unfinished: { wild: "Started a wild battle and never ended it", trainer: "Started a trainer battle and never ended it" },
    unsaved: { wild: "Ended a wild battle the game never saved", trainer: "Ended a trainer battle the game never saved" },
    endings: { won: "won", lost: "lost", fled: "ended in a getaway", caught: "ended in a capture", drawn: "drawn", aborted: "cut short" } satisfies Record<BattleEnding, string>,
    unfinishedNote: (foes: string, map: string, at: string) => `Against ${foes} · ${map} · started ${at}`,
    unfinishedParty: "Party at the start",
    unfinishedCause: "The game was closed mid-battle, by the player, a crash or a power cut: all three leave the same mark. Nothing was taken off.",
    unsavedCause: "The game was closed after the battle and before its autosave, by the player, a crash or a power cut: all three leave the same mark. The save is from before the battle, and nothing was taken off.",
    hp: (hp: number, most: number) => `${hp}/${most} HP`,
    state: "State",
    trainer: "Trainer",
    money: "Money",
    badges: "Badges",
    time: "Play time",
    living: "Living",
    fainted: "Fainted",
    items: "Items",
    party: "Party",
    emptyParty: "No living Pokémon in the party",
    lv: (n: number | null) => (n === null ? "" : `Lv ${n}`),
    counters: "The game's own counters",
    livePc: "Live PC",
    deaths: "Deaths",
    actions: "Actions",
    actionsNote: "A revive or a gift reaches the game when it next starts, or within five minutes of play if it is open, and waits here until then. Once the player's run is over it counts for the tournament only when they submit their PC again. It applies on an idle map, outside battle, with a notice in game. A Pokémon goes to the party, or to the PC when the party is full or already holds its strong ones. One above the series' highest base stat total always goes to the PC and can't join a team.",
    noFainted: "No fainted Pokémon to revive",
    revive: "Revive",
    reason: "Reason",
    reasonNeeded: "Needed to revive, give or send anything",
    gift: "Gift",
    lockedTeam: "Locked team",
    waiting: "Waiting",
    queued: "Queued",
    revived: (name: string) => `Revive ${name}`,
    outcome: { waiting: "Waiting for the game", applied: "Applied", unapplied: "Not applied" },
    notInTournament: "Not in their tournament PC yet",
    actionNote: (by: string, at: string) => `${by} · ${at}`,
    closed: (at: string) => `closed ${at}`,
  },
  es: {
    failed: "Algo ha fallado",
    title: (name: string, series: string) => `Partida de ${name} en ${series}`,
    game: "Partida",
    neverSynced: "La partida de este jugador aún no se ha sincronizado.",
    lastSync: "Última sincronización",
    stateAt: "Estado escrito",
    package: "Paquete",
    minimum: (n: number | null) => (n === null ? "Sin mínimo" : `Mínimo v${n}`),
    settings: "Ajustes",
    version: (n: number | null) => (n === null ? "—" : `v${n}`),
    of: (current: number | null) => (current === null ? "La serie no tiene ajustes" : `Actual v${current}`),
    answered: (n: number | null) => (n === null ? "Aún no se ha respondido ninguna versión" : `La última respuesta dio la v${n}`),
    lastEvent: "Último evento",
    tournamentPc: "PC para el torneo",
    submitted: (at: string) => `Enviado el ${at}`,
    notSubmitted: "Aún sin enviar",
    lastReset: (at: string) => `El jugador reinició su progreso el ${at}: no se guarda nada anterior`,
    flags: "Avisos",
    noFlags: "Sin avisos",
    wipe: "Todos sus Pokémon han caído",
    wipeNote: (since: string) => `Nada vivo en el equipo ni en el PC · desde el ${since}`,
    oldSettings: "Sube con ajustes antiguos",
    oldSettingsNote: (running: number, current: number, since: string) => `Juega con la v${running}, la actual es la v${current} · desde el ${since}`,
    olderSave: "El sitio tiene eventos que la partida no cuenta",
    olderSaveNote: (events: number, since: string) => `${events === 1 ? "1 evento" : `${events} eventos`} por encima de la cuenta de la partida · el primero, el ${since}`,
    olderSaveDeaths: "Muertes entre ellos",
    olderSaveCause: "Se puso una copia anterior de la partida, que los deshace en el juego, se jugó otra partida sin reiniciar el progreso o se atrasó el reloj del PC, que no deshace nada: los tres casos dejan la misma marca. Todo lo que tiene el sitio sigue contando.",
    missingDeaths: "El juego cuenta más muertes que el sitio",
    missingDeathsNote: (game: number, site: number) => `${game} en el juego, ${site} en el sitio`,
    missingDeathsCause: "Al sitio no le llegaron algunas, o el jugador reinició su progreso y siguió con la partida vieja. Los puntos solo cuentan las del sitio.",
    unfinished: { wild: "Empezó un combate salvaje y no lo terminó", trainer: "Empezó un combate contra un entrenador y no lo terminó" },
    unsaved: { wild: "Terminó un combate salvaje que el juego no guardó", trainer: "Terminó un combate contra un entrenador que el juego no guardó" },
    endings: { won: "ganado", lost: "perdido", fled: "acabó en huida", caught: "acabó en captura", drawn: "empatado", aborted: "interrumpido" },
    unfinishedNote: (foes: string, map: string, at: string) => `Contra ${foes} · ${map} · empezó el ${at}`,
    unfinishedParty: "Equipo al empezar",
    unfinishedCause: "El juego se cerró en pleno combate, por el jugador, un fallo del juego o un corte de luz: los tres dejan la misma marca. No se ha descontado nada.",
    unsavedCause: "El juego se cerró tras el combate y antes de su autoguardado, por el jugador, un fallo del juego o un corte de luz: los tres dejan la misma marca. La partida es de antes del combate y no se ha descontado nada.",
    hp: (hp: number, most: number) => `${hp}/${most} PS`,
    state: "Estado",
    trainer: "Entrenador",
    money: "Dinero",
    badges: "Medallas",
    time: "Tiempo de juego",
    living: "Vivos",
    fainted: "Caídos",
    items: "Objetos",
    party: "Equipo",
    emptyParty: "No hay Pokémon vivos en el equipo",
    lv: (n: number | null) => (n === null ? "" : `Nv ${n}`),
    counters: "Contadores del propio juego",
    livePc: "PC en directo",
    deaths: "Muertes",
    actions: "Acciones",
    actionsNote: "Una reanimación o un regalo llega al juego la próxima vez que se abra, o en cinco minutos si ya está abierto, y hasta entonces espera aquí. Si la partida del jugador ya ha terminado, solo cuenta para el torneo cuando vuelva a enviar su PC. Se aplica en el mapa, fuera de combate, con un aviso en el juego. Un Pokémon va al equipo, o al PC si el equipo está lleno o ya lleva sus Pokémon fuertes. Uno que pase del total de estadísticas base máximo de la serie va siempre al PC y no puede entrar en ningún equipo.",
    noFainted: "No hay Pokémon caídos que reanimar",
    revive: "Reanimar",
    reason: "Motivo",
    reasonNeeded: "Hace falta para revivir, dar o enviar algo",
    gift: "Regalo",
    lockedTeam: "Equipo bloqueado",
    waiting: "En espera",
    queued: "En cola",
    revived: (name: string) => `Reanimar a ${name}`,
    outcome: { waiting: "Esperando al juego", applied: "Aplicada", unapplied: "No aplicada" },
    notInTournament: "Aún no está en su PC para el torneo",
    actionNote: (by: string, at: string) => `${by} · ${at}`,
    closed: (at: string) => `cerrada el ${at}`,
  },
});

const sectionClass = "flex flex-col gap-3 rounded-2xl border-3 bg-card p-4 sm:px-5.5 sm:py-5";

const headingClass = "m-0 font-heading text-3xl leading-none font-normal sm:text-[2.125rem]";

const linkClass = "font-heading text-xl text-primary no-underline hover:underline";

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

function Fact({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-xl border-2 border-cell bg-box px-3 py-2">
      <dt className="font-heading text-lg leading-none text-muted-foreground">{label}</dt>
      <dd className={cn("m-0 truncate font-heading text-2xl leading-tight text-white tabular-nums", className)}>{children}</dd>
    </div>
  );
}

type UnfinishedFight = Extract<GameFlag, { kind: "unfinished" }>["fight"];

function flagTitle(flag: GameFlag): string {
  if (flag.kind === "wipe") return t.wipe;
  if (flag.kind === "olderSave") return t.olderSave;
  if (flag.kind === "missingDeaths") return t.missingDeaths;
  return flag.kind === "oldSettings" ? t.oldSettings : (flag.fight.ended ? t.unsaved : t.unfinished)[flag.fight.battle];
}

function flagNote(flag: GameFlag): string {
  if (flag.kind === "wipe") return t.wipeNote(setAt(flag.since));
  if (flag.kind === "oldSettings") return t.oldSettingsNote(flag.running, flag.current, setAt(flag.since));
  if (flag.kind === "olderSave") return t.olderSaveNote(flag.events, setAt(flag.since));
  if (flag.kind === "missingDeaths") return t.missingDeathsNote(flag.game, flag.site);
  const note = t.unfinishedNote(flag.fight.foes.join(" + "), flag.fight.map, setAt(flag.since));
  return flag.fight.ended ? `${note} · ${t.endings[flag.fight.ended]}` : note;
}

function UnfinishedParty({ fight: { party, ended } }: { fight: UnfinishedFight }) {
  return (
    <>
      {party.length > 0 && (
        <span className="text-[0.8125rem] text-foreground">
          {t.unfinishedParty}: {party.map((mon) => `${mon.nickname} (${mon.species}, ${t.lv(mon.level)}) ${t.hp(mon.hp, mon.most)}`).join(" · ")}
        </span>
      )}
      <span className="text-[0.8125rem] text-subtle">{ended ? t.unsavedCause : t.unfinishedCause}</span>
    </>
  );
}

function UndoneDeaths({ deaths }: { deaths: Extract<GameFlag, { kind: "olderSave" }>["deaths"] }) {
  return (
    <>
      {deaths.length > 0 && (
        <span className="text-[0.8125rem] text-foreground">
          {t.olderSaveDeaths}: {deaths.map((mon) => `${mon.nickname} (${mon.species}, ${t.lv(mon.level)})`).join(" · ")}
        </span>
      )}
      <span className="text-[0.8125rem] text-subtle">{t.olderSaveCause}</span>
    </>
  );
}

function Flag({ flag }: { flag: GameFlag }) {
  return (
    <li className="flex flex-col gap-0.5 rounded-xl border-2 border-destructive bg-box px-3.5 py-2.5">
      <span className="font-heading text-2xl leading-none text-destructive">{flagTitle(flag)}</span>
      <span className="text-[0.8125rem] font-bold text-muted-foreground">{flagNote(flag)}</span>
      {flag.kind === "olderSave" && <UndoneDeaths deaths={flag.deaths} />}
      {flag.kind === "missingDeaths" && <span className="text-[0.8125rem] text-subtle">{t.missingDeathsCause}</span>}
      {flag.kind === "unfinished" && <UnfinishedParty fight={flag.fight} />}
    </li>
  );
}

function GameSection({ loaded }: { loaded: AdminGame }) {
  const game = loaded.game;
  if (!game) return <p className="m-0 text-sm text-muted-foreground">{t.neverSynced}</p>;
  const behind = loaded.current !== null && (game.settings === null || game.settings < loaded.current);
  const outdated = loaded.minimum !== null && (game.package === null || game.package < loaded.minimum);
  return (
    <dl className="m-0 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
      <Fact label={t.lastSync}>
        <time dateTime={game.syncedAt} title={setAt(game.syncedAt)}>
          {syncedAgo(game.syncedAt)}
        </time>
      </Fact>
      <Fact label={t.stateAt}>
        <time dateTime={game.stateAt}>{setAt(game.stateAt)}</time>
      </Fact>
      <Fact label={t.settings} className={behind ? "text-destructive" : "text-stat-up"}>
        {t.version(game.settings)}
        <span className="ml-2 font-sans text-[0.8125rem] font-bold text-muted-foreground">{t.of(loaded.current)}</span>
      </Fact>
      <Fact label={t.package} className={outdated ? "text-destructive" : undefined}>
        {t.version(game.package)}
        <span className="ml-2 font-sans text-[0.8125rem] font-bold text-muted-foreground">{t.minimum(loaded.minimum)}</span>
      </Fact>
      <Fact label={t.lastEvent}>{game.lastEvent ?? "—"}</Fact>
      {loaded.tournamentPc && (
        <Fact label={t.tournamentPc} className={loaded.tournamentPc.at ? "text-stat-up" : "text-muted-foreground"}>
          {loaded.tournamentPc.at ? t.submitted(setAt(loaded.tournamentPc.at)) : t.notSubmitted}
        </Fact>
      )}
      <p className="m-0 text-[0.8125rem] text-subtle sm:col-span-2 lg:col-span-5">{t.answered(game.answered)}</p>
    </dl>
  );
}

function StateSection({ game }: { game: NonNullable<AdminGame["game"]> }) {
  const { state } = game;
  const counters = Object.entries(state.counters);
  return (
    <>
      <dl className="m-0 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        <Fact label={t.trainer}>{state.trainer.name ?? "—"}</Fact>
        <Fact label={t.money}>{money(state.trainer.money)}</Fact>
        <Fact label={t.badges}>
          {state.trainer.badges.filter(Boolean).length}/{state.trainer.badges.length}
        </Fact>
        <Fact label={t.time}>{playTime(state.playTime)}</Fact>
        <Fact label={t.living}>{state.living}</Fact>
        <Fact label={t.fainted}>{state.fainted}</Fact>
        <Fact label={t.items}>{state.items}</Fact>
      </dl>
      <h3 className="m-0 font-heading text-2xl font-normal text-muted-foreground">{t.party}</h3>
      {state.party.length === 0 ? (
        <p className="m-0 text-sm text-muted-foreground">{t.emptyParty}</p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 lg:grid-cols-6">
          {state.party.map((mon, index) => (
            <li key={index} className="flex min-w-0 items-center gap-2 rounded-xl border-2 border-cell bg-box p-2">
              <MonSprite mon={{ sprite: knownSpriteOfName(mon.species) }} className="size-12 flex-none" />
              <span className="flex min-w-0 flex-col">
                <span className={cn("truncate font-heading text-xl leading-tight", mon.shiny && "text-warning")}>{mon.nickname ?? mon.species}</span>
                <span className="truncate text-xs font-bold text-muted-foreground">
                  {mon.species} {t.lv(mon.level)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {counters.length > 0 && (
        <p className="m-0 text-[0.8125rem] text-subtle">
          {t.counters}: {counters.map(([name, value]) => `${name} ${value}`).join(" · ")}
        </p>
      )}
    </>
  );
}

const monName = (mon: AdminGame["actions"][number]["pokemon"]) => mon?.nickname ?? mon?.species ?? "?";

function changeLabel(change: TeamChange): string {
  return change.kind === "changeAbility" ? describeAbility(change.ability).name : (describeNature(change.nature)?.name ?? change.nature);
}

function ActionsSection({ loaded, path, busy, onAct }: { loaded: AdminGame; path: string; busy: boolean; onAct: (action: GameActionInput) => Promise<boolean> }) {
  const [reason, setReason] = useState("");
  const said = reason.trim();
  const act = async (action: GameActionInput) => {
    const done = await onAct(action);
    if (done) setReason("");
    return done;
  };
  return (
    <>
      <p className="m-0 text-[0.8125rem] text-subtle sm:text-sm">{t.actionsNote}</p>
      <label className="flex flex-col gap-1.5 text-sm font-bold text-muted-foreground">
        {t.reason}
        <input value={reason} placeholder={t.reasonNeeded} maxLength={ACTION_REASON_MAX} onChange={(event) => setReason(event.target.value)} className={`${fieldClass} w-full`} />
      </label>
      {loaded.fainted.length === 0 ? (
        <div className="flex min-h-15 items-center justify-center rounded-xl border-3 border-dashed font-heading text-2xl text-muted-foreground sm:min-h-18 sm:text-[1.625rem]">{t.noFainted}</div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {loaded.fainted.map((mon, index) => {
            const name = mon.nickname ?? mon.species ?? "?";
            return (
              <li key={`${mon.personalId ?? "none"}-${index}`} className="flex flex-col gap-2.5 rounded-xl border-2 border-feed-death-rim bg-box p-3 sm:min-h-16.5 sm:flex-row sm:items-center sm:gap-3.5 sm:py-2 sm:pr-3 sm:pl-3.5">
                <MonSprite mon={{ sprite: knownSpriteOfName(mon.species ?? "") }} className="size-12 flex-none opacity-55 grayscale" />
                <span className="flex min-w-0 flex-1 items-baseline gap-2.5">
                  <span className="truncate font-heading text-[1.5625rem] leading-none sm:text-[1.75rem]">{name}</span>
                  <span className="flex-none text-[0.8125rem] font-bold text-muted-foreground">
                    {mon.species ?? "?"} {t.lv(mon.level)}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={t.revived(name)}
                  disabled={busy || !said || mon.waiting || mon.personalId === null}
                  onClick={() => mon.personalId !== null && void act({ kind: "revive", personalId: mon.personalId, reason: said })}
                  className={buttonVariants({ variant: "go", className: "min-w-36 px-4 text-[1.3125rem]" })}
                >
                  {mon.waiting ? t.waiting : t.revive}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <GiftForms path={path} busy={busy} unsaid={!said} onGive={(gift) => act({ ...gift, reason: said })} />
      {loaded.actions.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {loaded.actions.map((action) => (
            <li key={action.id} className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 rounded-xl border-2 border-cell bg-box px-3.5 py-2">
              <span className="font-heading text-xl leading-none">
                {action.gift ? `${t.gift} · ${giftLabel(action.gift)}` : action.change ? `${t.lockedTeam} · ${monName(action.pokemon)} → ${changeLabel(action.change)}` : `${t.revive} · ${monName(action.pokemon)}`}
              </span>
              <span className={cn("text-[0.8125rem] font-bold", action.outcome === "applied" ? "text-green" : action.outcome === "unapplied" ? "text-destructive" : "text-warning")}>
                {t.outcome[action.outcome ?? "waiting"]}
                {action.failure ? ` · ${action.failure}` : ""}
              </span>
              {action.reason && <span className="text-[0.8125rem] text-subtle">“{action.reason}”</span>}
              {loaded.tournamentPc && action.notInPc && <span className="text-[0.8125rem] font-bold text-warning">{t.notInTournament}</span>}
              <span className="text-xs font-bold text-muted-foreground">
                {t.queued} {t.actionNote(action.by, setAt(action.at))}
                {action.closedAt ? ` · ${t.closed(setAt(action.closedAt))}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function AdminGamePage() {
  const { id, player } = useParams({ from: "/admin/series/$id/players/$player" });
  const path = `/admin/series/${encodeURIComponent(id)}/players/${encodeURIComponent(player)}/game`;
  const [loaded, setLoaded] = useState<AdminGame | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function queue(action: GameActionInput): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      setLoaded(await api(`${path}/actions`, adminGame, { body: action }));
      return true;
    } catch (caught) {
      setError(message(caught));
      return false;
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    setLoaded(null);
    setError(null);
    api(path, adminGame).then(setLoaded, (caught: unknown) => setError(message(caught)));
  }, [path]);

  if (!loaded && error) {
    return (
      <main className={adminPage}>
        <AdminNav />
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      </main>
    );
  }
  if (!loaded) return <AdminGameFrame />;
  return (
    <main className={adminPage}>
      <h1 className="sr-only">{t.title(loaded.player.name, loaded.series.name)}</h1>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4.5">
        <AdminNav />
        <span className="min-w-0 truncate font-heading text-2xl text-white max-sm:hidden sm:text-[1.625rem]">
          <span aria-hidden="true" className="mr-4 text-faint">
            ›
          </span>
          <Link to="/admin/series/$id" params={{ id: loaded.series.id }} className="text-white no-underline hover:text-primary">
            {loaded.series.name}
          </Link>
          <span aria-hidden="true" className="mx-4 text-faint">
            ›
          </span>
          {loaded.player.name}
        </span>
      </div>
      <section aria-labelledby="game-title" className={sectionClass}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <PlayerBadge name={loaded.player.name} colour={playerColour(loaded.player.name)} size="xs" />
          <h2 id="game-title" className={cn(headingClass, "flex-1")}>
            {t.game}
          </h2>
          {loaded.game && (
            <Link to="/players/$player/series/$number/pc" params={{ player: loaded.player.id, number: String(loaded.series.number) }} className={linkClass}>
              {t.livePc}
            </Link>
          )}
          <Link to="/admin/series/$id/players/$player/deaths" params={{ id: loaded.series.id, player: loaded.player.id }} className={linkClass}>
            {t.deaths}
          </Link>
        </div>
        <GameSection loaded={loaded} />
        {loaded.reset && <p className="m-0 text-[0.8125rem] font-bold text-warning">{t.lastReset(setAt(loaded.reset))}</p>}
      </section>
      <section aria-labelledby="flags-title" className={sectionClass}>
        <h2 id="flags-title" className={headingClass}>
          {t.flags}
        </h2>
        {loaded.flags.length === 0 ? (
          <div className="flex min-h-15 items-center justify-center rounded-xl border-3 border-dashed font-heading text-2xl text-muted-foreground sm:min-h-18 sm:text-[1.625rem]">{t.noFlags}</div>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {loaded.flags.map((flag) => (
              <Flag key={flag.kind === "unfinished" ? flag.id : flag.kind} flag={flag} />
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="actions-title" className={sectionClass}>
        <h2 id="actions-title" className={headingClass}>
          {t.actions}
        </h2>
        {error && (
          <p role="alert" className="m-0 text-sm text-destructive">
            {error}
          </p>
        )}
        <ActionsSection loaded={loaded} path={path} busy={busy} onAct={queue} />
      </section>
      {loaded.game && (
        <section aria-labelledby="state-title" className={sectionClass}>
          <h2 id="state-title" className={headingClass}>
            {t.state}
          </h2>
          <StateSection game={loaded.game} />
        </section>
      )}
    </main>
  );
}
