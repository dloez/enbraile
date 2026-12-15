import { Check as CheckIcon, X } from "lucide-react";
import { readPage } from "@/components/page";
import { cn } from "@/lib/utils";
import { locale, messages } from "../../shared/i18n";
import { type GameItem, gameItemLabel } from "../../shared/items";
import {
  type BstWindow,
  followsLeaders,
  type GymReward,
  type HeldSettings,
  LEADER_LEVELS,
  SETTING_GROUPS,
  SETTING_KEYS,
  SETTING_META,
  type SettingKey,
  type SettingMeta,
  type SeriesSettings,
  rewardText,
  settingText,
} from "../../shared/series-settings";

const t = messages({
  en: {
    settings: "Settings",
    note: "Every number and switch the game and the site read for this series. The rules below say what each means.",
    adminNote: "What the game reads and the series page shows. A save that changes something becomes a new version; record why in the series' Competition Format → Decisions.",
    seriesSettings: "Series settings",
    showdown: "Showdown",
    save: "Save settings",
    saveNote: "Saves both groups' settings as one new version, in any state. The league's format saves with the series' Save.",
    saved: "Saved",
    failed: "Something went wrong",
    history: "Changes",
    first: "First version",
    by: (name: string | null) => (name ? `by ${name}` : "by the seed"),
    add: "Add a window",
    remove: "Remove",
    on: "On",
    off: "Off",
    badges: "Badges",
    min: "Lowest",
    max: "Highest",
    capsNote: "Each the gym leader's highest level.",
    trainersNote: "One trainer type of the game's data per line, as CRISANTO2.",
    groupsLabel: "Setting groups",
    changes: (n: number) => (n === 1 ? "1 unsaved change" : `${n} unsaved changes`),
    noChanges: "No unsaved changes",
    discard: "Discard",
    was: (value: string) => `was ${value}`,
    changed: "changed",
    undo: (label: string) => `Undo ${label}`,
  },
  es: {
    settings: "Ajustes",
    note: "Cada número y cada interruptor que el juego y la web leen en esta serie. Las reglas de abajo dicen qué significa cada uno.",
    adminNote: "Lo que lee el juego y muestra la página de la serie. Guardar un cambio crea una versión nueva; anota el porqué en Competition Format → Decisions de la serie.",
    seriesSettings: "Ajustes de la serie",
    showdown: "Showdown",
    save: "Guardar ajustes",
    saveNote: "Guarda los ajustes de los dos grupos como una versión nueva, en cualquier estado. El formato de la liga se guarda con Guardar de la serie.",
    saved: "Guardado",
    failed: "Algo ha fallado",
    history: "Cambios",
    first: "Primera versión",
    by: (name: string | null) => (name ? `por ${name}` : "por la semilla"),
    add: "Añadir una ventana",
    remove: "Quitar",
    on: "Sí",
    off: "No",
    badges: "Medallas",
    min: "Mínimo",
    max: "Máximo",
    capsNote: "Cada uno, el nivel más alto del líder.",
    trainersNote: "Un tipo de entrenador de los datos del juego por línea, como CRISANTO2.",
    groupsLabel: "Grupos de ajustes",
    changes: (n: number) => (n === 1 ? "1 cambio sin guardar" : `${n} cambios sin guardar`),
    noChanges: "Sin cambios sin guardar",
    discard: "Descartar",
    was: (value: string) => `antes ${value}`,
    changed: "cambiado",
    undo: (label: string) => `Deshacer ${label}`,
  },
});

const groupClass = "flex min-w-0 flex-col gap-2 rounded-2xl border-3 bg-card p-3.5 sm:p-4";

function figure(value: number): string {
  return value.toLocaleString(locale);
}

function Check({ on }: { on: boolean }) {
  return (
    <span role="img" aria-label={on ? t.on : t.off} className={cn("grid size-6 flex-none place-items-center rounded-md", on ? "bg-green/20 text-green" : "bg-destructive/20 text-destructive")}>
      {on ? <CheckIcon aria-hidden="true" strokeWidth={3} className="size-4" /> : <X aria-hidden="true" strokeWidth={3} className="size-4" />}
    </span>
  );
}

function AppliesTag({ settingKey }: { settingKey: SettingKey }) {
  const applies = SETTING_META[settingKey].applies;
  if (applies === "live") return null;
  return <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-chart-3">{settingText.applies[applies]}</span>;
}

function windowText(w: BstWindow): string {
  return `${figure(w.min)}–${figure(w.max)}`;
}

