import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, ClipboardCheck, ClipboardCopy, CopyPlus, Ellipsis, Lock, Monitor, Plus, SlidersHorizontal, Trash2, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { toolPage } from "@/components/page";
import { MiniSeta } from "@/components/pc/bag";
import { Summary } from "@/components/pc/summary";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PLAYER_FILL, PlayerBadge, playerColour } from "@/components/player-badge";
import { useMediaQuery } from "@/hooks/use-media-query";
import { api } from "@/lib/api";
import { setAt } from "@/lib/admin-format";
import { recountTeamsToBuild } from "@/lib/teams-to-build";
import { GameIconsProvider } from "@/lib/item-icons";
import { cn } from "@/lib/utils";
import { TeamFrame, TeamsBackLink } from "@/components/page-frames";
import { AddDialog } from "@/teams/components/add-dialog";
import { CompareStatsButton } from "@/teams/components/stats-compare-button";
import { SetEditor } from "@/teams/components/free-member";
import { AbilityEditor, ItemEditor, NatureEditor, segButton, segTrack } from "@/teams/components/editors";
import { EmptyCard, MemberCard, type Focus } from "@/teams/components/member-card";
import { MemberRow } from "@/teams/components/member-row";
import { MoveEditor } from "@/teams/components/move-picker";
import { PasteDialog } from "@/teams/components/paste-dialog";
import { SavedSets } from "@/teams/components/saved-sets";
import { applyEverywhere, applySet, buildOf } from "@/teams/sets";
import { savedSets, type SavedSet } from "../../shared/set";
import { MonTagBar, TagRow } from "@/teams/components/tags";
import { useTags } from "@/teams/tags";
import { pokemonKey, speciesKey, withStanding } from "../../shared/tags";
import { AnyMark, SnapshotMenu } from "@/teams/components/snapshot-menu";
import { preloadGraph, SheetAnalysis } from "@/teams/components/sheet-analysis";
import { currentAbility } from "../../shared/mon";
import { liveSlots, memberMon } from "@/teams/dex";
import { asSet, holding, type Held } from "@/teams/summary";
import { EMPTY_SHEET, formatMoney, freeCount, giveItem, isFree, lastFilled, moneyLeft, natureFrom, overspentOn, ownMon, ownOf, paysAbility, paysNature, putFree, putMember, removeMember, resized, setAbility, setNickname, setasLeft, setFree, setMove, setNature, spreadShown, takeItem, usedBy, PICK_SIZE, TEAM_SIZE, TEAM_SIZES, type Slots, type Stocks } from "@/teams/team";
import { analysedSlots, filledAt, loadPick, pickedOf, savePick, togglePicked, type Pick, type Scope } from "@/teams/pick";
import { ANY_POKEMON, showdownTeam } from "@/teams/showdown";
import { hasToggle, teamDone, teamKind, teamMade, teamPage, teamName, NICKNAME_MAX, type TeamLeague, type TeamPage, type TeamRival, type TeamSource, type TeamSourceRow } from "../../shared/team";
import { PixelIcon } from "@/components/pixel-icon";
import { baseTotal, speciesTags } from "../../shared/dex";
import { describeMember } from "../../shared/species";
import { lockNeeds } from "../../shared/league";
import { MOVE_RULE_LABELS, MOVE_RULES, type FreePool, type MoveRule, type TeamPool } from "../../shared/pool";
import { SelectField } from "@/components/select-field";
import { messages } from "../../shared/i18n";

const t = messages({
  en: {
    failed: "Something went wrong",
    deleted: "This team's snapshot was deleted",
    backSummary: "Back to the summary",
    backAnalysis: "Back to the analysis",
    members: "Members",
    analysis: "Analysis",
    summary: "Summary",
    editor: "Editor",
    ownerTeam: (owner: string) => `${owner}'s team`,
    onlyOwner: (owner: string) => `Only ${owner} can change this team`,
    viewOnly: "View only",
    paste: "Paste",
    settings: "Settings",
    more: "More",
    notSaved: (reason: string) => `Not saved: ${reason}`,
    teamView: "Team view",
    close: "Close",
    setasLeft: "Mini Setas left",
    noMoney: "No money in this snapshot",
    moneyLeft: "Money left for mints",
    remove: (label: string) => `Remove ${label}`,
    removeSource: "Remove this source",
    any: "Any Pokémon",
    removeAny: "Remove Any Pokémon",
    source: "Source",
    sources: (n: number) => `${n} sources`,
    overspent: "A source has spent more than it has",
    addSource: "Add a source",
    memberCount: (n: number) => `${n} members`,
    seenBy: "Seen by",
    private: "Private",
    public: "Public",
    privateTitle: "Only you and admins see it",
    publicTitle: "Every player sees it",
    moves: "Moves",
    analyse: "Analyse",
    all: (n: number) => `All ${n}`,
    pickN: (n: number) => `Pick ${n}`,
    pickedOf: (picked: number, of: number) => `${picked} of ${of} in`,
    rename: "Rename the team",
    renameMember: "Rename",
    nickname: "Nickname",
    nicknameHint: (original: string) => `Empty for ${original}`,
    teamName: "Team name",
    copied: "Copied",
    copyFailed: "Copy failed",
    copy: "Copy for Showdown",
    delete: "Delete",
    deleteName: (name: string) => `Delete ${name}?`,
    cancel: "Cancel",
    locked: "Locked",
    lockedTo: (to: string) => `Locked · ${to}`,
    tournament: "Tournament",
    lockIn: "Lock in",
    lockName: (name: string) => `Lock in ${name}?`,
    lockNote: "Once locked, nothing in it can change; only an admin can unlock it.",
    gameSpends: "The game then takes the Mini Setas and mints this team uses from your Bag and changes those Pokémon for good, the next time it is open and connected.",
    fillFirst: (need: number, size: number) => (need === size ? `Fill all ${size} slots to lock it in` : `Fill ${need} slots to lock it in`),
    round: (n: number) => `League round ${n}`,
    unlock: "Unlock",
    clone: "Clone",
    rivalPc: "Rival's PC",
    rivalAt: (name: string, milestone: string) => `${name}'s PC at ${milestone}`,
    rivalNotAt: (name: string, milestone: string) => `${name} has no PC at ${milestone} yet`,
    cloneTitle: "Copy it into a new team of yours to edit",
    fixedBy: (by: string | null, at: string) => (by ? `Fixed by ${by} · ${at}` : `Fixed · ${at}`),
    fixTitle: "An admin's change to its members while it stays locked",
    fixing: "Your changes to its members fix it in place; it stays locked",
    moved: "The team now uses the new PC you submitted",
    livePcChanged: "The live PC changed",
    dropped: (names: string) => `Out of the team, no longer alive in it: ${names}`,
    leftOut: (set: string) => `Left out of ${set}`,
  },
  es: {
    failed: "Algo ha fallado",
    deleted: "La captura de este equipo se borró",
    backSummary: "Volver al resumen",
    backAnalysis: "Volver al análisis",
    members: "Miembros",
    analysis: "Análisis",
    summary: "Resumen",
    editor: "Editor",
    ownerTeam: (owner: string) => `Equipo de ${owner}`,
    onlyOwner: (owner: string) => `Solo ${owner} puede cambiar este equipo`,
    viewOnly: "Solo lectura",
    paste: "Pegar",
    settings: "Ajustes",
    more: "Más",
    notSaved: (reason: string) => `No se ha guardado: ${reason}`,
    teamView: "Vista del equipo",
    close: "Cerrar",
    setasLeft: "Mini Setas restantes",
    noMoney: "No hay dinero en esta captura",
    moneyLeft: "Dinero restante para mentas",
    remove: (label: string) => `Quitar ${label}`,
    removeSource: "Quitar esta fuente",
    any: "Cualquier Pokémon",
    removeAny: "Quitar Cualquier Pokémon",
    source: "Fuente",
    sources: (n: number) => `${n} fuentes`,
    overspent: "Una fuente ha gastado más de lo que tiene",
    addSource: "Añadir una fuente",
    memberCount: (n: number) => `${n} miembros`,
    seenBy: "Lo ve",
    private: "Privado",
    public: "Público",
    privateTitle: "Solo tú y los administradores lo veis",
    publicTitle: "Lo ven todos los jugadores",
    moves: "Movimientos",
    analyse: "Analizar",
    all: (n: number) => `Los ${n}`,
    pickN: (n: number) => `Elegir ${n}`,
    pickedOf: (picked: number, of: number) => `${picked} de ${of} dentro`,
    rename: "Renombrar el equipo",
    renameMember: "Cambiar el mote",
    nickname: "Mote",
    nicknameHint: (original: string) => `Vacío para ${original}`,
    teamName: "Nombre del equipo",
    copied: "Copiado",
    copyFailed: "No se pudo copiar",
    copy: "Copiar para Showdown",
    delete: "Borrar",
    deleteName: (name: string) => `¿Borrar ${name}?`,
    cancel: "Cancelar",
    locked: "Bloqueado",
    lockedTo: (to: string) => `Bloqueado · ${to}`,
    tournament: "Torneo",
    lockIn: "Bloquear",
    lockName: (name: string) => `¿Bloquear ${name}?`,
    lockNote: "Una vez bloqueado no se puede cambiar nada; solo un administrador puede desbloquearlo.",
    gameSpends: "El juego quitará de tu mochila las Mini Setas y las mentas que usa este equipo y cambiará esos Pokémon para siempre, la próxima vez que esté abierto y con conexión.",
    fillFirst: (need: number, size: number) => (need === size ? `Llena los ${size} huecos para bloquearlo` : `Llena ${need} huecos para bloquearlo`),
    round: (n: number) => `Ronda de liga ${n}`,
    unlock: "Desbloquear",
    clone: "Clonar",
    rivalPc: "PC del rival",
    rivalAt: (name: string, milestone: string) => `PC de ${name} en ${milestone}`,
    rivalNotAt: (name: string, milestone: string) => `${name} aún no tiene PC en ${milestone}`,
    cloneTitle: "Cópialo en un equipo nuevo tuyo para editarlo",
    fixedBy: (by: string | null, at: string) => (by ? `Corregido por ${by} · ${at}` : `Corregido · ${at}`),
    fixTitle: "Un cambio de un administrador en sus miembros sin desbloquearlo",
    fixing: "Tus cambios en sus miembros lo corrigen tal cual; sigue bloqueado",
    moved: "El equipo usa ahora el nuevo PC que enviaste",
    livePcChanged: "El PC en directo ha cambiado",
    dropped: (names: string) => `Fuera del equipo, ya no siguen vivos en él: ${names}`,
    leftOut: (set: string) => `Se queda fuera de ${set}`,
  },
});

