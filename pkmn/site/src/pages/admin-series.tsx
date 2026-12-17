import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AdminNav } from "@/components/admin-nav";
import { formFieldClass, formLabelClass, Segmented, smallButton } from "@/components/controls";
import { HiddenChip } from "@/components/marks";
import { adminPage, AdminSeriesFrame } from "@/components/page-frames";
import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { SCENE_LOOK, SCENE_TITLE_ROOM, SceneArt } from "@/components/scene";
import { SelectField } from "@/components/select-field";
import { buttonVariants } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { STATE_CHIP, STATE_NAMES } from "@/pages/admin-series-list";
import { ExamEditor } from "@/series/exam-editor";
import { KeysEditor } from "@/series/keys";
import { PackageMinimumEditor } from "@/series/package-minimum";
import { SaveGateEntries } from "@/series/save-gate-entries";
import { type Rulebook, rulebookOf } from "@/series/rulebook";
import { blocksOf, type ReviewChange, type ReviewGroup, reviewText, SaveReview } from "@/series/save-review";
import { changesGames, listChange, SettingsEditor, settingChanges, useSeriesItems } from "@/series/settings-editor";
import { type AdminSettings, adminSettings, type SeriesSettings, seriesSettings, settingsProblem, SITE_SETTINGS } from "../../shared/series-settings";
import { type Game, gameList, zBuild } from "../../shared/games";
import { locale, messages, type Lang } from "../../shared/i18n";
import { type Player, playerList } from "../../shared/players";
import { BATTLE_SETTINGS_TITLE, ShowdownFields, showdownSummary } from "@/series/showdown-format";
import {
  type AdminSeries,
  adminSeries,
  adminSeriesList,
  INGESTION_MODES,
  MILESTONE_MARKS,
  type MilestoneMark,
  type Scene,
  SCENE_NAMES,
  SCENES,
  type SeriesInput,
  seriesDeleted,
  startChecklist,
} from "../../shared/series";