function Value({ meta, value, rewardItems }: { meta: SettingMeta; value: SeriesSettings[SettingKey]; rewardItems: Record<string, GameItem> }) {
  switch (meta.kind) {
    case "number": {
      const n = value as number;
      return (
        <span className="flex flex-wrap items-baseline justify-end gap-x-2 text-right">
          <span className="font-heading text-2xl text-white">{meta.of ? `${figure(n)} / ${figure(meta.of)}` : figure(n)}</span>
          {meta.odds && <span className="text-sm text-muted-foreground">{settingText.inScale(n)}</span>}
        </span>
      );
    }
    case "check":
      return <Check on={value as boolean} />;
    case "choices":
      return (
        <ul className={choiceListClass}>
          {meta.options.map((option) => (
            <li key={option} className={choiceRowClass}>
              {settingText.options[option as keyof typeof settingText.options]}
              <Check on={(value as string[]).includes(option)} />
            </li>
          ))}
        </ul>
      );
    case "choice":
      return <span className="font-heading text-2xl text-white">{settingText.options[value as keyof typeof settingText.options] ?? String(value)}</span>;
    case "rewards":
      return (
        <ul className="m-0 flex list-none flex-col gap-1 p-0 pl-2">
          {(value as GymReward[]).map((reward, index) => (
            <li key={index} className="flex min-h-7 items-baseline justify-between gap-3 text-sm font-bold text-white">
              {rewardText(reward, (item) => (rewardItems[item] ? gameItemLabel(rewardItems[item]) : item))}
              <span className="flex-none whitespace-nowrap text-muted-foreground">{settingText.gyms(reward.from, reward.until)}</span>
            </li>
          ))}
        </ul>
      );
    case "trainers":
      return (
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {(value as string[]).map((name) => (
            <li key={name} className="rounded-[5px] bg-cell px-2 py-0.5 text-sm font-bold text-white">
              {name}
            </li>
          ))}
        </ul>
      );
    case "caps":
      return (
        <div className="flex flex-col gap-1">
          <ol className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-0.5 p-0 text-sm sm:grid-cols-3">
            {(value as (number | null)[]).map((cap, index) => (
              <li key={index} className="flex justify-between gap-2">
                <span className="whitespace-nowrap text-muted-foreground">{settingText.gym(index + 1)}</span>
                <span className="font-bold text-white">{figure(cap ?? LEADER_LEVELS[index] ?? 0)}</span>
              </li>
            ))}
          </ol>
          {followsLeaders(value as (number | null)[]) && <span className="text-[0.8125rem] text-muted-foreground">{t.capsNote}</span>}
        </div>
      );
    case "windows":
      return (
        <ol className="m-0 flex list-none flex-col gap-0.5 p-0 text-sm">
          {(value as BstWindow[]).map((w) => (
            <li key={w.badges} className="flex justify-between gap-4">
              <span className="text-muted-foreground">{settingText.fromBadges(w.badges)}</span>
              <span className="font-bold text-white">{windowText(w)}</span>
            </li>
          ))}
        </ol>
      );
  }
}

const wide = (meta: SettingMeta) => meta.kind === "caps" || meta.kind === "windows" || meta.kind === "trainers" || meta.kind === "choices" || meta.kind === "rewards";

const choiceListClass = "m-0 grid list-none grid-cols-1 gap-x-4 gap-y-1.5 p-0 pl-2 @min-[24rem]:grid-cols-2";

const choiceRowClass = "flex min-h-7 items-center justify-between gap-2 text-sm font-bold text-white";

const flowClass = "columns-1 gap-3 [&>*]:mb-3 [&>*]:break-inside-avoid";

export function SettingsView({ held, rewardItems }: { held: HeldSettings | null; rewardItems: Record<string, GameItem> }) {
  if (!held) return null;
  return (
    <section aria-labelledby="settings-title" className={cn(readPage, "flex-none gap-3 pt-2 pb-4 sm:gap-3.5")}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="settings-title" className="m-0 font-heading text-[2.125rem] font-normal sm:text-4xl">
          {t.settings}
        </h2>
        <span className="font-heading text-xl text-muted-foreground">{settingText.version(held.version)}</span>
      </div>
      <p className="m-0 text-sm text-muted-foreground">{t.note}</p>
      <div className={cn(flowClass, "sm:columns-2 lg:columns-3")}>
        {SETTING_GROUPS.map((group) => (
          <section key={group} aria-labelledby={`settings-${group}`} className={cn(groupClass, "@container")}>
            <h3 id={`settings-${group}`} className="m-0 font-heading text-2xl font-normal text-primary">
              {settingText.groups[group]}
            </h3>
            <dl className="m-0 flex flex-col gap-2">
              {SETTING_KEYS.filter((key) => SETTING_META[key].group === group).map((key) => (
                <div key={key} className={cn("flex gap-3", wide(SETTING_META[key]) ? "flex-col" : "items-center justify-between")}>
                  <dt className="flex flex-wrap items-center gap-2 text-[0.9375rem] font-bold text-subtle">
                    {settingText.labels[key]}
                    <AppliesTag settingKey={key} />
                  </dt>
                  <dd className="m-0">
                    <Value meta={SETTING_META[key]} value={held.settings[key]} rewardItems={rewardItems} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </section>
  );
}