const FROM = "/teams/$id";

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

type Back = "ana" | "sum";

type Panel =
  | { t: "ana" }
  | { t: "sum"; slot: number }
  | { t: "item"; slot: number; back: Back }
  | { t: "ability"; slot: number; back: Back }
  | { t: "nature"; slot: number; back: Back }
  | { t: "move"; slot: number; at: number; back: Back }
  | { t: "set"; slot: number; back: Back }
  | { t: "sets"; slot: number; back: Back };

export function TeamBuilderPage() {
  const { id } = useParams({ from: FROM });
  const [page, setPage] = useState<TeamPage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [loads, setLoads] = useState(0);

  useEffect(() => {
    let live = true;
    setError(null);
    api(`/teams/${encodeURIComponent(id)}`, teamPage).then(
      (next) => live && setPage(next),
      (caught: unknown) => live && setError(message(caught)),
    );
    return () => {
      live = false;
    };
  }, [id, loads]);

  useEffect(() => setPage(null), [id]);

  if (error) {
    return (
      <main className={cn(toolPage, "py-7 sm:py-9")}>
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      </main>
    );
  }
  if (!page) return <TeamFrame />;
  if (page.sources.length === 0 && !page.anyPokemon) {
    return (
      <main className={cn(toolPage, "gap-4 pt-5")}>
        <TeamsBackLink />
        <h1 className="m-0 font-heading text-5xl leading-[0.85] font-normal">{page.name}</h1>
        <p className="m-0 rounded-2xl border-3 border-dashed border-cell-hi bg-box px-5 py-10 text-center font-heading text-3xl text-subtle">
          {t.deleted}
        </p>
      </main>
    );
  }
  return (
    <GameIconsProvider game={page.sources.find((source) => source.gameId !== null)?.gameId ?? null}>
      <Builder key={`${page.id}:${page.lockedAt}`} page={page} onReload={() => setLoads((n) => n + 1)} />
    </GameIconsProvider>
  );
}