const t = messages({
  en: {
    marks: { none: "Checkpoint", round: "League round", league: "Pokémon League", tournament: "Tournament" },
    ingestion: { manual: "Manual", automatic: "Automatic" },
    ingestionNotes: { manual: "Players upload their own saves from the series page.", automatic: "Saves are read in without an upload." },
    spends: "League teams' spending",
    spendModes: { site: "Kept by the site", game: "Spent in game" },
    spendNotes: {
      site: "A locked league team's Mini Setas, mints and money come off its player's snapshots from its milestone on, and what it bought stays bought; nothing is spent in game.",
      game: "Players spend in game what their locked league teams use, and the next snapshot shows it.",
    },
    failed: "Something went wrong",
    edit: (name: string) => `Edit ${name}`,
    series: "Series",
    number: "Number",
    name: "Name",
    game: "Game",
    noGame: "No game",
    noZip: (name: string) => `${name} (no zip)`,
    arrive: "Snapshots arrive",
    scene: "Scene",
    showdown: "League and tournament format",
    seenBy: "Who sees it",
    seenByOptions: { everyone: "Everyone", hidden: "Hidden test series" },
    seenByNotes: {
      everyone: "Every player sees it once it starts.",
      hidden: "Only admins and its players see it, beside the running series; fixed once started, deletable in any state.",
    },
    exam: "Rules exam",
    examOptions: { off: "Off", on: "On" },
    examNotes: {
      off: "Players enter the series with no exam.",
      on: "Players see nothing of the series but the exam until they pass it; admins skip it. Fixed once started.",
    },
    saveGate: "Mid-series save",
    saveGateOptions: { off: "Off", on: "On" },
    saveGateNotes: {
      off: "A player added after the series starts enters straight away.",
      on: "A player added after the series starts uploads a save or says they start from the beginning before they enter; admins skip it. Fixed once started.",
    },
    players: "Players",
    gamesOf: "Each player's game, its state, settings and flags:",
    deathsOf: "Deaths, to mark one as not counting:",
    of: (picked: number, all: number) => `${picked} of ${all}`,
    nobodyAllowed: "Nobody is allowed yet",
    fixed: "Fixed since the series started.",
    noSettings: "This series holds no settings. A series whose game the package plays holds series 2's settings from the save that gives it that game.",
    settingsComing: "Saving with this game gives the series series 2's settings, as version 1.",
    settingsGoing: "Saving with this game drops the series' settings: only a game the package plays holds them.",
    saveAndStart: "Save and start",
    beforeStart: "Before it starts",
    running: "Running",
    finished: "Finished",
    checklist: "Checklist",
    done: "Done",
    missing: "Missing",
    runningNote: "Players, milestones, settings and rules can still change. The game, scene, Showdown format, rules exam, mid-series save and who sees it stay as they started.",
    finishedNote: "Only the rules and the settings can still change.",
    finishForGood: (name: string) => `Finish ${name} for good`,
    finishSeries: "Finish series",
    startNote: "Starting saves first, then opens the series to its players. Only one series runs at a time.",
    startHiddenNote: "Starting saves first, then opens the series to its players alone. It runs beside the running series.",
    save: "Save",
    saved: "Saved",
    start: "Start",
    deleteForGood: (name: string) => `Delete ${name} for good`,
    deleteDraft: "Delete draft",
    deleteHidden: "Delete test series",
    previewLabel: "How the series page header will look",
    openMap: "Open the map",
    preview: "Preview of the series page header",
    milestones: "Milestones",
    track: "The track as it shows on the series page",
    battlesAt: "League battles are played at level",
    milestone: (n: number) => `Milestone ${n}`,
    milestoneKind: (n: number) => `Milestone ${n} kind`,
    moveUp: "Move up",
    moveDown: "Move down",
    remove: "Remove",
    addMilestone: "Add milestone",
    rules: "Rules",
    settingsTitle: "Settings",
    copyFrom: "Copy rules from",
    copy: "Copy",
    rulesLabel: "Rules in Markdown",
    markdown: "Markdown",
    rulesLanguage: "Rules language",
    rulebookTitle: "The repository's rulebook",
    rulebookDiffers: (languages: string) => `The rules in this form differ from the repository's rulebook in ${languages}.`,
    rulebookLoaded: "The repository's rulebook is in this form. Save to put it in the series.",
    rulebookSame: (languages: string) => `The series has the repository's rulebook in ${languages}.`,
    loadRulebook: "Load the rulebook",
    languages: { en: "English", es: "Spanish" },
    order: "Order",
    added: "Added",
    removed: "Removed",
    rulesIn: { en: "Rules in English", es: "Rules in Spanish" },
    chars: (n: number) => `${n.toLocaleString("en")} characters`,
    leagueLevel: "League battle level",
    settingsPartly: (error: string) => `The series was saved, the settings were not: ${error}`,
  },
  es: {
    marks: { none: "Control", round: "Ronda de liga", league: "Liga Pokémon", tournament: "Torneo" },
    ingestion: { manual: "Manual", automatic: "Automática" },
    ingestionNotes: { manual: "Los jugadores suben sus partidas desde la página de la serie.", automatic: "Las partidas se leen sin subirlas." },
    spends: "Gasto de los equipos de liga",
    spendModes: { site: "Lo lleva la web", game: "Se gasta en el juego" },
    spendNotes: {
      site: "Las Mini Setas, mentas y dinero de un equipo de liga cerrado se descuentan de las capturas de su jugador desde su hito, y lo comprado queda comprado; no se gasta nada en el juego.",
      game: "Los jugadores gastan en el juego lo que usan sus equipos de liga cerrados, y la siguiente captura lo muestra.",
    },
    failed: "Algo ha fallado",
    edit: (name: string) => `Editar ${name}`,
    series: "Serie",
    number: "Número",
    name: "Nombre",
    game: "Juego",
    noGame: "Sin juego",
    noZip: (name: string) => `${name} (sin zip)`,
    arrive: "Las capturas llegan",
    scene: "Escena",
    showdown: "Formato de liga y torneo",
    seenBy: "Quién la ve",
    seenByOptions: { everyone: "Todos", hidden: "Serie de prueba oculta" },
    seenByNotes: {
      everyone: "Todos los jugadores la ven en cuanto empieza.",
      hidden: "Solo la ven los admins y sus jugadores, junto a la serie en curso; fija una vez empezada, se borra en cualquier estado.",
    },
    exam: "Examen de reglas",
    examOptions: { off: "No", on: "Sí" },
    examNotes: {
      off: "Los jugadores entran en la serie sin examen.",
      on: "Los jugadores no ven nada de la serie salvo el examen hasta que lo aprueban; los admins se lo saltan. Fijo una vez empezada.",
    },
    saveGate: "Partida a mitad de serie",
    saveGateOptions: { off: "No", on: "Sí" },
    saveGateNotes: {
      off: "Un jugador añadido cuando la serie ya ha empezado entra directamente.",
      on: "Un jugador añadido cuando la serie ya ha empezado sube una partida o dice que empieza desde el principio antes de entrar; los admins se lo saltan. Fijo una vez empezada.",
    },
    players: "Jugadores",
    gamesOf: "La partida de cada jugador, su estado, ajustes y avisos:",
    deathsOf: "Muertes, para marcar una como que no cuenta:",
    of: (picked: number, all: number) => `${picked} de ${all}`,
    nobodyAllowed: "Aún no hay nadie admitido",
    fixed: "Fijos desde que empezó la serie.",
    noSettings: "Esta serie no tiene ajustes. Una serie cuyo juego usa el paquete tiene los ajustes de la serie 2 desde que se guarda con ese juego.",
    settingsComing: "Guardar con este juego le da a la serie los ajustes de la serie 2, como versión 1.",
    settingsGoing: "Guardar con este juego le quita a la serie sus ajustes: solo los tiene un juego que usa el paquete.",
    saveAndStart: "Guardar y empezar",
    beforeStart: "Antes de empezar",
    running: "En curso",
    finished: "Terminada",
    checklist: "Lista de comprobación",
    done: "Hecho",
    missing: "Falta",
    runningNote: "Los jugadores, los hitos, los ajustes y las reglas aún pueden cambiar. El juego, la escena, el formato de Showdown, el examen de reglas, la partida a mitad de serie y quién la ve se quedan como empezaron.",
    finishedNote: "Solo las reglas y los ajustes pueden cambiar aún.",
    finishForGood: (name: string) => `Terminar ${name} para siempre`,
    finishSeries: "Terminar serie",
    startNote: "Empezar primero guarda y luego abre la serie a sus jugadores. Solo puede haber una serie en curso a la vez.",
    startHiddenNote: "Empezar primero guarda y luego abre la serie solo a sus jugadores. Corre junto a la serie en curso.",
    save: "Guardar",
    saved: "Guardado",
    start: "Empezar",
    deleteForGood: (name: string) => `Borrar ${name} para siempre`,
    deleteDraft: "Borrar borrador",
    deleteHidden: "Borrar serie de prueba",
    previewLabel: "Cómo se verá la cabecera de la página de la serie",
    openMap: "Abrir el mapa",
    preview: "Vista previa de la cabecera de la serie",
    milestones: "Hitos",
    track: "El recorrido tal como se ve en la página de la serie",
    battlesAt: "Los combates de liga se juegan a nivel",
    milestone: (n: number) => `Hito ${n}`,
    milestoneKind: (n: number) => `Tipo del hito ${n}`,
    moveUp: "Subir",
    moveDown: "Bajar",
    remove: "Quitar",
    addMilestone: "Añadir hito",
    rules: "Reglas",
    settingsTitle: "Ajustes",
    copyFrom: "Copiar reglas de",
    copy: "Copiar",
    rulesLabel: "Reglas en Markdown",
    markdown: "Markdown",
    rulesLanguage: "Idioma de las reglas",
    rulebookTitle: "El reglamento del repositorio",
    rulebookDiffers: (languages: string) => `Las reglas de este formulario son distintas del reglamento del repositorio en ${languages}.`,
    rulebookLoaded: "El reglamento del repositorio ya está en este formulario. Guarda para ponerlo en la serie.",
    rulebookSame: (languages: string) => `La serie tiene el reglamento del repositorio en ${languages}.`,
    loadRulebook: "Cargar el reglamento",
    languages: { en: "inglés", es: "español" },
    order: "Orden",
    added: "Añadido",
    removed: "Quitado",
    rulesIn: { en: "Reglas en inglés", es: "Reglas en español" },
    chars: (n: number) => `${n.toLocaleString("es")} caracteres`,
    leagueLevel: "Nivel de los combates de liga",
    settingsPartly: (error: string) => `La serie se guardó, los ajustes no: ${error}`,
  },
});

const MARK_NAMES: Record<MilestoneMark, string> = t.marks;

const MARK_ON: Record<MilestoneMark, string> = { none: "bg-cell text-white", round: "bg-round text-white", league: "bg-try text-ink", tournament: "bg-yellow text-ink" };

const INGESTION_NAMES: Record<SeriesInput["ingestion"], string> = t.ingestion;

const INGESTION_NOTES: Record<SeriesInput["ingestion"], string> = t.ingestionNotes;

const SEEN_BY = ["everyone", "hidden"] as const;

const GATE = ["off", "on"] as const;

const THUMB_SIZE: Record<Scene, [number, number]> = { night: [160, 40], route: [160, 55] };

const sectionClass = "flex min-w-0 flex-col gap-3.5 rounded-2xl border-3 bg-card p-4 sm:px-6 sm:pt-5 sm:pb-6";

const headingClass = "m-0 font-heading text-[1.75rem] leading-none font-normal sm:text-[2.125rem]";

type Draft = Omit<SeriesInput, "number">;

const SPEND_MODES = ["site", "game"] as const;

