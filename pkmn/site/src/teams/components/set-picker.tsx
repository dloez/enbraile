import { useState } from "react";
import { Bookmark } from "lucide-react";
import { ItemIcon } from "@/components/pc/bag";
import { SelectField } from "@/components/select-field";
import { cn } from "@/lib/utils";
import { describeItem } from "../../../shared/describe";
import type { SavedSet } from "../../../shared/set";
import { messages } from "../../../shared/i18n";
import { TagRow } from "@/teams/components/tags";
import type { Standing } from "../../../shared/mon";
import { withStanding } from "../../../shared/tags";

const t = messages({
  en: {
    set: "Saved set",
    none: "As it is",
    noItem: "No item",
    holds: "Holds",
    setTags: "Set tags",
    matched: (name: string) => `Matches the tags through ${name}`,
    follows: "Following the Pokémon's tags; change them to give this set its own",
    follow: "Follow the Pokémon's",
  },
  es: {
    set: "Set guardado",
    none: "Tal como está",
    noItem: "Sin objeto",
    holds: "Lleva",
    setTags: "Etiquetas del set",
    matched: (name: string) => `Cumple las etiquetas con ${name}`,
    follows: "Sigue las etiquetas del Pokémon; cámbialas para darle al set las suyas",
    follow: "Seguir las del Pokémon",
  },
});

export interface SetChoice {
  of: (key: string, species: string, fallback?: SavedSet | null) => SavedSet | null;
  choose: (key: string, id: string) => void;
  sets: readonly SavedSet[];
}

export function useSetChoice(sets: readonly SavedSet[]): SetChoice {
  const [chosen, setChosen] = useState<{ key: string; id: string } | null>(null);
  return {
    sets,
    of: (key, species, fallback = null) => (chosen?.key === key ? (sets.find((set) => set.id === chosen.id && set.species === species) ?? null) : fallback),
    choose: (key, id) => setChosen({ key, id }),
  };
}

export function SetMark({ set }: { set: SavedSet }) {
  return (
    <span title={t.matched(set.name)} className="grid size-5 place-items-center rounded-[5px] bg-ink text-primary">
      <Bookmark className="size-3" aria-hidden="true" />
      <span className="sr-only">{t.matched(set.name)}</span>
    </span>
  );
}

export function SetPicker({ sets, species, value, onChange, pokemonTags = [], standing = null, onTags, className }: {
  sets: readonly SavedSet[];
  species: string;
  value: SavedSet | null;
  onChange: (id: string) => void;
  pokemonTags?: readonly string[];
  standing?: Standing;
  onTags?: (set: SavedSet, tags: string[] | null) => void;
  className?: string;
}) {
  const mine = sets.filter((set) => set.species === species);
  if (mine.length === 0) return null;
  const item = value?.item ? describeItem({ item: value.item, quantity: 1 }) : null;
  return (
    <div className={cn("flex flex-none flex-wrap items-center gap-x-3 gap-y-1.5 border-b-3 bg-ink px-3 py-2", className)}>
      <span className="flex items-center gap-1.5 font-heading text-xl text-muted-foreground">
        <Bookmark className={cn("size-4", value ? "text-primary" : "text-faint")} aria-hidden="true" />
        {t.set}
      </span>
      <SelectField label={t.set} size="sm" value={value?.id ?? ""} all={t.none} options={mine.map((set) => ({ value: set.id, label: set.name }))} onChange={onChange} className="min-w-0 flex-1" />
      {value && (
        <span className="flex w-full min-w-0 items-center gap-1.5 text-sm font-extrabold">
          <span className="font-heading text-base font-normal text-muted-foreground">{t.holds}</span>
          {item && <ItemIcon item={item} />}
          <span className={cn("truncate", !item && "text-muted-foreground")}>{item ? item.name : t.noItem}</span>
          {value.notes && <span className="min-w-0 truncate font-normal text-subtle">· {value.notes}</span>}
        </span>
      )}
      {value && (
        <div className="flex w-full min-w-0 flex-col gap-0.5">
          <TagRow
            label={t.setTags}
            ids={withStanding(value.tags ?? pokemonTags, standing)}
            stored={value.tags ?? [...pokemonTags]}
            standing={standing}
            onChange={onTags ? (next) => onTags(value, next) : undefined}
          />
          {value.tags === null ? (
            <span className="text-xs text-subtle">{t.follows}</span>
          ) : (
            onTags && (
              <button type="button" onClick={() => onTags(value, null)} className="cursor-pointer self-start border-none bg-transparent p-0 font-heading text-base text-primary hover:underline">
                {t.follow}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