function Builder({ page, onReload }: { page: TeamPage; onReload: () => void }) {
  const navigate = useNavigate();
  const wide = useMediaQuery("(min-width: 64rem)");
  const [sources, setSources] = useState<readonly TeamSource[]>(page.sources);
  const [anyPokemon, setAnyPokemon] = useState(page.anyPokemon);
  const [pool, setPool] = useState<TeamPool>(page.pool);
  const [freePool, setFreePool] = useState<FreePool>(page.freePool);
  const [hidden, setHidden] = useState(page.private);
  const movesGen = Math.min(pool.gen, pool.movesGen);
  const held = useMemo(() => holding(sources), [sources]);
  const stocks = useMemo(() => new Map(held.map((h) => [h.id, h])), [held]);
  const [name, setName] = useState(page.name);
  const [stored, setStored] = useState<Slots>(page.slots);
  const slots = useMemo(() => liveSlots(stored, stocks), [stored, stocks]);
  const [panel, setPanel] = useState<Panel>({ t: "ana" });
  const [adding, setAdding] = useState<number | null>(null);
  const [glow, setGlow] = useState<number | null>(null);
  const [tab, setTab] = useState<"members" | "analysis">("members");
  const [pasting, setPasting] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [pick, setPick] = useState<Pick>(() => loadPick(page.id));
  const [joining, setJoining] = useState(false);
  const [more, setMore] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const writes = useRef<Promise<unknown>>(Promise.resolve());
  const editable = page.canEdit || page.canFix;
  const owned = page.canEdit;
  const [sets, setSets] = useState<readonly SavedSet[]>([]);
  const [leftOut, setLeftOut] = useState<{ set: string; lines: string[] } | null>(null);
  const tags = useTags();

  function tagKeyOf(slot: number): string | null {
    const member = slots[slot];
    const mon = memberMon(member ?? null, stocks);
    if (!member || !mon) return null;
    if (isFree(member)) return speciesKey(member.species);
    const from = stocks.get(member.source);
    return from ? pokemonKey(from.player, from.id, mon) : null;
  }

  function seriesOf(slot: number): number | null {
    const member = slots[slot];
    if (!member) return null;
    return isFree(member) ? page.homeSeries : (stocks.get(member.source)?.series ?? null);
  }

  const linkedSet = (slot: number) => sets.find((set) => set.id === slots[slot]?.set && set.series === seriesOf(slot)) ?? null;

  function tagsOf(slot: number): string[] {
    const key = tagKeyOf(slot);
    const mon = memberMon(slots[slot] ?? null, stocks, page.homeLimit);
    if (!key || !mon) return [];
    return withStanding(linkedSet(slot)?.tags ?? tags.stored(key), mon.standing);
  }

  function setSetTags(set: SavedSet, next: string[] | null) {
    setSets((now) => now.map((one) => (one.id === set.id ? { ...one, tags: next } : one)));
    api(`/sets/${encodeURIComponent(set.id)}`, teamDone, { method: "PUT", body: { tags: next } }).catch((caught: unknown) => {
      setFailed(message(caught));
      setSetLoads((n) => n + 1);
    });
  }

  function tagBarOf(slot: number) {
    const key = tagKeyOf(slot);
    const mon = memberMon(slots[slot] ?? null, stocks, page.homeLimit);
    if (!key || !mon) return null;
    const set = linkedSet(slot);
    const stored = set?.tags ?? tags.stored(key);
    return (
      <TagRow
        label={set ? set.name : undefined}
        ids={withStanding(stored, mon.standing)}
        stored={stored}
        standing={mon.standing}
        onChange={(next) => (set ? setSetTags(set, next) : void tags.put(key, next).catch(() => undefined))}
      />
    );
  }
  const [setLoads, setSetLoads] = useState(0);

  useEffect(() => {
    if (!owned) return;
    let live = true;
    void writes.current.then(() =>
      api("/sets", savedSets).then(
        (next) => live && setSets(next),
        () => undefined,
      ),
    );
    return () => {
      live = false;
    };
  }, [owned, setLoads]);
  const fixed = page.league?.kind === "tournament" || page.league?.kind === "round";
  const size = slots.length;
  const pickMode = size > TEAM_SIZE && pick.scope === "six";
  const picked = pickedOf(slots, pick);
  const analysed = pickMode ? analysedSlots(slots, picked) : slots;

  useEffect(preloadGraph, []);

  function choosePick(next: Pick) {
    setPick(next);
    savePick(page.id, next);
  }

  function write(body: { slots?: Slots; name?: string; sources?: string[]; anyPokemon?: boolean; pool?: TeamPool; freePool?: FreePool; private?: boolean }, after?: () => Promise<void>) {
    writes.current = writes.current
      .then(async () => {
        await api(`/teams/${encodeURIComponent(page.id)}`, teamDone, { method: "PUT", body });
        await after?.();
      })
      .then(
        () => {
          setFailed(null);
          if (page.canFix) onReload();
        },
        async (caught: unknown) => {
          setFailed(message(caught));
          if (!sources.some((s) => s.milestone === null)) return;
          await api(`/teams/${encodeURIComponent(page.id)}`, teamPage).then(
            (next) => {
              setSources(next.sources);
              setStored(next.slots);
            },
            () => undefined,
          );
        },
      );
  }

  function removeSource(id: string) {
    const next = sources.filter((s) => s.id !== id);
    setSources(next);
    setStored(slots);
    write({ sources: next.map((s) => s.id), slots });
  }

  function chooseAny(next: boolean) {
    setAnyPokemon(next);
    setStored(slots);
    write({ anyPokemon: next, slots });
  }

  function addSource(row: TeamSourceRow) {
    setJoining(true);
    setStored(slots);
    write({ sources: [...sources.map((s) => s.id), row.id], slots }, async () => {
      try {
        const next = await api(`/teams/${encodeURIComponent(page.id)}`, teamPage);
        setSources(next.sources);
      } finally {
        setJoining(false);
      }
    });
  }

  function chooseHidden(next: boolean) {
    setHidden(next);
    write({ private: next });
  }

  function choosePool(next: TeamPool) {
    setPool(next);
    write({ pool: next });
  }

  function chooseFreePool(next: FreePool) {
    setFreePool(next);
    write({ freePool: next });
  }

  function save(next: Slots | null) {
    if (!next) return;
    setStored(next);
    write({ slots: next });
  }

  function show(next: Panel) {
    setGlow(null);
    setPanel(next);
  }

  const done = (from: Panel): Panel => ("back" in from && from.back === "sum" ? { t: "sum", slot: from.slot } : { t: "ana" });
  const backLabel = (from: Panel) => ("back" in from && from.back === "sum" ? t.backSummary : t.backAnalysis);
  const backOf = (slot: number): Back => (panel.t === "sum" && panel.slot === slot) || ("back" in panel && panel.back === "sum" && panel.slot === slot) ? "sum" : "ana";

  const focusOf = (slot: number): Focus => {
    if (panel.t === "ana" || panel.slot !== slot) return null;
    if (panel.t === "sum") return "look";
    if (panel.t === "move") return { move: panel.at };
    return panel.t;
  };

  async function pasted(next: Slots): Promise<string> {
    const made = await api("/teams", teamMade, { body: { sources: sources.map((s) => s.id), anyPokemon, slots: next, pool, freePool } });
    return made.id;
  }

  const sourceCount = held.length + (anyPokemon ? 1 : 0);

  const Member = wide ? MemberRow : MemberCard;
  const shown = (slot: number) => {
    const member = slots[slot];
    return member !== null && memberMon(member, stocks) !== null && (stocks.has(ownOf(member)?.source ?? "") || isFree(member));
  };
  const open = slots.map((_, slot) => slot).filter((slot) => !shown(slot));
  const cards = (
    <ol aria-label={t.members} className="m-0 grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-2 lg:grid-cols-1">
      {slots.map((member, slot) => {
        const mon = memberMon(member, stocks, page.homeLimit);
        const own = stocks.get(ownOf(member)?.source ?? "");
        if (!shown(slot) && slot !== open[0]) return null;
        return (
          <li key={slot} className="flex">
            {member && mon && (own || isFree(member)) ? (
              <Member
                member={member}
                mon={mon}
                from={own ? { owner: own.owner, colour: own.colour } : null}
                focus={focusOf(slot)}
                glow={glow === slot}
                editable={editable}
                pick={
                  pickMode
                    ? {
                        in: picked.includes(slot),
                        off: !picked.includes(slot) && picked.length >= PICK_SIZE,
                        onToggle: () => {
                          const next = togglePicked(picked, slot);
                          if (next) choosePick({ ...pick, slots: next });
                        },
                      }
                    : undefined
                }
                onLook={() => show(panel.t === "sum" && panel.slot === slot ? { t: "ana" } : { t: "sum", slot })}
                onItem={() => show({ t: "item", slot, back: backOf(slot) })}
                onAbility={() => show({ t: "ability", slot, back: backOf(slot) })}
                onNature={() => show({ t: "nature", slot, back: backOf(slot) })}
                natureFrom={natureFrom(slots, stocks, slot)}
                setaCost={paysAbility(ownOf(member), stocks) ? (own?.costs.abilitySetas ?? 0) : null}
                moveRule={pool.moves}
                freePool={freePool}
                onMove={(at) => show({ t: "move", slot, at, back: backOf(slot) })}
                onSet={() => show({ t: "set", slot, back: backOf(slot) })}
                saved={owned ? (linkedSet(slot)?.name ?? null) : undefined}
                tagBar={tagBarOf(slot)}
                onSaved={owned ? () => show({ t: "sets", slot, back: backOf(slot) }) : undefined}
                onRemove={() => {
                  show({ t: "ana" });
                  if (pick.slots?.includes(slot)) choosePick({ ...pick, slots: pick.slots.filter((at) => at !== slot) });
                  save(removeMember(slots, slot));
                }}
              />
            ) : (
              <EmptyCard editable={editable} open={open.length} on={adding === slot} onAdd={() => setAdding(slot)} />
            )}
          </li>
        );
      })}
    </ol>
  );

  const editor = panelBody();
  const analysis = (
    <>
      {size > TEAM_SIZE && <ScopeSwitch scope={pickMode ? "six" : "all"} filled={filledAt(slots).length} picked={picked.length} onScope={(scope) => choosePick({ ...pick, scope })} />}
      <SheetAnalysis slots={analysed} stocks={stocks} name={name} pool={pool} onPool={owned && !page.poolFixed ? choosePool : undefined} tagsOf={tagsOf} />
    </>
  );

  function panelBody() {
    if (panel.t === "ana") return null;
    const member = slots[panel.slot];
    const mon = memberMon(member, stocks, page.homeLimit);
    const own = stocks.get(ownOf(member)?.source ?? "");
    if (!member || !mon || (!own && !isFree(member))) return null;
    const sheet = own?.sheet ?? EMPTY_SHEET;
    if (panel.t === "sum") {
      const shown = asSet(mon, member, pool.moves);
      return (
        <>
          <div className="flex flex-none items-center px-2.5 pt-2">
            <button
              type="button"
              onClick={() => show({ t: "ana" })}
              className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border-none bg-transparent px-2 font-heading text-[1.375rem] text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
              {t.analysis}
            </button>
          </div>
          <Summary
            key={`${panel.slot}:${ownOf(member)?.source ?? "free"}:${mon.index}`}
            mon={shown}
            tms={own?.tms ?? []}
            gaps={own?.gaps ?? []}
            series={own?.series}
            title={(text) => {
              const original = isFree(member) ? null : (ownMon(member, stocks)?.nickname ?? null);
              return (
                <MemberTitle
                  key={panel.slot}
                  name={text}
                  original={original ?? mon.species.name}
                  editable={editable || page.canRename}
                  onRename={(next) => save(setNickname(slots, panel.slot, next, original))}
                />
              );
            }}
          >
            {tagKeyOf(panel.slot) && <MonTagBar tagKey={tagKeyOf(panel.slot)!} standing={mon.standing} />}
          </Summary>
        </>
      );
    }
    const back = () => show(done(panel));
    if (panel.t === "sets") {
      const slot = panel.slot;
      return (
        <SavedSets
          key={slot}
          mon={mon}
          build={buildOf(member, mon)}
          linked={sets.some((set) => set.id === member.set) ? (member.set ?? null) : null}
          sets={sets.filter((set) => set.species === member.species && set.series === seriesOf(slot))}
          series={seriesOf(slot)}
          teamId={page.id}
          pokemonTags={tags.stored(tagKeyOf(slot) ?? "")}
          standing={mon.standing}
          onTags={setSetTags}
          back={backLabel(panel)}
          onBack={back}
          onApply={(set) => {
            const applied = applySet(slots, stocks, slot, set, pool.moves);
            save(applied.slots);
            return applied.left;
          }}
          onSaved={(set) => {
            const linked = slots.map((one, at) => (at === slot && one ? { ...one, set: set.id } : one));
            setSets((now) => [...now.filter((one) => one.id !== set.id), set]);
            save(applyEverywhere(linked, stocks, set, pool.moves).slots);
          }}
          onChanged={() => setSetLoads((n) => n + 1)}
        />
      );
    }
    if (panel.t === "set") {
      if (!isFree(member) || !spreadShown(member)) return null;
      return <SetEditor key={panel.slot} member={member} back={backLabel(panel)} onBack={back} onChange={(set) => save(setFree(slots, panel.slot, set))} />;
    }
    if (panel.t === "item") {
      return (
        <ItemEditor
          key={panel.slot}
          sheet={sheet}
          slots={slots}
          stocks={stocks}
          slot={panel.slot}
          owner={own?.owner ?? ""}
          back={backLabel(panel)}
          onBack={back}
          onGive={(item) => {
            save(giveItem(own, slots, panel.slot, item));
            back();
          }}
          onTake={() => {
            save(takeItem(slots, panel.slot));
            back();
          }}
        />
      );
    }
    if (panel.t === "ability") {
      return (
        <AbilityEditor
          key={panel.slot}
          slots={slots}
          stocks={stocks}
          slot={panel.slot}
          back={backLabel(panel)}
          onBack={back}
          onPick={(ability) => {
            save(setAbility(slots, panel.slot, ability, isFree(member) ? null : currentAbility(mon)));
            back();
          }}
        />
      );
    }
    if (panel.t === "nature") {
      return (
        <NatureEditor
          key={panel.slot}
          slots={slots}
          stocks={stocks}
          slot={panel.slot}
          back={backLabel(panel)}
          onBack={back}
          onPick={(nature, current) => {
            save(isFree(member) ? setFree(slots, panel.slot, { nature }) : setNature(slots, panel.slot, nature, current));
            back();
          }}
        />
      );
    }
    return (
      <MoveEditor
        key={`${panel.slot}:${panel.at}`}
        sheet={sheet}
        mon={mon}
        movesGen={movesGen}
        rule={pool.moves}
        freePool={freePool}
        moves={member.moves}
        at={panel.at}
        back={backLabel(panel)}
        onBack={back}
        onPick={(move) => {
          save(setMove(slots, panel.slot, panel.at, move));
          back();
        }}
      />
    );
  }

  const summary = panel.t === "sum";
  const overspent = held.some((h) => overspentOn(slots, stocks, h.id));
  const sourceChips = (
    <>
      {held.map((h) => (
        <SourceChip
          key={h.id}
          held={h}
          setas={setasLeft(slots, stocks, h.id)}
          money={moneyLeft(slots, stocks, h.id)}
          buysMints={stocks.get(h.id)?.costs.mintPrice !== null}
          onRemove={owned && !fixed && sourceCount > 1 && usedBy(slots, h.id) === 0 ? () => removeSource(h.id) : undefined}
        />
      ))}
      {anyPokemon && <AnyChip onRemove={owned && !fixed && sourceCount > 1 && freeCount(slots) === 0 ? () => chooseAny(false) : undefined} />}
    </>
  );

  return (
    <main className={cn(toolPage, "gap-4 pt-4.5 pb-8 lg:pb-10")}>
      <div className="flex flex-none flex-wrap items-end gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-2">
          <TeamsBackLink />
          <div className="flex flex-wrap items-center gap-3.5">
            <Title name={name} editable={owned} onRename={(next) => {
              setName(next);
              write({ name: next });
            }} />
            {!page.mine && (
              <span className={cn("rounded-sm px-2 py-px font-heading text-xl text-ink", PLAYER_FILL[playerColour(page.owner.name) % PLAYER_FILL.length])}>{t.ownerTeam(page.owner.name)}</span>
            )}
            {!page.mine && !page.lockedAt && (
              <span title={t.onlyOwner(page.owner.name)} className="flex items-center gap-1.5 rounded-sm border-2 border-warning bg-warning-soft px-2 py-px font-heading text-xl text-warning-ink">
                <Lock className="size-4 text-warning" aria-hidden="true" />
                {t.viewOnly}
              </span>
            )}
            {page.lockedAt && <LockedBadge league={page.league} />}
            {page.fix && (
              <span title={t.fixTitle} className="font-heading text-lg text-muted-foreground">
                {t.fixedBy(page.fix.by, setAt(page.fix.at))}
              </span>
            )}
            {sourceCount > FOLD_AFTER ? (
              <SourcesFold held={held} anyPokemon={anyPokemon} over={overspent}>
                {sourceChips}
              </SourcesFold>
            ) : (
              sourceChips
            )}
            {owned && !fixed && <SourceMenu taken={held.map((h) => h.id)} busy={joining} onPick={addSource} onAny={anyPokemon ? undefined : () => chooseAny(true)} />}
          </div>
        </div>
        <div className="flex-1" />
        <div className="flex flex-wrap items-center gap-2.5">
          {page.canLock && (
            <LockButton
              id={page.id}
              name={name}
              filled={filledAt(slots).length}
              need={lockNeeds(
                page.league?.kind === "round" ? "round" : "tournament",
                size,
                page.sources[0]?.snapshot.pokemon.map((mon) => ({ tags: speciesTags(mon.species), total: baseTotal(mon.species) })) ?? null,
                page.strongLimit,
              )}
              size={size}
              spends={page.gameSpends && slots.some((member) => paysAbility(ownOf(member), stocks) || paysNature(ownOf(member), stocks))}
              settled={() => writes.current}
              onDone={onReload}
            />
          )}
          {page.rival && page.league?.kind === "round" && <RivalPc rival={page.rival} series={page.league.series} milestone={page.league.milestone} />}
          <CopyButton slots={slots} stocks={stocks} level={page.battleLevel} />
          <CompareStatsButton gen={pool.gen} sources={[{ kind: "team", id: page.id, name, slots, stocks }]} start="all" disabled={filledAt(slots).length === 0} />
          {page.canClone && <CloneButton id={page.id} />}
          {owned && !page.poolFixed && (
            <Popover>
              <PopoverTrigger className={buttonVariants({ className: "min-h-12" })}>
                <SlidersHorizontal className="size-4" aria-hidden="true" />
                {t.settings}
              </PopoverTrigger>
              <PopoverContent align="end" sideOffset={8} aria-label={t.settings} className="w-auto items-end gap-2.5 p-3">
                {page.mine && hasToggle(teamKind(page), page.lockedAt !== null) && <SeenSwitch hidden={hidden} onHidden={chooseHidden} />}
                {!fixed && <SizeSwitch size={size} least={lastFilled(slots)} onSize={(next) => save(resized(slots, next))} />}
                <MovesSwitch rule={pool.moves} capped={sources.some((s) => s.levelCap !== null)} onRule={(moves) => choosePool({ ...pool, moves })} />
              </PopoverContent>
            </Popover>
          )}
          {((owned && !fixed) || page.canUnlock) && (
            <Popover open={more} onOpenChange={setMore}>
              <PopoverTrigger aria-label={t.more} title={t.more} className={buttonVariants({ className: "min-h-12 px-3.5" })}>
                <Ellipsis className="size-5" aria-hidden="true" />
              </PopoverTrigger>
              <PopoverContent align="end" sideOffset={8} aria-label={t.more} className="w-56 gap-1 p-1.5">
                {owned && !fixed && (
                  <button
                    type="button"
                    onClick={() => {
                      setMore(false);
                      setPasting(true);
                    }}
                    className={menuItem}
                  >
                    <ClipboardCopy className="size-4" aria-hidden="true" />
                    {t.paste}
                  </button>
                )}
                {page.canUnlock && <UnlockButton id={page.id} onDone={onReload} />}
                {owned && !fixed && (
                  <button
                    type="button"
                    onClick={() => {
                      setMore(false);
                      setDeleting(true);
                    }}
                    className={cn(menuItem, "text-destructive")}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    {t.delete}
                  </button>
                )}
              </PopoverContent>
            </Popover>
          )}
          {owned && !fixed && <DeleteButton id={page.id} name={name} open={deleting} onOpenChange={setDeleting} />}
        </div>
      </div>
      {page.canFix && <p className="m-0 font-heading text-xl text-subtle">{t.fixing}</p>}
      {failed && (
        <p role="alert" className="m-0 text-destructive">
          {t.notSaved(failed)}
        </p>
      )}
      {page.mine && page.dropped.length > 0 && (
        <div role="status" className="flex flex-col gap-0.5 rounded-xl border-2 border-warning bg-warning-soft px-3.5 py-2 text-sm text-warning-ink">
          <span className="font-heading text-lg">{page.league === null ? t.livePcChanged : t.moved}</span>
          <span>{t.dropped(page.dropped.map((one) => one.nickname ?? describeMember(one.species, one.species).name).join(", "))}</span>
        </div>
      )}
      {leftOut && (
        <div role="status" className="flex items-start gap-3 rounded-xl border-2 border-warning bg-warning-soft px-3.5 py-2 text-sm text-warning-ink">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-heading text-lg">{t.leftOut(leftOut.set)}</span>
            {leftOut.lines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>
          <button
            type="button"
            aria-label={t.close}
            onClick={() => setLeftOut(null)}
            className="grid size-7 flex-none cursor-pointer place-items-center rounded-md border-none bg-transparent text-warning-ink outline-none hover:bg-warning/20 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {wide ? (
        <>
          {cards}
          <section aria-label={t.analysis} className="flex flex-col gap-2.5 rounded-[18px] border-3 bg-card px-4 pt-3 pb-4">
            {size > TEAM_SIZE && <ScopeSwitch scope={pickMode ? "six" : "all"} filled={filledAt(slots).length} picked={picked.length} onScope={(scope) => choosePick({ ...pick, scope })} />}
            <SheetAnalysis slots={analysed} stocks={stocks} name={name} pool={pool} onPool={owned && !page.poolFixed ? choosePool : undefined} tagsOf={tagsOf} roomy />
          </section>
        </>
      ) : (
        <>
          <div role="tablist" aria-label={t.teamView} className={cn(segTrack, "w-full")}>
            {(
              [
                ["members", t.members],
                ["analysis", t.analysis],
              ] as const
            ).map(([value, label]) => (
              <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)} className={cn(segButton(tab === value), "flex-1 text-[1.4375rem]")}>
                {label}
              </button>
            ))}
          </div>
          {tab === "members" ? (
            cards
          ) : (
            <section aria-label={t.analysis} className="flex min-h-[80svh] flex-col gap-2.5 rounded-[18px] border-3 bg-card px-3.5 pt-3 pb-3.5">
              {analysis}
            </section>
          )}
        </>
      )}
      <Dialog open={editor !== null} onOpenChange={(open) => !open && show({ t: "ana" })}>
        <DialogContent
          showCloseButton={false}
          aria-describedby={undefined}
          className={cn(
            "top-0 flex h-svh max-w-none translate-y-0 flex-col gap-2.5 rounded-none bg-card p-0 ring-0 sm:max-w-none",
            wide ? "right-0 left-auto w-[clamp(30rem,34vw,42rem)] translate-x-0 border-0 border-l-3 border-primary" : "inset-0 left-0 w-screen translate-x-0 border-0",
          )}
        >
          <DialogTitle className="sr-only">{summary ? t.summary : t.editor}</DialogTitle>
          <div className={cn("flex min-h-0 flex-1 flex-col gap-2.5", !summary && "px-4 pt-4 pb-5")}>{editor}</div>
          {summary && (
            <DialogPrimitive.Close
              aria-label={t.close}
              className="absolute top-3 right-3 grid size-10 cursor-pointer place-items-center rounded-[10px] border-3 border-cell-hi bg-cell text-subtle outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <X className="size-5" aria-hidden="true" />
            </DialogPrimitive.Close>
          )}
        </DialogContent>
      </Dialog>
      {editable && (
        <AddDialog
          team={{ id: page.id, name }}
          slot={adding}
          slots={slots}
          stocks={stocks}
          sources={held}
          anyPokemon={anyPokemon}
          pool={pool}
          freePool={freePool}
          sets={owned ? sets : []}
          homeSeries={page.homeSeries}
          homeLimit={page.homeLimit}
          onSetTags={owned ? setSetTags : undefined}
          onFreePool={owned && !page.poolFixed ? chooseFreePool : setFreePool}
          onClose={() => setAdding(null)}
          onPut={(slot, mon, source, set) => {
            const put = putMember(slots, slot, mon, source);
            const applied = set ? applySet(put, stocks, slot, set, pool.moves) : { slots: put, left: [] };
            setLeftOut(set && applied.left.length > 0 ? { set: set.name, lines: applied.left } : null);
            save(applied.slots);
            setAdding(null);
            setPanel({ t: "ana" });
            setGlow(slot);
          }}
          onPutFree={(slot, member) => {
            save(putFree(slots, slot, member));
            setAdding(null);
            setPanel({ t: "ana" });
            setGlow(slot);
          }}
        />
      )}
      {owned && (
        <PasteDialog
          stocks={stocks}
          any={anyPokemon ? ANY_POKEMON : null}
          rule={pool.moves}
          open={pasting}
          onOpenChange={setPasting}
          onImport={pasted}
          onOpen={(made) => void navigate({ to: FROM, params: { id: made } })}
        />
      )}
    </main>
  );
}