function spendMode(draft: Draft): (typeof SPEND_MODES)[number] {
  return draft.siteSpends ? "site" : "game";
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

function draftOf(series: AdminSeries): Draft {
  return {
    name: series.name,
    gameId: series.gameId,
    scene: series.scene,
    showdown: series.showdown,
    battleLevel: series.battleLevel,
    ingestion: series.ingestion,
    siteSpends: series.siteSpends,
    rules: series.rules,
    rulesEs: series.rulesEs,
    hidden: series.hidden,
    examGate: series.examGate,
    saveGate: series.saveGate,
    playerIds: series.playerIds,
    milestones: series.milestones,
  };
}

function shortName(name: string): string {
  const number = /(\d+)$/.exec(name);
  if (number) return number[1]!;
  return (name.split(/[\s-]+/).at(-1) ?? name).charAt(0).toUpperCase();
}

type Loaded = { series: AdminSeries; games: Game[]; players: Player[]; others: AdminSeries[]; settings: AdminSettings };

export function AdminSeriesPage() {
  const { id } = useParams({ from: "/admin/series/$id" });
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoaded(null);
    Promise.all([
      api(`/admin/series/${id}`, adminSeries),
      api("/games", gameList),
      api("/players", playerList),
      api("/admin/series", adminSeriesList),
      api(`/admin/series/${id}/settings`, adminSettings),
    ]).then(
      ([series, games, players, all, settings]) => setLoaded({ series, games, players, others: all.filter((s) => s.id !== series.id), settings }),
      (caught: unknown) => setError(message(caught)),
    );
  }, [id]);

  if (error && !loaded) {
    return (
      <main className={adminPage}>
        <AdminNav />
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      </main>
    );
  }
  if (!loaded) return <AdminSeriesFrame />;
  return <SeriesForm key={loaded.series.id} {...loaded} />;
}

function sameDraftValue(key: keyof Draft, a: Draft, b: Draft): boolean {
  if (key === "playerIds") return [...a.playerIds].sort().join() === [...b.playerIds].sort().join();
  return JSON.stringify(a[key]) === JSON.stringify(b[key]);
}

function milestoneChanges(was: Draft["milestones"], now: Draft["milestones"]): ReviewChange[] {
  const changes: ReviewChange[] = [];
  const kept = now.filter((m) => m.id && was.some((w) => w.id === m.id));
  const keptBefore = was.filter((w) => kept.some((m) => m.id === w.id));
  if (keptBefore.map((m) => m.id).join() !== kept.map((m) => m.id).join()) {
    changes.push({ label: t.order, was: keptBefore.map((m) => m.name).join(", "), now: kept.map((m) => was.find((w) => w.id === m.id)!.name).join(", ") });
  }
  for (const m of kept) {
    const before = was.find((w) => w.id === m.id)!;
    if (before.name !== m.name) changes.push({ label: before.name, was: before.name, now: m.name });
    if (before.mark !== m.mark) changes.push({ label: m.name, was: MARK_NAMES[before.mark], now: MARK_NAMES[m.mark] });
  }
  const added = now.filter((m) => !m.id || !was.some((w) => w.id === m.id));
  if (added.length) changes.push({ label: t.added, now: added.map((m) => `${m.name || "—"} (${MARK_NAMES[m.mark]})`).join(", ") });
  const removed = was.filter((w) => !now.some((m) => m.id === w.id));
  if (removed.length) changes.push({ label: t.removed, now: removed.map((m) => m.name).join(", ") });
  return changes;
}

