import { useState, type ReactNode } from "react";
import { Check, Pencil, Plus, Tag, Trash2, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { Standing } from "../../../shared/mon";
import { DEFAULT_TAGS, FORBIDDEN, RESTRICTED, UNTAGGED, tagLabel, tagName, TAG_NAME_MAX, withStanding, type CustomTag } from "../../../shared/tags";
import { useTags } from "@/teams/tags";
import { messages } from "../../../shared/i18n";

const t = messages({
  en: {
    tags: "Tags",
    edit: "Edit tags",
    none: "No tags",
    defaults: "Tags",
    yours: "Your tags",
    newTag: "New tag",
    add: "Add",
    rename: "Rename",
    remove: "Delete this tag everywhere",
    confirm: "Delete?",
    save: "Save",
    cancel: "Cancel",
    auto: "Set by the series' rules",
    filter: "Filter by tags",
    clear: "Clear",
    filterNote: "Shows the Pokémon with every tag picked",
    untagged: "Unclassified",
    untaggedTitle: "The Pokémon with no tag, Forbidden and Restricted included, nor any of your sets of its species",
    count: (n: number) => (n === 0 ? "Tags" : `Tags · ${n}`),
  },
  es: {
    tags: "Etiquetas",
    edit: "Editar etiquetas",
    none: "Sin etiquetas",
    defaults: "Etiquetas",
    yours: "Tus etiquetas",
    newTag: "Etiqueta nueva",
    add: "Añadir",
    rename: "Renombrar",
    remove: "Borrar esta etiqueta de todas partes",
    confirm: "¿Borrar?",
    save: "Guardar",
    cancel: "Cancelar",
    auto: "Puesta por las reglas de la serie",
    filter: "Filtrar por etiquetas",
    clear: "Quitar",
    filterNote: "Muestra los Pokémon con todas las etiquetas elegidas",
    untagged: "Sin clasificar",
    untaggedTitle: "Los Pokémon sin ninguna etiqueta, Prohibido y Restringido incluidos, ni ninguno de tus sets de su especie",
    count: (n: number) => (n === 0 ? "Etiquetas" : `Etiquetas · ${n}`),
  },
});

function chipTone(id: string): string {
  if (id === FORBIDDEN) return "border-destructive bg-destructive-soft text-destructive";
  if (id === RESTRICTED) return "border-yellow bg-cell text-yellow";
  if (id === "useless") return "border-warning bg-warning-soft text-warning-ink";
  return "border-cell-hi bg-cell text-subtle";
}

export function TagChips({ ids, custom, className }: { ids: readonly string[]; custom: readonly CustomTag[]; className?: string }) {
  const shown = ids.flatMap((id) => {
    const label = tagLabel(id, custom);
    return label ? [{ id, label }] : [];
  });
  if (shown.length === 0) return null;
  return (
    <span className={cn("flex min-w-0 flex-wrap gap-1", className)}>
      {shown.map((tag) => (
        <span key={tag.id} className={cn("rounded-[5px] border-2 px-1.5 font-heading text-base leading-5 whitespace-nowrap", chipTone(tag.id))}>
          {tag.label}
        </span>
      ))}
    </span>
  );
}

function Check2({ on, disabled, label, title, onToggle }: { on: boolean; disabled?: boolean; label: string; title?: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      disabled={disabled}
      title={title}
      onClick={onToggle}
      className="flex min-h-9 w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg border-none bg-transparent px-2 text-left text-foreground outline-none enabled:hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default"
    >
      <span className={cn("grid size-5 flex-none place-items-center rounded-[5px] border-2", on ? "border-primary bg-primary text-ink" : "border-cell-hi bg-ink", disabled && "opacity-60")}>
        {on && <Check className="size-3.5" strokeWidth={3.5} aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1 truncate font-heading text-lg">{label}</span>
    </button>
  );
}

function CustomRow({ tag, on, onToggle }: { tag: CustomTag; on: boolean; onToggle: () => void }) {
  const tags = useTags();
  const [draft, setDraft] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (draft !== null) {
    const parsed = tagName.safeParse(draft);
    return (
      <form
        className="flex items-center gap-1 px-1"
        onSubmit={(event) => {
          event.preventDefault();
          if (!parsed.success) return;
          tags.rename(tag.id, parsed.data).then(
            () => setDraft(null),
            (caught: unknown) => setError(caught instanceof Error ? caught.message : String(caught)),
          );
        }}
      >
        <input autoFocus value={draft} maxLength={TAG_NAME_MAX} aria-label={t.rename} onChange={(event) => setDraft(event.target.value)} className="h-8 min-w-0 flex-1 rounded-md border-2 bg-background px-2 text-sm outline-none focus-visible:border-primary" />
        <button type="submit" aria-label={t.save} disabled={!parsed.success} className="grid size-8 cursor-pointer place-items-center rounded-md border-none bg-transparent text-primary hover:bg-cell disabled:opacity-45">
          <Check className="size-4" aria-hidden="true" />
        </button>
        <button type="button" aria-label={t.cancel} onClick={() => setDraft(null)} className="grid size-8 cursor-pointer place-items-center rounded-md border-none bg-transparent text-subtle hover:bg-cell">
          <X className="size-4" aria-hidden="true" />
        </button>
        {error && <span className="text-xs text-destructive">{error}</span>}
      </form>
    );
  }
  return (
    <div className="flex items-center gap-0.5">
      <Check2 on={on} label={tag.name} onToggle={onToggle} />
      <button type="button" aria-label={t.rename} title={t.rename} onClick={() => setDraft(tag.name)} className="grid size-8 flex-none cursor-pointer place-items-center rounded-md border-none bg-transparent text-faint hover:bg-cell hover:text-white">
        <Pencil className="size-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={confirming ? t.confirm : t.remove}
        title={t.remove}
        onClick={() => (confirming ? void tags.remove(tag.id) : setConfirming(true))}
        onBlur={() => setConfirming(false)}
        className={cn("grid h-8 min-w-8 flex-none cursor-pointer place-items-center rounded-md border-none px-1 font-heading text-base", confirming ? "bg-destructive text-white" : "bg-transparent text-faint hover:bg-cell hover:text-destructive")}
      >
        {confirming ? t.confirm : <Trash2 className="size-3.5" aria-hidden="true" />}
      </button>
    </div>
  );
}

export function TagList({ value, standing, onChange }: { value: readonly string[]; standing: Standing; onChange: (next: string[]) => void }) {
  const tags = useTags();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((tag) => tag !== id) : [...value, id]);
  const parsed = tagName.safeParse(draft);
  return (
    <div className="flex max-h-[min(28rem,70svh)] flex-col gap-1 overflow-y-auto overscroll-contain [scrollbar-color:var(--cell-hi)_transparent] [scrollbar-width:thin]">
      <span className="px-2 pt-1 font-heading text-base text-muted-foreground">{t.defaults}</span>
      {DEFAULT_TAGS.map((id) =>
        id === standing ? (
          <Check2 key={id} on disabled label={tagLabel(id, [])!} title={t.auto} onToggle={() => undefined} />
        ) : (
          <Check2 key={id} on={value.includes(id)} label={tagLabel(id, [])!} onToggle={() => toggle(id)} />
        ),
      )}
      <span className="px-2 pt-2 font-heading text-base text-muted-foreground">{t.yours}</span>
      {tags.custom.map((tag) => (
        <CustomRow key={tag.id} tag={tag} on={value.includes(tag.id)} onToggle={() => toggle(tag.id)} />
      ))}
      <form
        className="flex items-center gap-1 px-1 pt-1"
        onSubmit={(event) => {
          event.preventDefault();
          if (!parsed.success) return;
          setError(null);
          tags.create(parsed.data).then(
            (id) => {
              setDraft("");
              onChange([...value, id]);
            },
            (caught: unknown) => setError(caught instanceof Error ? caught.message : String(caught)),
          );
        }}
      >
        <input value={draft} maxLength={TAG_NAME_MAX} placeholder={t.newTag} aria-label={t.newTag} onChange={(event) => setDraft(event.target.value)} className="h-9 min-w-0 flex-1 rounded-md border-2 bg-background px-2 text-sm outline-none focus-visible:border-primary" />
        <button type="submit" disabled={!parsed.success} className={buttonVariants({ size: "icon-sm", className: "size-9" })} aria-label={t.add} title={t.add}>
          <Plus className="size-4" aria-hidden="true" />
        </button>
      </form>
      {error && (
        <p role="alert" className="m-0 px-2 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function TagRow({ ids, stored, standing, label, onChange, className }: {
  ids: readonly string[];
  stored: readonly string[];
  standing: Standing;
  label?: ReactNode;
  onChange?: (next: string[]) => void;
  className?: string;
}) {
  const tags = useTags();
  return (
    <div className={cn("flex min-w-0 items-center gap-1.5", className)}>
      <Tag className="size-3.5 flex-none text-faint" aria-hidden="true" />
      {label && <span className="max-w-[45%] flex-none truncate font-heading text-base text-primary">{label}</span>}
      {ids.length > 0 ? <TagChips ids={ids} custom={tags.custom} className="flex-1" /> : <span className="flex-1 font-heading text-base text-muted-foreground">{t.none}</span>}
      {onChange && (
        <Popover>
          <PopoverTrigger aria-label={t.edit} title={t.edit} className="grid size-7 flex-none cursor-pointer place-items-center rounded-md border-2 border-cell-hi bg-cell text-subtle outline-none hover:border-primary hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50">
            <Pencil className="size-3.5" aria-hidden="true" />
          </PopoverTrigger>
          <PopoverContent align="end" sideOffset={6} aria-label={t.edit} className="w-64">
            <TagList value={stored} standing={standing} onChange={onChange} />
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

export function TagFilter({ value, onChange }: { value: readonly string[]; onChange: (next: string[]) => void }) {
  const tags = useTags();
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((tag) => tag !== id) : [...value.filter((tag) => tag !== UNTAGGED), id]);
  const untagged = value.includes(UNTAGGED);
  return (
    <Popover>
      <PopoverTrigger title={t.filter} className={cn(buttonVariants({ className: "min-h-12" }), value.length > 0 && "bg-primary text-primary-foreground hover:bg-primary")}>
        <Tag className="size-4" aria-hidden="true" />
        {untagged ? `${t.tags} · ${t.untagged}` : t.count(value.length)}
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} aria-label={t.filter} className="w-64">
        <p className="m-0 px-2 pt-1 text-xs text-subtle">{t.filterNote}</p>
        <div className="flex max-h-[min(26rem,60svh)] flex-col gap-0.5 overflow-y-auto overscroll-contain">
          <Check2 on={untagged} label={t.untagged} title={t.untaggedTitle} onToggle={() => onChange(untagged ? [] : [UNTAGGED])} />
          <span aria-hidden="true" className="mx-2 my-0.5 h-0.5 flex-none rounded-full bg-cell" />
          {DEFAULT_TAGS.map((id) => (
            <Check2 key={id} on={value.includes(id)} label={tagLabel(id, [])!} onToggle={() => toggle(id)} />
          ))}
          {tags.custom.length > 0 && <span className="px-2 pt-2 font-heading text-base text-muted-foreground">{t.yours}</span>}
          {tags.custom.map((tag) => (
            <Check2 key={tag.id} on={value.includes(tag.id)} label={tag.name} onToggle={() => toggle(tag.id)} />
          ))}
        </div>
        {value.length > 0 && (
          <button type="button" onClick={() => onChange([])} className="min-h-9 cursor-pointer rounded-lg border-none bg-transparent font-heading text-lg text-primary hover:bg-cell">
            {t.clear}
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}

export function MonTagBar({ tagKey, standing, className }: { tagKey: string; standing: Standing; className?: string }) {
  const tags = useTags();
  const stored = tags.stored(tagKey);
  return (
    <div className={cn("flex-none border-b-3 bg-ink px-3 py-1.5", className)}>
      <TagRow ids={withStanding(stored, standing)} stored={stored} standing={standing} onChange={(next) => void tags.put(tagKey, next).catch(() => undefined)} />
      {tags.error && (
        <p role="alert" className="m-0 pt-1 text-xs text-destructive">
          {tags.error}
        </p>
      )}
    </div>
  );
}