const LOCKED_BADGE = "flex min-h-8.5 items-center gap-2 rounded-lg border-3 border-trophy-rim bg-trophy pr-3 pl-2.5 font-heading text-xl text-yellow";

const LOCKED_LINK = "outline-none hover:border-primary focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/50";

function LockedBadge({ league }: { league: TeamLeague | null }) {
  const label = league?.kind === "tournament" ? t.lockedTo(t.tournament) : league?.kind === "round" ? t.lockedTo(t.round(league.round)) : t.locked;
  const body = (
    <>
      <PixelIcon name="lock" className="size-3.5" />
      {label}
    </>
  );
  const className = cn(LOCKED_BADGE, LOCKED_LINK);
  if (league?.kind === "round" && league.match)
    return (
      <Link to="/series/$number/league/matches/$id" params={{ number: String(league.series), id: league.match }} className={className}>
        {body}
      </Link>
    );
  if (league?.kind === "tournament")
    return (
      <Link to="/series/$number/league" params={{ number: String(league.series) }} search={{ view: "tournament" }} className={className}>
        {body}
      </Link>
    );
  return <span className={LOCKED_BADGE}>{body}</span>;
}

function RivalPc({ rival, series, milestone }: { rival: TeamRival; series: number; milestone: string }) {
  const className = "min-h-12";
  const body = (
    <>
      <Monitor className="size-4" aria-hidden="true" />
      {t.rivalPc}
    </>
  );
  if (!rival.reached)
    return (
      <Button disabled title={t.rivalNotAt(rival.name, milestone)} className={className}>
        {body}
      </Button>
    );
  return (
    <Link to="/players/$player/series/$number/pc" params={{ player: rival.id, number: String(series) }} search={{ snapshot: milestone }} title={t.rivalAt(rival.name, milestone)} className={buttonVariants({ className })}>
      {body}
    </Link>
  );
}

