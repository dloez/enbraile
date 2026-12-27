import { useState, type ReactNode } from "react";
import { Bookmark, BookmarkCheck, Check, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ItemIcon } from "@/components/pc/bag";
import { TypeTag } from "@/components/pc/summary";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { displayName, STAT_LABELS, type Mon } from "../../../shared/mon";
import { describeAbility, describeItem, describeMove, describeNature } from "../../../shared/describe";
import { nextTeamName, teamDone } from "../../../shared/team";
import { sameBuild, SET_NAME_MAX, SET_NOTES_MAX, setMade, setName, setNotes, type SavedSet, type SetBuild, type SetTeam } from "../../../shared/set";
import { EditorHead, editorScroll } from "@/teams/components/editors";
import { applyToTeam } from "@/teams/sets";
import { TagRow } from "@/teams/components/tags";
import type { Standing } from "../../../shared/mon";
import { withStanding } from "../../../shared/tags";
import { messages } from "../../../shared/i18n";

const t = messages({
  en: {
    title: "Saved sets",
    yours: (name: string) => `Your ${name} sets`,
    noSeries: "A set belongs to a series, and this team has none to file it under",
    none: (name: string) => `No saved sets for ${name} yet`,
    linked: "This Pokémon has it",
    apply: "Apply",
    applied: "Applied",
    overwrite: "Save this Pokémon into it",
    overwriteTitle: "Overwrite the set's item, ability, nature and moves with this Pokémon's",
    edit: "Rename or edit notes",
    delete: "Delete",
    confirmDelete: "Confirm delete",
    name: "Name",
    notes: "Notes",
    save: "Save",
    cancel: "Cancel",
    saveNew: "Save this Pokémon as a new set",
    saveNewNote: "Keeps its item, ability, nature and moves; its level, EVs and IVs stay with each team's Pokémon.",
    noItem: "No item",
    leftOut: "Left out",
    failed: "Something went wrong",
    alsoTitle: (name: string) => `${name} is on other teams`,
    alsoNote: "Pick the teams to update. Locked teams are left as they are.",
    update: (n: number) => (n === 1 ? "Update 1 team" : `Update ${n} teams`),
    onlyThis: "Only this team",
    updating: "Updating…",
    updated: "Updated",
    notUpdated: (reason: string) => `Not updated: ${reason}`,
    done: "Done",
    otherTeams: (n: number) => (n === 1 ? "On 1 other team" : `On ${n} other teams`),
    followsPokemon: "Its tags follow the Pokémon carrying it",
    ownTags: "Its own tags",
    follow: "Follow the Pokémon's",
  },
  es: {
    title: "Sets guardados",
    yours: (name: string) => `Tus sets de ${name}`,
    noSeries: "Un set pertenece a una serie, y este equipo no tiene ninguna en la que guardarlo",
    none: (name: string) => `Aún no tienes sets guardados de ${name}`,
    linked: "Este Pokémon lo tiene",
    apply: "Aplicar",
    applied: "Aplicado",
    overwrite: "Guardar este Pokémon en él",
    overwriteTitle: "Sustituir el objeto, la habilidad, la naturaleza y los movimientos del set por los de este Pokémon",
    edit: "Renombrar o editar notas",
    delete: "Borrar",
    confirmDelete: "Confirmar",
    name: "Nombre",
    notes: "Notas",
    save: "Guardar",
    cancel: "Cancelar",
    saveNew: "Guardar este Pokémon como set nuevo",
    saveNewNote: "Guarda su objeto, habilidad, naturaleza y movimientos; el nivel, los EVs y los IVs se quedan con el Pokémon de cada equipo.",
    noItem: "Sin objeto",
    leftOut: "Se queda fuera",
    failed: "Algo ha fallado",
    alsoTitle: (name: string) => `${name} está en otros equipos`,
    alsoNote: "Elige los equipos que actualizar. Los equipos bloqueados se quedan como están.",
    update: (n: number) => (n === 1 ? "Actualizar 1 equipo" : `Actualizar ${n} equipos`),
    onlyThis: "Solo este equipo",
    updating: "Actualizando…",
    updated: "Actualizado",
    notUpdated: (reason: string) => `No se ha actualizado: ${reason}`,
    done: "Hecho",
    otherTeams: (n: number) => (n === 1 ? "En 1 equipo más" : `En ${n} equipos más`),
    followsPokemon: "Sus etiquetas siguen al Pokémon que lo lleva",
    ownTags: "Etiquetas propias",
    follow: "Seguir las del Pokémon",
  },
});

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

const field = "w-full rounded-lg border-3 bg-ink px-2.5 py-1.5 text-[0.9375rem] text-foreground outline-none focus-visible:border-primary";

type Outcome = { team: SetTeam; state: "busy" } | { team: SetTeam; state: "done"; left: string[] } | { team: SetTeam; state: "failed"; reason: string };