function SeriesForm({ series: first, games, players, others, settings }: Loaded) {
  const navigate = useNavigate();
  const [series, setSeries] = useState(first);
  const [draft, setDraft] = useState<Draft>(() => draftOf(first));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState<"delete" | "finish" | null>(null);
  const [reviewing, setReviewing] = useState<"save" | "start" | null>(null);
  const [held, setHeld] = useState<AdminSettings>(settings);
  const [settingsDraft, setSettingsDraftState] = useState<SeriesSettings | null>(settings.held?.settings ?? null);
  const [settingsKey, setSettingsKey] = useState(0);
  const catalogue = useSeriesItems(first.id);

  const editable = series.state === "draft";
  const running = series.state === "running";
  const finished = series.state === "finished";
  const change = (patch: Partial<Draft>) => {
    setSaved(false);
    setDraft({ ...draft, ...patch });
  };
  const setSettingsDraft: typeof setSettingsDraftState = (action) => {
    setSaved(false);
    setSettingsDraftState(action);
  };
  const chosen = games.find((g) => g.id === draft.gameId);
  const checklist = startChecklist({ rules: draft.rules, rulesEs: draft.rulesEs, gameHasFile: !!chosen?.fileName, milestones: draft.milestones.length, hidden: draft.hidden, examGate: draft.examGate, examQuestions: series.examQuestions, otherRunning: series.otherRunning });
  const packaged = chosen !== undefined && zBuild(chosen.baseBuild);
  const synced = series.ingestion === "automatic";
  const liveGames = running && synced;
  const deletable = editable || series.hidden;
  const ready = checklist.every((item) => item.done);

  const before = draftOf(series);
  const differs = (key: keyof Draft) => !sameDraftValue(key, before, draft);
  const settingsKept = settingsDraft !== null && !(editable && !packaged);
  const settingsList = settingsKept ? settingChanges(held.held?.settings ?? null, settingsDraft, catalogue.items) : [];
  const settingsValid = !settingsKept || (seriesSettings.safeParse(settingsDraft).success && settingsProblem(settingsDraft) === null);
  const groups = reviewOf();
  const pending = groups.length > 0;
  const seriesPending = groups.some((group) => group.title !== t.settingsTitle);

  function reviewOf(): ReviewGroup[] {
    const notes = reviewText.notes;
    const playerName = (id: string) => players.find((p) => p.id === id)?.name ?? id;
    const gameName = (id: string | null) => games.find((g) => g.id === id)?.name ?? t.noGame;
    const out: ReviewGroup[] = [];
    if (editable) {
      const fixed = notes.fixed;
      const details: (ReviewChange & { note: string | null })[] = [];
      if (differs("name")) details.push({ label: t.name, was: before.name, now: draft.name, note: fixed });
      if (differs("gameId")) {
        const note = packaged && !held.held ? t.settingsComing : !packaged && held.held ? t.settingsGoing : fixed;
        details.push({ label: t.game, was: gameName(before.gameId), now: gameName(draft.gameId), note });
      }
      if (differs("scene")) details.push({ label: t.scene, was: SCENE_NAMES[before.scene], now: SCENE_NAMES[draft.scene], note: fixed });
      if (differs("ingestion")) details.push({ label: t.arrive, was: INGESTION_NAMES[before.ingestion], now: INGESTION_NAMES[draft.ingestion], note: fixed });
      if (differs("siteSpends")) details.push({ label: t.spends, was: t.spendModes[spendMode(before)], now: t.spendModes[spendMode(draft)], note: fixed });
      if (differs("hidden")) details.push({ label: t.seenBy, was: t.seenByOptions[before.hidden ? "hidden" : "everyone"], now: t.seenByOptions[draft.hidden ? "hidden" : "everyone"], note: fixed });
      if (differs("examGate")) details.push({ label: t.exam, was: t.examOptions[before.examGate ? "on" : "off"], now: t.examOptions[draft.examGate ? "on" : "off"], note: fixed });
      if (differs("saveGate")) details.push({ label: t.saveGate, was: t.saveGateOptions[before.saveGate ? "on" : "off"], now: t.saveGateOptions[draft.saveGate ? "on" : "off"], note: fixed });
      if (details.length) out.push({ title: t.series, blocks: blocksOf(details) });
    }
    if (!finished && differs("playerIds")) {
      const { was, now } = listChange(before.playerIds.map(playerName), draft.playerIds.map(playerName));
      out.push({ title: t.players, blocks: [{ note: notes.players, changes: [{ label: t.players, was, now }] }] });
    }
    if (!finished && differs("milestones")) {
      const changes = milestoneChanges(before.milestones, draft.milestones);
      if (changes.length) out.push({ title: t.milestones, blocks: [{ note: notes.milestones, changes }] });
    }
    if (settingsList.length) {
      const noteOf = (key: (typeof settingsList)[number]["key"]) =>
        editable ? null : finished ? notes.over : SITE_SETTINGS.has(key) ? notes.site : liveGames && changesGames(key) ? notes.live : notes.newGame;
      out.push({ title: t.settingsTitle, blocks: blocksOf(settingsList.map(({ key, ...rest }) => ({ ...rest, note: noteOf(key) }))) });
    }
    if (editable) {
      const showdown: ReviewChange[] = [];
      if (differs("showdown"))
        showdown.push({
          label: t.showdown,
          was: showdownSummary(before.showdown),
          now: showdownSummary(draft.showdown),
        });
      if (differs("battleLevel")) showdown.push({ label: t.leagueLevel, was: String(before.battleLevel), now: Number.isNaN(draft.battleLevel) ? "" : String(draft.battleLevel) });
      if (showdown.length) out.push({ title: BATTLE_SETTINGS_TITLE, blocks: [{ note: notes.fixed, changes: showdown }] });
    }
    const rules: ReviewChange[] = [];
    if (differs("rulesEs")) rules.push({ label: t.rulesIn.es, was: t.chars(before.rulesEs.length), now: t.chars(draft.rulesEs.length) });
    if (differs("rules")) rules.push({ label: t.rulesIn.en, was: t.chars(before.rules.length), now: t.chars(draft.rules.length) });
    if (rules.length) out.push({ title: t.rules, blocks: [{ note: notes.rules, changes: rules }] });
    return out;
  }

  function adoptSettings(next: AdminSettings) {
    setHeld(next);
    setSettingsDraftState(next.held?.settings ?? null);
    setSettingsKey((k) => k + 1);
  }

  async function saveSeries(): Promise<AdminSeries | undefined> {
    const id = series.id;
    if (editable) return api(`/admin/series/${id}`, adminSeries, { method: "PUT", body: { ...draft, number: series.number } satisfies SeriesInput });
    let updated: AdminSeries | undefined;
    if (differs("rules") || differs("rulesEs")) updated = await api(`/admin/series/${id}/rules`, adminSeries, { method: "PUT", body: { rules: draft.rules, rulesEs: draft.rulesEs } });
    if (running && differs("playerIds")) updated = await api(`/admin/series/${id}/players`, adminSeries, { method: "PUT", body: { playerIds: draft.playerIds } });
    if (running && differs("milestones")) updated = await api(`/admin/series/${id}/milestones`, adminSeries, { method: "PUT", body: { milestones: draft.milestones } });
    return updated;
  }

  async function commit(starting: boolean) {
    setBusy(true);
    setError(null);
    setConfirming(null);
    setReviewing(null);
    let seriesDone = false;
    try {
      if (seriesPending) {
        const updated = await saveSeries();
        if (updated) {
          setSeries(updated);
          setDraft(draftOf(updated));
        }
      }
      seriesDone = true;
      if (settingsList.length > 0 && settingsDraft) {
        adoptSettings(await api(`/admin/series/${series.id}/settings`, adminSettings, { method: "PUT", body: { settings: settingsDraft } }));
      } else {
        const next = await api(`/admin/series/${series.id}/settings`, adminSettings);
        if (next.held?.version !== held.held?.version) adoptSettings(next);
      }
      if (starting) {
        const started = await api(`/admin/series/${series.id}/start`, adminSeries, { method: "POST", body: {} });
        setSeries(started);
        setDraft(draftOf(started));
      }
      setSaved(true);
    } catch (caught) {
      setError(seriesDone && seriesPending && settingsList.length > 0 && !starting ? t.settingsPartly(message(caught)) : message(caught));
      const [fresh, freshSettings] = await Promise.all([
        api(`/admin/series/${series.id}`, adminSeries).catch(() => null),
        api(`/admin/series/${series.id}/settings`, adminSettings).catch(() => null),
      ]);
      if (fresh) setSeries(fresh);
      if (freshSettings) setHeld(freshSettings);
    }
    setBusy(false);
  }

  async function run(action: () => Promise<AdminSeries | undefined>) {
    setBusy(true);
    setError(null);
    setConfirming(null);
    try {
      const updated = await action();
      if (updated) {
        setSeries(updated);
        setDraft(draftOf(updated));
      }
    } catch (caught) {
      setError(message(caught));
    }
    setBusy(false);
  }

  const startNow = () => (pending ? setReviewing("start") : void commit(true));

  const finish = () => api(`/admin/series/${series.id}/finish`, adminSeries, { method: "POST", body: {} });

  const remove = async () => {
    await api(`/admin/series/${series.id}`, seriesDeleted, { method: "DELETE" });
    await navigate({ to: "/admin/series" });
    return undefined;
  };

  const pickable = players.filter((p) => p.allowed || draft.playerIds.includes(p.id));

  return (
    <main className={cn(adminPage, "max-lg:pb-32")}>
      <h1 className="sr-only">{t.edit(series.name)}</h1>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4.5">
        <AdminNav />
        <span className="min-w-0 truncate font-heading text-2xl text-white max-sm:hidden sm:text-[1.625rem]">
          <span aria-hidden="true" className="mr-4 text-faint">
            ›
          </span>
          {series.name}
        </span>
        {(games.find((g) => g.id === series.gameId)?.itemSpots ?? 0) > 0 && (
          <Link
            to="/series/$number/items"
            params={{ number: String(series.number) }}
            className={cn(smallButton, "inline-flex flex-none items-center gap-2 self-start border-cell-hi bg-transparent text-foreground no-underline hover:bg-cell sm:ml-auto sm:self-center")}
          >
            <PixelIcon name="ball" className="size-4" />
            {t.openMap}
          </Link>
        )}
      </div>

      <Preview name={draft.name || series.name} scene={draft.scene} game={chosen?.name ?? null} state={series.state} hidden={draft.hidden} />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-4 sm:gap-5">
          <section aria-labelledby="series-details" className={sectionClass}>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 id="series-details" className={headingClass}>
                {t.series}
              </h2>
              {!editable && <span className="text-[0.8125rem] text-muted-foreground">{t.fixed}</span>}
            </div>
            <div className="grid grid-cols-[5.25rem_minmax(0,1fr)] gap-3 sm:grid-cols-[7.5rem_minmax(0,1fr)_minmax(0,1fr)] sm:gap-3.5">
              <div className={formLabelClass}>
                {t.number}
                <span className={cn(formFieldClass, "flex items-center bg-box text-muted-foreground")}>{series.number}</span>
              </div>
              <label className={formLabelClass}>
                {t.name}
                <input required maxLength={100} disabled={!editable} value={draft.name} onChange={(event) => change({ name: event.target.value })} className={formFieldClass} />
              </label>
              <label className={cn(formLabelClass, "col-span-2 sm:col-span-1")}>
                {t.game}
                <SelectField
                  label={t.game}
                  disabled={!editable}
                  value={draft.gameId ?? ""}
                  onChange={(value) => change({ gameId: value || null })}
                  all={t.noGame}
                  options={games.map((g) => ({ value: g.id, label: g.fileName ? g.name : t.noZip(g.name) }))}
                  className="min-h-11.5 w-full justify-between"
                />
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <div className="flex flex-col gap-1.5">
                <span id="ingestion-label" className="font-heading text-xl text-muted-foreground">
                  {t.arrive}
                </span>
                <Segmented
                  labelledBy="ingestion-label"
                  size="lg"
                  options={INGESTION_MODES.map((mode) => ({ value: mode, label: INGESTION_NAMES[mode], disabled: !editable && mode !== draft.ingestion }))}
                  value={draft.ingestion}
                  onChange={(ingestion) => editable && change({ ingestion, saveGate: draft.saveGate && ingestion === "manual" })}
                  className="self-stretch sm:self-start"
                />
                <span className="text-[0.8125rem] text-muted-foreground">{INGESTION_NOTES[draft.ingestion]}</span>
                {draft.ingestion === "manual" && (
                  <>
                    <span id="spends-label" className="mt-2 font-heading text-xl text-muted-foreground">
                      {t.spends}
                    </span>
                    <Segmented
                      labelledBy="spends-label"
                      size="lg"
                      options={SPEND_MODES.map((mode) => ({ value: mode, label: t.spendModes[mode], disabled: !editable && mode !== spendMode(draft) }))}
                      value={spendMode(draft)}
                      onChange={(mode) => editable && change({ siteSpends: mode === "site" })}
                      className="self-stretch sm:self-start"
                    />
                    <span className="text-[0.8125rem] text-muted-foreground">{t.spendNotes[spendMode(draft)]}</span>
                  </>
                )}
                <span id="seen-by-label" className="mt-2 font-heading text-xl text-muted-foreground">
                  {t.seenBy}
                </span>
                <Segmented
                  labelledBy="seen-by-label"
                  size="lg"
                  options={SEEN_BY.map((seen) => ({ value: seen, label: t.seenByOptions[seen], disabled: !editable && (seen === "hidden") !== draft.hidden }))}
                  value={draft.hidden ? "hidden" : "everyone"}
                  onChange={(seen) => editable && change({ hidden: seen === "hidden" })}
                  className="self-stretch sm:self-start"
                />
                <span className="text-[0.8125rem] text-muted-foreground">{t.seenByNotes[draft.hidden ? "hidden" : "everyone"]}</span>
                <span id="exam-gate-label" className="mt-2 font-heading text-xl text-muted-foreground">
                  {t.exam}
                </span>
                <Segmented
                  labelledBy="exam-gate-label"
                  size="lg"
                  options={GATE.map((gate) => ({ value: gate, label: t.examOptions[gate], disabled: !editable && (gate === "on") !== draft.examGate }))}
                  value={draft.examGate ? "on" : "off"}
                  onChange={(gate) => editable && change({ examGate: gate === "on" })}
                  className="self-stretch sm:self-start"
                />
                <span className="text-[0.8125rem] text-muted-foreground">{t.examNotes[draft.examGate ? "on" : "off"]}</span>
                {draft.ingestion === "manual" && (
                  <>
                    <span id="save-gate-label" className="mt-2 font-heading text-xl text-muted-foreground">
                      {t.saveGate}
                    </span>
                    <Segmented
                      labelledBy="save-gate-label"
                      size="lg"
                      options={GATE.map((gate) => ({ value: gate, label: t.saveGateOptions[gate], disabled: !editable && (gate === "on") !== draft.saveGate }))}
                      value={draft.saveGate ? "on" : "off"}
                      onChange={(gate) => editable && change({ saveGate: gate === "on" })}
                      className="self-stretch sm:self-start"
                    />
                    <span className="text-[0.8125rem] text-muted-foreground">{t.saveGateNotes[draft.saveGate ? "on" : "off"]}</span>
                  </>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <span id="scene-label" className="font-heading text-xl text-muted-foreground">
                  {t.scene}
                </span>
                <div role="radiogroup" aria-labelledby="scene-label" className="grid grid-cols-2 gap-2 sm:gap-2.5">
                  {SCENES.map((scene) => (
                    <button
                      key={scene}
                      type="button"
                      role="radio"
                      aria-checked={draft.scene === scene}
                      disabled={!editable}
                      onClick={() => change({ scene })}
                      className={cn(
                        "relative h-17.5 cursor-pointer overflow-hidden rounded-xl border-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-55 sm:h-20.5",
                        SCENE_LOOK[scene].ground,
                        draft.scene === scene ? "border-primary" : "border-border enabled:hover:border-primary",
                      )}
                    >
                      <SceneArt scene={scene} width={THUMB_SIZE[scene][0]} height={THUMB_SIZE[scene][1]} />
                      <span className="absolute bottom-1.5 left-1.5 rounded-md bg-ink/90 px-2 font-heading text-lg text-white sm:bottom-2 sm:left-2.5 sm:px-2.5 sm:text-xl">
                        {SCENE_NAMES[scene]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section aria-labelledby="series-players" className={sectionClass}>
            <div className="flex items-baseline gap-3">
              <h2 id="series-players" className={headingClass}>
                {t.players}
              </h2>
              <span className="font-heading text-xl text-muted-foreground sm:text-[1.375rem]">
                {t.of(draft.playerIds.length, pickable.length)}
              </span>
            </div>
            {pickable.length === 0 ? (
              <p className="m-0 text-sm text-muted-foreground">{t.nobodyAllowed}</p>
            ) : (
              <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:gap-2.5 lg:grid-cols-4">
                {pickable.map((p) => {
                  const picked = draft.playerIds.includes(p.id);
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        aria-pressed={picked}
                        disabled={finished}
                        onClick={() => change({ playerIds: picked ? draft.playerIds.filter((pid) => pid !== p.id) : [...draft.playerIds, p.id] })}
                        className={cn(
                          "flex min-h-13 w-full cursor-pointer items-center gap-2.5 rounded-xl border-3 px-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-55 sm:min-h-15 sm:gap-3 sm:px-3",
                          picked ? "border-primary bg-accent" : "border-cell bg-box enabled:hover:border-primary",
                        )}
                      >
                        <PlayerBadge name={p.name} colour={playerColour(p.name)} size="xs" />
                        <span className="min-w-0 flex-1 truncate font-heading text-[1.375rem] sm:text-[1.625rem]">{p.name}</span>
                        <span
                          aria-hidden="true"
                          className={cn("grid size-6.5 flex-none place-items-center rounded-[7px] border-3 text-ink max-sm:hidden", picked ? "border-primary bg-primary" : "border-cell-hi bg-ink")}
                        >
                          {picked && <PixelIcon name="check" className="size-3" />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {series.state !== "draft" && series.ingestion === "automatic" && series.playerIds.length > 0 && (
              <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
                {t.gamesOf}
                {players
                  .filter((p) => series.playerIds.includes(p.id))
                  .map((p) => (
                    <Link key={p.id} to="/admin/series/$id/players/$player" params={{ id: series.id, player: p.id }} className="font-heading text-xl text-primary no-underline hover:underline">
                      {p.name}
                    </Link>
                  ))}
              </p>
            )}
            {series.state !== "draft" && series.playerIds.length > 0 && (
              <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
                {t.deathsOf}
                {players
                  .filter((p) => series.playerIds.includes(p.id))
                  .map((p) => (
                    <Link
                      key={p.id}
                      to="/admin/series/$id/players/$player/deaths"
                      params={{ id: series.id, player: p.id }}
                      className="font-heading text-xl text-primary no-underline hover:underline"
                    >
                      {p.name}
                    </Link>
                  ))}
              </p>
            )}
          </section>

          {synced && <KeysEditor key={series.playerIds.join()} seriesId={series.id} sectionClass={sectionClass} headingClass={headingClass} />}

          <Milestones milestones={draft.milestones} locked={finished} onChange={(milestones) => change({ milestones })} />

          <SettingsEditor
            key={settingsKey}
            held={held}
            draft={settingsDraft}
            setDraft={setSettingsDraft}
            catalogue={catalogue}
            liveGames={liveGames}
            sectionClass={sectionClass}
            headingClass={headingClass}
            absentNote={editable && packaged ? t.settingsComing : t.noSettings}
            notice={editable && !packaged && held.held ? t.settingsGoing : null}
          />

          <section aria-labelledby="series-showdown" className={sectionClass}>
            <h2 id="series-showdown" className={headingClass}>
              {BATTLE_SETTINGS_TITLE}
            </h2>
            <ShowdownFields
              value={draft.showdown}
              editable={editable}
              onChange={(showdown) => change({ showdown })}
              level={
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t-2 border-cell pt-3">
                  <label htmlFor="series-battle-level" className="text-[0.9375rem] font-bold text-white sm:text-base">
                    {t.battlesAt}
                  </label>
                  <input
                    id="series-battle-level"
                    inputMode="numeric"
                    disabled={!editable}
                    value={Number.isNaN(draft.battleLevel) ? "" : String(draft.battleLevel)}
                    aria-invalid={!Number.isInteger(draft.battleLevel) || draft.battleLevel < 1 || draft.battleLevel > 100}
                    onChange={(event) => change({ battleLevel: event.target.value.trim() === "" ? Number.NaN : Number(event.target.value) })}
                    className={cn(formFieldClass, "h-10 w-16 rounded-[9px] border-2 text-right tabular-nums")}
                  />
                </div>
              }
            />
          </section>

          {synced && <PackageMinimumEditor seriesId={series.id} sectionClass={sectionClass} headingClass={headingClass} />}

          <RulesEditor rules={draft.rules} rulesEs={draft.rulesEs} saved={series} rulebook={rulebookOf(series.number)} others={others} onChange={change} />

          {draft.examGate && (
            <ExamEditor
              series={series}
              settingsVersion={held.held?.version ?? null}
              onQuestions={(examQuestions) => setSeries((now) => ({ ...now, examQuestions }))}
              sectionClass={sectionClass}
              headingClass={headingClass}
            />
          )}

          {series.saveGate && series.state !== "draft" && <SaveGateEntries series={series} sectionClass={sectionClass} headingClass={headingClass} />}
        </div>

        <aside aria-label={t.saveAndStart} className="flex flex-col gap-4 max-lg:order-first lg:sticky lg:top-6 lg:w-90 lg:flex-none">
          <section aria-labelledby="series-state" className={cn(sectionClass, "gap-3 sm:px-5.5 sm:pt-5 sm:pb-5.5", running && "border-primary")}>
            <div className="flex items-baseline gap-3">
              <h2 id="series-state" className={cn(headingClass, "flex-1 sm:text-[2rem]")}>
                {editable ? t.beforeStart : running ? t.running : t.finished}
              </h2>
              {editable && (
                <span className="font-heading text-xl text-warning">
                  {t.of(checklist.filter((item) => item.done).length, checklist.length)}
                </span>
              )}
            </div>
            {editable && (
              <ul aria-label={t.checklist} className="m-0 flex list-none flex-col gap-1.5 p-0 sm:gap-2">
                {checklist.map((item) => (
                  <li key={item.label} className={cn("flex min-h-9.5 items-center gap-3 rounded-[10px] px-3", item.done ? "bg-box" : "bg-destructive/10")}>
                    <span
                      role="img"
                      aria-label={item.done ? t.done : t.missing}
                      className={cn("grid size-6 flex-none place-items-center rounded-md text-ink", item.done ? "bg-green" : "bg-destructive")}
                    >
                      <PixelIcon name={item.done ? "check" : "cross"} className={item.done ? "size-3" : "size-2.5"} />
                    </span>
                    <span className={cn("text-[0.9375rem] font-bold", item.done ? "text-foreground" : "text-stat-up")}>{item.label}</span>
                  </li>
                ))}
              </ul>
            )}
            {running && <p className="m-0 text-[0.9375rem] text-subtle">{t.runningNote}</p>}
            {finished && <p className="m-0 text-[0.9375rem] text-subtle">{t.finishedNote}</p>}
            {running &&
              (confirming === "finish" ? (
                <button type="button" disabled={busy} onClick={() => void run(finish)} className={buttonVariants({ variant: "go", className: "min-h-13 text-[1.625rem]" })}>
                  {t.finishForGood(series.name)}
                </button>
              ) : (
                <button type="button" disabled={busy} onClick={() => setConfirming("finish")} className={buttonVariants({ className: "min-h-13 text-[1.625rem]" })}>
                  {t.finishSeries}
                </button>
              ))}
            {editable && <span className="text-[0.8125rem] text-muted-foreground max-lg:hidden">{draft.hidden ? t.startHiddenNote : t.startNote}</span>}
          </section>

          <section
            aria-label={t.save}
            className="flex flex-col gap-3 rounded-2xl border-3 bg-card p-4 sm:px-5.5 sm:py-4.5 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-10 max-lg:rounded-none max-lg:border-x-0 max-lg:border-b-0 max-lg:bg-ink max-lg:px-4 max-lg:pt-3 max-lg:pb-4"
          >
            {error && (
              <p role="alert" className="m-0 text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="flex items-center gap-2.5">
              <button type="button" disabled={busy || !pending || !settingsValid} onClick={() => setReviewing("save")} className={buttonVariants({ className: "min-h-12.5 flex-1 text-[1.625rem]" })}>
                {saved && !busy && !pending ? (
                  <span role="status" className="flex items-center gap-2 text-green">
                    <PixelIcon name="check" className="size-3.5" />
                    {t.saved}
                  </span>
                ) : (
                  t.save
                )}
              </button>
              {editable && (
                <button type="button" disabled={busy || !ready || !settingsValid} onClick={startNow} className={buttonVariants({ variant: "go", className: "min-h-12.5 flex-[1.4] text-[1.625rem]" })}>
                  {t.start}
                </button>
              )}
            </div>
            {deletable && (
              <button
                type="button"
                disabled={busy}
                onClick={() => (confirming === "delete" ? void run(remove) : setConfirming("delete"))}
                className={cn(
                  "min-h-11 cursor-pointer rounded-[10px] border-2 font-heading text-[1.375rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-50 max-lg:hidden",
                  confirming === "delete" ? "border-destructive bg-destructive text-ink" : "border-destructive/50 bg-transparent text-destructive hover:bg-destructive/15",
                )}
              >
                {confirming === "delete" ? t.deleteForGood(series.name) : series.hidden ? t.deleteHidden : t.deleteDraft}
              </button>
            )}
          </section>
        </aside>
      </div>

      <SaveReview groups={groups} open={reviewing !== null} draft={editable} starting={reviewing === "start"} busy={busy} onConfirm={() => void commit(reviewing === "start")} onBack={() => setReviewing(null)} />

      {deletable && (
        <button
          type="button"
          disabled={busy}
          onClick={() => (confirming === "delete" ? void run(remove) : setConfirming("delete"))}
          className={cn(
            "min-h-11.5 cursor-pointer rounded-[10px] border-2 font-heading text-[1.375rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-50 lg:hidden",
            confirming === "delete" ? "border-destructive bg-destructive text-ink" : "border-destructive/50 bg-transparent text-destructive hover:bg-destructive/15",
          )}
        >
          {confirming === "delete" ? t.deleteForGood(series.name) : series.hidden ? t.deleteHidden : t.deleteDraft}
        </button>
      )}
    </main>
  );
}

function Preview({ name, scene, game, state, hidden }: { name: string; scene: Scene; game: string | null; state: AdminSeries["state"]; hidden: boolean }) {
  const look = SCENE_LOOK[scene];
  const desktop = useMediaQuery("(min-width: 40rem)");
  return (
    <section aria-label={t.previewLabel} className={cn("relative flex h-37.5 gap-3 overflow-hidden rounded-2xl border-4 border-cell p-3.5 sm:h-42.5 sm:px-8 sm:py-6", look.ground)}>
      <SceneArt scene={scene} width={desktop ? 338 : 110} height={desktop ? (scene === "night" ? 40 : 55) : 55} />
      <span className="relative flex min-w-0 flex-1 flex-col items-start justify-between gap-2">
        <span className={cn("truncate font-heading text-[3.5rem] leading-[0.85] text-white sm:text-[5rem]", SCENE_TITLE_ROOM, look.title)}>{name}</span>
        {game && <span className={cn("max-w-full truncate rounded-md px-2.5 py-0.5 text-[0.9375rem] font-extrabold max-sm:hidden sm:px-3 sm:text-[1.0625rem]", look.chip)}>{game}</span>}
      </span>
      <span className="relative flex flex-none flex-col items-end justify-between">
        <span className="flex gap-2">
          {hidden && <HiddenChip />}
          <span className={cn("rounded-md border-3 border-ink px-2.5 font-heading text-xl sm:px-3.5 sm:text-2xl", STATE_CHIP[state])}>{STATE_NAMES[state]}</span>
        </span>
        <span className="rounded-lg bg-ink/85 px-3 py-0.5 font-heading text-lg text-subtle max-sm:hidden">{t.preview}</span>
      </span>
    </section>
  );
}

function Milestones({
  milestones,
  locked,
  onChange,
}: {
  milestones: Draft["milestones"];
  locked: boolean;
  onChange: (milestones: Draft["milestones"]) => void;
}) {
  let round = 0;
  const heads = milestones.map((m) => ({ ...m, round: m.mark === "round" ? ++round : 0 }));
  const columns = `repeat(${Math.max(milestones.length, 1)}, minmax(0, 1fr))`;
  const set = (index: number, patch: Partial<Draft["milestones"][number]>) => onChange(milestones.map((m, i) => (i === index ? { ...m, ...patch } : m)));
  const pick = (index: number, mark: MilestoneMark) =>
    onChange(milestones.map((m, i) => (i === index ? { ...m, mark } : mark === "league" && m.mark === "league" ? { ...m, mark: "none" } : m)));
  const move = (index: number, by: number) => {
    const list = [...milestones];
    const [taken] = list.splice(index, 1);
    if (taken) list.splice(index + by, 0, taken);
    onChange(list);
  };

  return (
    <section aria-labelledby="series-milestones" className={sectionClass}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="series-milestones" className={headingClass}>
          {t.milestones}
        </h2>
        <span className="font-heading text-xl text-muted-foreground sm:text-[1.375rem]">{milestones.length}</span>
        <span className="ml-auto text-[0.8125rem] text-muted-foreground max-sm:hidden">{t.track}</span>
      </div>
      {milestones.length > 0 && (
        <div aria-hidden="true" className="grid overflow-hidden rounded-xl bg-box" style={{ gridTemplateColumns: columns }}>
          {heads.map((m, index) => (
            <span key={m.id ?? `new-${index}`} className={cn("flex flex-col items-center gap-2 pt-2.5 pb-3", m.round > 0 && "bg-round/12")}>
              <span className={cn("flex h-5 items-center font-heading text-lg leading-none whitespace-nowrap sm:text-[1.1875rem]", m.round > 0 ? "text-round-ink" : "text-muted-foreground")}>
                {m.mark === "tournament" ? <PixelIcon name="trophy" className="size-4 text-yellow" /> : shortName(m.name)}
              </span>
              <span className="relative grid h-6.5 w-full place-items-center max-sm:hidden">
                <span className={cn("absolute inset-x-0 top-2.75 h-1 bg-cell-hi", index === 0 && "left-1/2", index === heads.length - 1 && "right-1/2")} />
                {m.mark === "tournament" ? (
                  <span className="relative grid size-6.5 place-items-center rounded-full border-2 border-trophy-rim bg-trophy">
                    <PixelIcon name="trophy" className="size-3.5 text-yellow" />
                  </span>
                ) : (
                  <span className={cn("relative rounded-full bg-cell", m.round > 0 ? "size-4.5 ring-3 ring-round" : "size-3 ring-3 ring-cell-hi")} />
                )}
              </span>
            </span>
          ))}
        </div>
      )}
      <ol className="m-0 flex list-none flex-col gap-2 p-0 sm:gap-1.5">
        {milestones.map((m, index) => (
          <li
            key={m.id ?? `new-${index}`}
            className="flex flex-col gap-2 rounded-xl border-2 border-cell bg-box p-2.5 sm:min-h-13.5 sm:flex-row sm:items-center sm:gap-2.5 sm:py-0 sm:pr-2 sm:pl-3"
          >
            <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2.5">
              <span className="w-5 flex-none text-center font-heading text-xl text-faint sm:w-6 sm:text-[1.375rem]">{index + 1}</span>
              <input
                aria-label={t.milestone(index + 1)}
                required
                maxLength={40}
                disabled={locked}
                value={m.name}
                onChange={(event) => set(index, { name: event.target.value })}
                className={cn(formFieldClass, "h-10 min-w-0 flex-1 rounded-[9px] border-2 text-[0.9375rem] sm:text-base")}
              />
              {!locked && (
                <span className="flex flex-none sm:order-last">
                  <MoveButton label={t.moveUp} icon="up" disabled={index === 0} onClick={() => move(index, -1)} />
                  <MoveButton label={t.moveDown} icon="down" disabled={index === milestones.length - 1} onClick={() => move(index, 1)} />
                  <button
                    type="button"
                    aria-label={t.remove}
                    title={t.remove}
                    onClick={() => onChange(milestones.filter((_, i) => i !== index))}
                    className="grid h-10 w-8.5 cursor-pointer place-items-center rounded-lg text-destructive outline-none hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50 sm:size-9"
                  >
                    <PixelIcon name="cross" className="size-3" />
                  </button>
                </span>
              )}
            </div>
            <div
              role="radiogroup"
              aria-label={t.milestoneKind(index + 1)}
              className="grid flex-none grid-cols-2 gap-0.75 rounded-[10px] border-2 bg-ink p-0.75 sm:flex"
            >
              {MILESTONE_MARKS.map((mark) => (
                <button
                  key={mark}
                  type="button"
                  role="radio"
                  aria-checked={m.mark === mark}
                  disabled={locked}
                  onClick={() => pick(index, mark)}
                  className={cn(
                    "min-h-8.5 cursor-pointer rounded-[7px] px-3 font-heading text-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default sm:min-h-8 sm:text-[1.1875rem]",
                    m.mark === mark ? MARK_ON[mark] : "text-muted-foreground enabled:hover:bg-card enabled:hover:text-white",
                  )}
                >
                  {MARK_NAMES[mark]}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      {!locked && (
        <button
          type="button"
          onClick={() => onChange([...milestones, { name: "", mark: "none" }])}
          className="flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl border-3 border-dashed border-cell-hi font-heading text-[1.375rem] text-subtle outline-none hover:border-primary hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-2xl"
        >
          <PixelIcon name="plus" className="size-3.5" />
          {t.addMilestone}
        </button>
      )}
    </section>
  );
}

function MoveButton({ label, icon, disabled, onClick }: { label: string; icon: "up" | "down"; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-10 w-8.5 cursor-pointer place-items-center rounded-lg text-muted-foreground outline-none enabled:hover:bg-cell enabled:hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-35 sm:size-9"
    >
      <PixelIcon name={icon} className="size-3.5" />
    </button>
  );
}

const RULES_LANGUAGES = [
  { key: "rulesEs", name: t.languages.es },
  { key: "rules", name: t.languages.en },
] as const;

function RulebookNotice({
  rulebook,
  draft,
  saved,
  onLoad,
}: {
  rulebook: Rulebook;
  draft: { rules: string; rulesEs: string };
  saved: { rules: string; rulesEs: string };
  onLoad: () => void;
}) {
  const held = RULES_LANGUAGES.filter(({ key }) => rulebook[key] !== undefined);
  const unlike = (text: { rules: string; rulesEs: string }) => held.filter(({ key }) => rulebook[key] !== text[key].trim());
  const names = (languages: readonly { name: string }[]) => new Intl.ListFormat(locale).format(languages.map(({ name }) => name));
  const differing = unlike(draft);
  const pending = unlike(saved).length > 0;
  return (
    <div role="group" aria-label={t.rulebookTitle} className="flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-xl bg-box px-3.5 py-2.5">
      <p aria-live="polite" className={cn("m-0 min-w-56 flex-1 text-[0.9375rem]", differing.length > 0 ? "font-bold text-warning" : pending ? "font-bold text-white" : "text-subtle")}>
        {differing.length > 0 ? t.rulebookDiffers(names(differing)) : pending ? t.rulebookLoaded : t.rulebookSame(names(held))}
      </p>
      {differing.length > 0 && (
        <button type="button" onClick={onLoad} className={buttonVariants({ className: "min-h-10.5 px-4 text-[1.375rem]" })}>
          {t.loadRulebook}
        </button>
      )}
    </div>
  );
}

function RulesEditor({
  rules,
  rulesEs,
  saved,
  rulebook,
  others,
  onChange,
}: {
  rules: string;
  rulesEs: string;
  saved: { rules: string; rulesEs: string };
  rulebook: Rulebook | undefined;
  others: AdminSeries[];
  onChange: (next: { rules?: string; rulesEs?: string }) => void;
}) {
  const sources = others.filter((s) => s.rules.trim() !== "" || s.rulesEs.trim() !== "");
  const [source, setSource] = useState("");
  const [language, setLanguage] = useState<Lang>("es");
  const picked = sources.find((s) => s.id === source) ?? sources[0];

  return (
    <section aria-labelledby="series-rules" className={sectionClass}>
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <h2 id="series-rules" className={cn(headingClass, "flex-1")}>
          {t.rules}
        </h2>
        {sources.length > 0 && (
          <div className="flex w-full gap-2 sm:w-auto sm:gap-2.5">
            <SelectField label={t.copyFrom} size="sm" value={picked?.id ?? ""} onChange={setSource} options={sources.map((s) => ({ value: s.id, label: s.name }))} className="max-sm:flex-1" />
            <button type="button" disabled={!picked} onClick={() => picked && onChange({ rules: picked.rules, rulesEs: picked.rulesEs })} className={buttonVariants({ className: "min-h-10.5 px-4 text-[1.375rem]" })}>
              {t.copy}
            </button>
          </div>
        )}
      </div>
      {rulebook && <RulebookNotice rulebook={rulebook} draft={{ rules, rulesEs }} saved={saved} onLoad={() => onChange(rulebook)} />}
      <Segmented
        label={t.rulesLanguage}
        options={[
          { value: "es", label: "Español" },
          { value: "en", label: "English" },
        ]}
        value={language}
        onChange={setLanguage}
        className="self-start"
      />
      <div className="relative flex flex-col">
      <textarea
        aria-label={t.rulesLabel}
        lang={language}
        value={language === "es" ? rulesEs : rules}
        onChange={(event) => onChange(language === "es" ? { rulesEs: event.target.value } : { rules: event.target.value })}
        rows={14}
        className="min-h-60 resize-y rounded-xl border-3 bg-ink py-3 pr-14 pl-3 font-mono text-[0.8125rem] leading-relaxed text-foreground outline-none focus:border-primary focus:ring-3 focus:ring-ring/30 sm:min-h-75 sm:py-3.5 sm:pr-16 sm:pl-4 sm:text-sm"
      />
      <svg role="img" aria-label={t.markdown} viewBox="0 0 208 128" className="pointer-events-none absolute top-3 right-3.5 h-4.5 w-auto text-muted-foreground sm:top-3.5 sm:right-4.5">
        <title>{t.markdown}</title>
        <rect width="198" height="118" x="5" y="5" rx="10" fill="none" stroke="currentColor" strokeWidth="10" />
        <path fill="currentColor" d="M30 98V30h20l20 25 20-25h20v68H90V59L70 84 50 59v39zm125 0-30-33h20V30h20v35h20z" />
      </svg>
      </div>
    </section>
  );
}