const FOLD_AFTER = 3;

function SourcesFold({ held, anyPokemon, over, children }: { held: readonly Held[]; anyPokemon: boolean; over: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const count = held.length + (anyPokemon ? 1 : 0);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          "flex min-h-8.5 cursor-pointer items-center gap-2 rounded-lg border-3 bg-ink pr-2.5 pl-1.5 font-heading text-xl text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          open ? "border-primary" : over ? "border-coral" : "border-border",
        )}
      >
        <span aria-hidden="true" className="flex">
          {held.map((h, at) => (
            <PlayerBadge key={h.id} name={h.owner} colour={h.colour} size="cell" className={cn(at > 0 && "-ml-1.5")} />
          ))}
          {anyPokemon && (
            <span className={cn("grid size-5 place-items-center rounded-[5px] border-2 border-dashed border-faint bg-ink shadow-[0_0_0_2px_var(--ink)]", held.length > 0 && "-ml-1.5")}>
              <AnyMark className="size-2.5" />
            </span>
          )}
        </span>
        {t.sources(count)}
        {over && (
          <span title={t.overspent} className="text-coral">
            !<span className="sr-only">{t.overspent}</span>
          </span>
        )}
        <ChevronDown className={cn("size-4 text-muted-foreground", open && "rotate-180")} aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} aria-label={t.sources(count)} className="w-auto gap-1.5 p-2 whitespace-nowrap">
        {children}
      </PopoverContent>
    </Popover>
  );
}