export function SavedSets({ mon, build, linked, sets, series, teamId, pokemonTags, standing, onTags, back, onBack, onApply, onSaved, onChanged }: {
  mon: Mon;
  build: SetBuild;
  linked: string | null;
  sets: readonly SavedSet[];
  series: number | null;
  teamId: string;
  pokemonTags: readonly string[];
  standing: Standing;
  onTags: (set: SavedSet, tags: string[] | null) => void;
  back: string;
  onBack: () => void;
  onApply: (set: SavedSet) => string[];
  onSaved: (set: SavedSet) => void;
  onChanged: () => void;
}) {
  const name = displayName(mon);
  const [left, setLeft] = useState<{ set: string; lines: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<{ set: SavedSet; teams: SetTeam[] } | null>(null);

  async function overwrite(set: SavedSet) {
    setError(null);
    try {
      await api(`/sets/${encodeURIComponent(set.id)}`, teamDone, { method: "PUT", body: build });
      const saved = { ...set, ...build, moves: [...build.moves] };
      onSaved(saved);
      onChanged();
      const others = set.teams.filter((team) => team.id !== teamId);
      if (others.length > 0) setAsking({ set: saved, teams: others });
    } catch (caught) {
      setError(message(caught));
    }
  }

  async function create(draft: { name: string; notes: string }) {
    if (series === null) return;
    setError(null);
    try {
      const made = await api("/sets", setMade, { body: { series, species: mon.species.id, ...draft, ...build } });
      onSaved({ id: made.id, series, species: mon.species.id, ...draft, ...build, moves: [...build.moves], tags: null, teams: [], updatedAt: new Date().toISOString() });
      onChanged();
    } catch (caught) {
      setError(message(caught));
    }
  }

  if (asking) return <AlsoUpdate set={asking.set} teams={asking.teams} back={back} onBack={onBack} />;

  return (
    <>
      <EditorHead who={name} what={t.title} back={back} onBack={onBack} />
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className={cn(editorScroll, "gap-2.5")}>
        <h3 className="m-0 font-heading text-xl font-normal text-muted-foreground">{t.yours(name)}</h3>
        {sets.length === 0 && <p className="m-0 rounded-xl border-3 border-dashed border-cell-hi px-4 py-5 text-center font-heading text-xl text-subtle">{t.none(name)}</p>}
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {sets.map((set) => (
            <SetCard
              key={set.id}
              set={set}
              teamId={teamId}
              linked={set.id === linked}
              same={sameBuild(set, build)}
              left={left?.set === set.id ? left.lines : null}
              tags={
                <SetTags set={set} pokemonTags={pokemonTags} standing={standing} onTags={(next) => onTags(set, next)} />
              }
              onApply={() => setLeft({ set: set.id, lines: onApply(set) })}
              onOverwrite={() => void overwrite(set)}
              onChanged={onChanged}
              onError={setError}
            />
          ))}
        </ul>
        {series === null ? <p className="m-0 text-sm text-subtle">{t.noSeries}</p> : <NewSet names={sets.map((set) => set.name)} base={mon.species.name} onCreate={(draft) => void create(draft)} />}
      </div>
    </>
  );
}

function BuildLines({ build }: { build: SetBuild }) {
  const item = build.item ? describeItem({ item: build.item, quantity: 1 }) : null;
  const nature = describeNature(build.nature);
  return (
    <>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm font-extrabold">
        <span className="flex min-w-0 items-center gap-1">
          {item && <ItemIcon item={item} />}
          <span className={cn("truncate", !item && "text-muted-foreground")}>{item ? item.name : t.noItem}</span>
        </span>
        {build.ability && <span className="truncate">{describeAbility(build.ability).name}</span>}
        {nature && (
          <span className="flex items-center gap-1.5">
            {nature.name}
            {nature.plus && nature.minus && nature.plus !== nature.minus && (
              <span className="font-heading text-base leading-none">
                <span className="text-stat-up">+{STAT_LABELS[nature.plus]}</span> <span className="text-stat-down">−{STAT_LABELS[nature.minus]}</span>
              </span>
            )}
          </span>
        )}
      </div>
      <ol className="m-0 grid list-none grid-cols-2 gap-1.5 p-0">
        {build.moves.map((id, at) => {
          const move = id ? describeMove(id) : null;
          return (
            <li key={at} className="flex min-w-0 items-center gap-1.5 rounded-lg bg-ink/45 px-2 py-1">
              {move && <TypeTag type={move.type} className="flex-none px-1.5 text-[0.875rem] leading-4.5" />}
              <span className={cn("min-w-0 truncate text-sm font-extrabold", !move && "text-muted-foreground")}>{move ? move.name : "—"}</span>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function SetTags({ set, pokemonTags, standing, onTags }: { set: SavedSet; pokemonTags: readonly string[]; standing: Standing; onTags: (tags: string[] | null) => void }) {
  const stored = set.tags ?? [...pokemonTags];
  return (
    <div className="flex flex-col gap-1">
      <TagRow ids={withStanding(stored, standing)} stored={stored} standing={standing} onChange={onTags} />
      <span className="flex items-center gap-2 font-heading text-base text-muted-foreground">
        {set.tags === null ? t.followsPokemon : t.ownTags}
        {set.tags !== null && (
          <button type="button" onClick={() => onTags(null)} className="cursor-pointer border-none bg-transparent p-0 font-heading text-base text-primary hover:underline">
            {t.follow}
          </button>
        )}
      </span>
    </div>
  );
}

function SetCard({ set, teamId, linked, same, left, tags, onApply, onOverwrite, onChanged, onError }: {
  set: SavedSet;
  tags: ReactNode;
  teamId: string;
  linked: boolean;
  same: boolean;
  left: string[] | null;
  onApply: () => void;
  onOverwrite: () => void;
  onChanged: () => void;
  onError: (error: string | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const others = set.teams.filter((team) => team.id !== teamId).length;

  async function remove() {
    onError(null);
    try {
      await api(`/sets/${encodeURIComponent(set.id)}`, teamDone, { method: "DELETE" });
      onChanged();
    } catch (caught) {
      onError(message(caught));
    }
  }

  async function rename(draft: { name: string; notes: string }) {
    onError(null);
    try {
      await api(`/sets/${encodeURIComponent(set.id)}`, teamDone, { method: "PUT", body: draft });
      setEditing(false);
      onChanged();
    } catch (caught) {
      onError(message(caught));
    }
  }

  return (
    <li className={cn("flex flex-col gap-2 rounded-[14px] border-3 bg-box p-2.5", linked ? "border-primary" : "border-cell")}>
      {editing ? (
        <Draft initial={{ name: set.name, notes: set.notes }} onCancel={() => setEditing(false)} onSave={(draft) => void rename(draft)} />
      ) : (
        <div className="flex min-w-0 items-start gap-2">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex min-w-0 items-center gap-2">
              {linked ? <BookmarkCheck className="size-4 flex-none text-primary" aria-hidden="true" /> : <Bookmark className="size-4 flex-none text-faint" aria-hidden="true" />}
              <span className="truncate font-heading text-[1.5rem] leading-none">{set.name}</span>
              {linked && <span className="flex-none font-heading text-base text-primary">{t.linked}</span>}
            </span>
            {set.notes && <span className="text-sm whitespace-pre-line text-subtle">{set.notes}</span>}
            {others > 0 && <span className="font-heading text-base text-muted-foreground">{t.otherTeams(others)}</span>}
          </span>
          <button
            type="button"
            aria-label={t.edit}
            title={t.edit}
            onClick={() => setEditing(true)}
            className="grid size-8.5 flex-none cursor-pointer place-items-center rounded-lg border-3 border-cell-hi bg-cell text-subtle outline-none hover:border-primary hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Pencil className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={confirming ? t.confirmDelete : t.delete}
            title={t.delete}
            onClick={() => (confirming ? void remove() : setConfirming(true))}
            onBlur={() => setConfirming(false)}
            className={cn(
              "grid h-8.5 min-w-8.5 flex-none cursor-pointer place-items-center rounded-lg border-3 px-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              confirming ? "border-destructive bg-destructive font-heading text-lg text-white" : "border-cell-hi bg-cell text-subtle hover:border-destructive hover:text-destructive",
            )}
          >
            {confirming ? t.confirmDelete : <Trash2 className="size-3.5" aria-hidden="true" />}
          </button>
        </div>
      )}
      <BuildLines build={set} />
      {tags}
      {left && left.length > 0 && (
        <div role="status" className="flex flex-col gap-0.5 rounded-lg border-2 border-warning bg-warning-soft px-2.5 py-1.5 text-sm text-warning-ink">
          <span className="font-heading text-base">{t.leftOut}</span>
          {left.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button className="min-h-10" disabled={same && linked} onClick={onApply}>
          {same && linked ? <Check className="size-4 text-primary" aria-hidden="true" /> : null}
          {same && linked ? t.applied : t.apply}
        </Button>
        <Button className="min-h-10" variant="ghost" disabled={same} title={t.overwriteTitle} onClick={onOverwrite}>
          {t.overwrite}
        </Button>
      </div>
    </li>
  );
}

function Draft({ initial, onCancel, onSave }: { initial: { name: string; notes: string }; onCancel?: () => void; onSave: (draft: { name: string; notes: string }) => void }) {
  const [name, setNameText] = useState(initial.name);
  const [notes, setNotesText] = useState(initial.notes);
  const parsedName = setName.safeParse(name);
  const parsedNotes = setNotes.safeParse(notes);
  const ok = parsedName.success && parsedNotes.success;
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (parsedName.success && parsedNotes.success) onSave({ name: parsedName.data, notes: parsedNotes.data });
      }}
    >
      <label className="flex flex-col gap-1">
        <span className="font-heading text-base text-muted-foreground">{t.name}</span>
        <input value={name} maxLength={SET_NAME_MAX} onChange={(event) => setNameText(event.target.value)} className={field} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-heading text-base text-muted-foreground">{t.notes}</span>
        <textarea value={notes} maxLength={SET_NOTES_MAX} rows={2} onChange={(event) => setNotesText(event.target.value)} className={cn(field, "resize-y")} />
      </label>
      <div className="flex gap-2">
        <Button type="submit" className="min-h-10" disabled={!ok}>
          {t.save}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" className="min-h-10" onClick={onCancel}>
            {t.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}

function NewSet({ names, base, onCreate }: { names: readonly string[]; base: string; onCreate: (draft: { name: string; notes: string }) => void }) {
  return (
    <section className="flex flex-col gap-2 rounded-[14px] border-3 border-dashed border-cell-hi p-2.5">
      <h3 className="m-0 font-heading text-xl font-normal">{t.saveNew}</h3>
      <p className="m-0 text-sm text-subtle">{t.saveNewNote}</p>
      <Draft key={names.length} initial={{ name: nextTeamName(names, base), notes: "" }} onSave={onCreate} />
    </section>
  );
}

function AlsoUpdate({ set, teams, back, onBack }: { set: SavedSet; teams: readonly SetTeam[]; back: string; onBack: () => void }) {
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set(teams.map((team) => team.id)));
  const [outcomes, setOutcomes] = useState<Outcome[] | null>(null);
  const running = outcomes?.some((one) => one.state === "busy") ?? false;

  async function run() {
    const chosen = teams.filter((team) => picked.has(team.id));
    setOutcomes(chosen.map((team) => ({ team, state: "busy" })));
    const results = await Promise.all(
      chosen.map(async (team): Promise<Outcome> => {
        try {
          return { team, state: "done", left: await applyToTeam(team.id, set) };
        } catch (caught) {
          return { team, state: "failed", reason: message(caught) };
        }
      }),
    );
    setOutcomes(results);
  }

  return (
    <>
      <EditorHead who={set.name} what={t.title} back={back} onBack={onBack} />
      <div className={cn(editorScroll, "gap-2.5")}>
        <h3 className="m-0 font-heading text-[1.5rem] font-normal">{t.alsoTitle(set.name)}</h3>
        <p className="m-0 text-sm text-subtle">{t.alsoNote}</p>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {teams.map((team) => {
            const outcome = outcomes?.find((one) => one.team.id === team.id);
            return (
              <li key={team.id} className="flex flex-col gap-1 rounded-[10px] border-3 border-cell bg-box px-2.5 py-2">
                <label className="flex cursor-pointer items-center gap-2.5 font-heading text-xl">
                  <input
                    type="checkbox"
                    checked={picked.has(team.id)}
                    disabled={outcomes !== null}
                    onChange={(event) => {
                      const next = new Set(picked);
                      if (event.target.checked) next.add(team.id);
                      else next.delete(team.id);
                      setPicked(next);
                    }}
                    className="size-5 accent-[var(--primary)]"
                  />
                  <a href={`/teams/${encodeURIComponent(team.id)}`} target="_blank" rel="noreferrer" className="min-w-0 truncate text-foreground hover:text-primary">
                    {team.name}
                  </a>
                  <span className="flex-1" />
                  {outcome?.state === "busy" && <span className="text-base text-muted-foreground">{t.updating}</span>}
                  {outcome?.state === "done" && <span className="text-base text-green">{t.updated}</span>}
                </label>
                {outcome?.state === "failed" && (
                  <span role="alert" className="text-sm text-destructive">
                    {t.notUpdated(outcome.reason)}
                  </span>
                )}
                {outcome?.state === "done" && outcome.left.length > 0 && (
                  <span className="flex flex-col text-sm text-warning-ink">
                    <span className="font-heading text-base">{t.leftOut}</span>
                    {outcome.left.map((line) => (
                      <span key={line}>{line}</span>
                    ))}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-2">
          {outcomes === null ? (
            <>
              <Button variant="go" className="min-h-11" disabled={picked.size === 0} onClick={() => void run()}>
                {t.update(picked.size)}
              </Button>
              <Button className="min-h-11" onClick={onBack}>
                {t.onlyThis}
              </Button>
            </>
          ) : (
            <Button className="min-h-11" disabled={running} onClick={onBack}>
              {t.done}
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