function SourceChip({ held, setas, money, buysMints, onRemove }: { held: Held; setas: number; money: number | null; buysMints: boolean; onRemove?: () => void }) {
  return (
    <span className={cn("flex min-h-8.5 items-center gap-2 rounded-lg border-3 bg-ink pl-1.5 font-heading text-xl", onRemove ? "pr-1" : "pr-3")}>
      <PlayerBadge name={held.owner} colour={held.colour} size="cell" />
      {held.label}
      <span title={t.setasLeft} className={cn("ml-0.5 flex items-center gap-0.75", setas < 0 ? "text-coral" : "text-subtle")}>
        <MiniSeta className="size-4" />
        {setas}
        <span className="sr-only">{t.setasLeft}</span>
      </span>
      {buysMints && (
        <span title={money === null ? t.noMoney : t.moneyLeft} className={cn("tabular-nums", money !== null && money < 0 ? "text-coral" : "text-subtle")}>
          {money === null ? "$?" : formatMoney(money)}
          <span className="sr-only">{` ${money === null ? t.noMoney : t.moneyLeft}`}</span>
        </span>
      )}
      {onRemove && (
        <button
          type="button"
          aria-label={t.remove(held.label)}
          title={t.removeSource}
          onClick={onRemove}
          className="grid size-6 cursor-pointer place-items-center rounded-md border-2 border-cell-hi bg-cell p-0 text-subtle outline-none hover:border-primary hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <X className="size-3" aria-hidden="true" />
        </button>
      )}
    </span>
  );
}

function AnyChip({ onRemove }: { onRemove?: () => void }) {
  return (
    <span className={cn("flex min-h-8.5 items-center gap-2 rounded-lg border-3 border-dashed border-faint bg-ink pl-2 font-heading text-xl", onRemove ? "pr-1" : "pr-3")}>
      <AnyMark />
      {t.any}
      {onRemove && (
        <button
          type="button"
          aria-label={t.removeAny}
          title={t.removeSource}
          onClick={onRemove}
          className="grid size-6 cursor-pointer place-items-center rounded-md border-2 border-cell-hi bg-cell p-0 text-subtle outline-none hover:border-primary hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <X className="size-3" aria-hidden="true" />
        </button>
      )}
    </span>
  );
}

function SourceMenu({ taken, busy, onPick, onAny }: { taken: readonly string[]; busy: boolean; onPick: (row: TeamSourceRow) => void; onAny?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative flex">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={busy}
        onClick={() => setOpen(!open)}
        className="flex min-h-8.5 cursor-pointer items-center gap-2 rounded-lg border-none bg-white/10 px-3 font-heading text-xl text-subtle outline-none enabled:hover:bg-white/18 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-45"
      >
        <Plus className="size-3.5 text-primary" aria-hidden="true" />
        {t.source}
      </button>
      {open && <SnapshotMenu label={t.addSource} taken={taken} onClose={() => setOpen(false)} onPick={onPick} onAny={onAny} className="top-10 left-0" />}
    </span>
  );
}

function SeenSwitch({ hidden, onHidden }: { hidden: boolean; onHidden: (hidden: boolean) => void }) {
  return (
    <div role="radiogroup" aria-label={t.seenBy} className="flex items-center gap-1 rounded-xl border-3 bg-ink p-1">
      <span aria-hidden="true" className="pr-1.5 pl-2 font-heading text-xl text-muted-foreground">
        {t.seenBy}
      </span>
      {(
        [
          [true, t.private, t.privateTitle],
          [false, t.public, t.publicTitle],
        ] as const
      ).map(([value, label, title]) => (
        <button
          key={label}
          type="button"
          role="radio"
          aria-checked={hidden === value}
          title={title}
          onClick={() => hidden !== value && onHidden(value)}
          className={cn(
            "min-h-9 cursor-pointer rounded-lg border-none px-3 font-heading text-[1.375rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            hidden === value ? "bg-border text-white" : "bg-transparent text-muted-foreground hover:bg-cell hover:text-white",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function SizeSwitch({ size, least, onSize }: { size: number; least: number; onSize: (size: number) => void }) {
  return (
    <div role="radiogroup" aria-label={t.members} className="flex items-center gap-1 rounded-xl border-3 bg-ink p-1">
      <span aria-hidden="true" className="pr-1.5 pl-2 font-heading text-xl text-muted-foreground">
        {t.members}
      </span>
      {TEAM_SIZES.map((n) => {
        const off = n !== size && n < least;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={n === size}
            aria-label={t.memberCount(n)}
            disabled={off}
            onClick={() => n !== size && onSize(n)}
            className={cn(
              "min-h-9 min-w-10 rounded-lg border-none px-3 font-heading text-[1.375rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:cursor-pointer disabled:opacity-45",
              n === size ? "bg-border text-white" : "bg-transparent text-muted-foreground enabled:hover:bg-cell enabled:hover:text-white",
            )}
          >
            {n}
          </button>
        );
      })}
    </div>
  );
}

function MovesSwitch({ rule, capped, onRule }: { rule: MoveRule; capped: boolean; onRule: (rule: MoveRule) => void }) {
  const wide = useMediaQuery("(min-width: 40rem)");
  const rules = MOVE_RULES.filter((r) => r !== "cap" || capped || rule === "cap");
  if (!wide) {
    return (
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="pl-1 font-heading text-xl text-muted-foreground">
          {t.moves}
        </span>
        <SelectField label={t.moves} value={rule} options={rules.map((r) => ({ value: r, label: MOVE_RULE_LABELS[r] }))} onChange={(next) => onRule(next as MoveRule)} />
      </div>
    );
  }
  return (
    <div role="radiogroup" aria-label={t.moves} className="flex items-center gap-1 rounded-xl border-3 bg-ink p-1">
      <span aria-hidden="true" className="pr-1.5 pl-2 font-heading text-xl text-muted-foreground">
        {t.moves}
      </span>
      {rules.map((r) => (
        <button
          key={r}
          type="button"
          role="radio"
          aria-checked={r === rule}
          onClick={() => r !== rule && onRule(r)}
          className={cn(
            "min-h-9 cursor-pointer rounded-lg border-none px-3 font-heading text-[1.375rem] whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            r === rule ? "bg-border text-white" : "bg-transparent text-muted-foreground hover:bg-cell hover:text-white",
          )}
        >
          {MOVE_RULE_LABELS[r]}
        </button>
      ))}
    </div>
  );
}

function ScopeSwitch({ scope, filled, picked, onScope }: { scope: Scope; filled: number; picked: number; onScope: (scope: Scope) => void }) {
  return (
    <div className="flex flex-none flex-wrap items-center gap-2.5">
      <span id="scope-label" className="pl-1 font-heading text-xl text-muted-foreground">
        {t.analyse}
      </span>
      <div role="radiogroup" aria-labelledby="scope-label" className="flex gap-1 rounded-xl border-3 bg-ink p-1">
        {(
          [
            ["all", t.all(filled)],
            ["six", t.pickN(PICK_SIZE)],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={scope === value}
            onClick={() => onScope(value)}
            className={cn(
              "min-h-9 cursor-pointer rounded-lg border-none px-3 font-heading text-[1.375rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              scope === value ? "bg-border text-white" : "bg-transparent text-muted-foreground hover:bg-cell hover:text-white",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {scope === "six" && (
        <span role="status" className={cn("font-heading text-xl", picked < PICK_SIZE ? "text-warning" : "text-muted-foreground")}>
          {t.pickedOf(picked, PICK_SIZE)}
        </span>
      )}
    </div>
  );
}

function Title({ name, editable, onRename }: { name: string; editable: boolean; onRename: (name: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const heading = "m-0 font-heading text-5xl leading-[0.85] font-normal sm:text-[3.375rem]";
  if (!editable) return <h1 className={heading}>{name}</h1>;
  if (draft === null) {
    return (
      <h1 className={heading}>
        <button
          type="button"
          title={t.rename}
          onClick={() => setDraft(name)}
          className="cursor-text rounded-md border-none bg-transparent p-0 text-left font-[inherit] text-[length:inherit] leading-[inherit] text-foreground outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {name}
        </button>
      </h1>
    );
  }
  function commit() {
    const parsed = teamName.safeParse(draft);
    setDraft(null);
    if (parsed.success && parsed.data !== name) onRename(parsed.data);
  }
  return (
    <input
      autoFocus
      aria-label={t.teamName}
      value={draft}
      maxLength={60}
      onChange={(event) => setDraft(event.target.value)}
      onFocus={(event) => event.target.select()}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit();
        if (event.key === "Escape") setDraft(null);
      }}
      className="h-13 w-[min(28rem,100%)] rounded-lg border-3 bg-ink px-2.5 font-heading text-[2.5rem] text-foreground outline-none focus-visible:border-primary"
    />
  );
}

function MemberTitle({ name, original, editable, onRename }: { name: string; original: string; editable: boolean; onRename: (name: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const heading = "m-0 truncate font-heading text-[2.625rem] leading-[0.85] font-normal";
  if (!editable) return <h2 className={heading}>{name}</h2>;
  if (draft === null) {
    return (
      <h2 className={heading}>
        <button
          type="button"
          title={t.renameMember}
          onClick={() => setDraft(name)}
          className="max-w-full cursor-text truncate rounded-md border-none bg-transparent p-0 text-left font-[inherit] text-[length:inherit] leading-[inherit] text-foreground outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {name}
        </button>
      </h2>
    );
  }
  function commit() {
    const next = (draft ?? "").trim();
    setDraft(null);
    if (next !== name) onRename(next);
  }
  return (
    <input
      autoFocus
      aria-label={t.nickname}
      placeholder={t.nicknameHint(original)}
      value={draft}
      maxLength={NICKNAME_MAX}
      onChange={(event) => setDraft(event.target.value)}
      onFocus={(event) => event.target.select()}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit();
        if (event.key === "Escape") setDraft(null);
      }}
      className="h-11 w-full min-w-0 rounded-lg border-3 bg-ink px-2.5 font-heading text-[2rem] text-foreground outline-none focus-visible:border-primary"
    />
  );
}

function CopyButton({ slots, stocks, level }: { slots: Slots; stocks: Stocks; level: number }) {
  const [copied, setCopied] = useState<"copied" | "failed" | null>(null);
  const text = showdownTeam(slots, stocks, level);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      disabled={text === ""}
      onClick={() =>
        navigator.clipboard.writeText(text).then(
          () => setCopied("copied"),
          () => setCopied("failed"),
        )
      }
      className={buttonVariants({ className: "min-h-12" })}
    >
      {copied === "copied" ? <ClipboardCheck className="size-4 text-primary" aria-hidden="true" /> : <ClipboardCopy className="size-4" aria-hidden="true" />}
      {copied === "copied" ? t.copied : copied === "failed" ? t.copyFailed : t.copy}
    </button>
  );
}

function LockButton({
  id,
  name,
  filled,
  need,
  size,
  spends,
  settled,
  onDone,
}: {
  id: string;
  name: string;
  filled: number;
  need: number;
  size: number;
  spends: boolean;
  settled: () => Promise<unknown>;
  onDone: () => void;
}) {
  const full = filled >= need;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function lock() {
    setBusy(true);
    setError(null);
    try {
      await settled();
      await api(`/teams/${encodeURIComponent(id)}/lock`, teamDone, { method: "POST" });
      setOpen(false);
      onDone();
      recountTeamsToBuild();
    } catch (caught) {
      setError(message(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={!full}
        title={full ? undefined : t.fillFirst(need, size)}
        onClick={() => setOpen(true)}
        className={buttonVariants({ variant: "go", className: "min-h-12" })}
      >
        <PixelIcon name="lock" className="size-3.5" />
        {t.lockIn}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined} className="bg-card sm:max-w-sm">
          <DialogTitle className="font-heading text-2xl">{t.lockName(name)}</DialogTitle>
          <p className="m-0 text-subtle">{t.lockNote}</p>
          {spends && <p className="m-0 text-subtle">{t.gameSpends}</p>}
          {error && (
            <p role="alert" className="m-0 text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button onClick={() => setOpen(false)}>{t.cancel}</Button>
            <Button variant="go" disabled={busy} onClick={() => void lock()}>
              {t.lockIn}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function CloneButton({ id }: { id: string }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={busy}
        title={t.cloneTitle}
        onClick={() => {
          setBusy(true);
          setError(null);
          api(`/teams/${encodeURIComponent(id)}/clone`, teamMade, { method: "POST" }).then(
            (made) => void navigate({ to: FROM, params: { id: made.id } }),
            (caught: unknown) => {
              setError(message(caught));
              setBusy(false);
            },
          );
        }}
        className={buttonVariants({ className: "min-h-12" })}
      >
        <CopyPlus className="size-4" aria-hidden="true" />
        {t.clone}
      </button>
      {error && (
        <span role="alert" className="text-sm text-destructive">
          {error}
        </span>
      )}
    </span>
  );
}

function UnlockButton({ id, onDone }: { id: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          setError(null);
          api(`/teams/${encodeURIComponent(id)}/unlock`, teamDone, { method: "POST" }).then(onDone, (caught: unknown) => {
            setError(message(caught));
            setBusy(false);
          });
        }}
        className={menuItem}
      >
        <PixelIcon name="unlock" className="size-3.5 text-yellow" />
        {t.unlock}
      </button>
      {error && (
        <span role="alert" className="text-sm text-destructive">
          {error}
        </span>
      )}
    </span>
  );
}

const menuItem =
  "flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg border-none bg-transparent px-3 text-left font-heading text-xl text-foreground outline-none hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-45";

function DeleteButton({ id, name, open, onOpenChange: setOpen }: { id: string; name: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined} className="bg-card sm:max-w-sm">
          <DialogTitle className="font-heading text-2xl">{t.deleteName(name)}</DialogTitle>
          {error && (
            <p role="alert" className="m-0 text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button onClick={() => setOpen(false)}>{t.cancel}</Button>
            <Button
              variant="destructive"
              onClick={() =>
                void api(`/teams/${encodeURIComponent(id)}`, teamDone, { method: "DELETE" }).then(
                  () => navigate({ to: "/teams" }),
                  (caught: unknown) => setError(message(caught)),
                )
              }
            >
              {t.delete}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
