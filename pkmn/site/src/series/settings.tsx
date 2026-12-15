import { type ReactNode, useState } from "react";
import { formFieldClass } from "@/components/controls";
import { readPage } from "@/components/page";
import { PixelIcon } from "@/components/pixel-icon";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { locale, messages } from "../../shared/i18n";
import {
  type AdminSettings,
  adminSettings,
  type BstWindow,
  GYMS,
  type HeldSettings,
  SETTING_GROUPS,
  SETTING_KEYS,
  SETTING_META,
  type SettingKey,
  type SettingMeta,
  type SeriesSettings,
  seriesSettings,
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
    capsNote: "Empty or —: the leader's highest level, from the game's data.",
    trainersNote: "One trainer type of the game's data per line, as CRISANTO2.",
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
    capsNote: "Vacío o —: el nivel más alto del líder, según los datos del juego.",
    trainersNote: "Un tipo de entrenador de los datos del juego por línea, como CRISANTO2.",
  },
});

const groupClass = "flex min-w-0 flex-col gap-2 rounded-2xl border-3 bg-card p-3.5 sm:p-4";

const chipClass = "inline-flex h-7 items-center rounded-[5px] bg-cell px-2 font-heading text-[1.0625rem] text-white";

function figure(value: number): string {
  return value.toLocaleString(locale);
}

function Check({ on }: { on: boolean }) {
  return (
    <span role="img" aria-label={on ? t.on : t.off} className={cn("grid size-6 flex-none place-items-center rounded-md text-ink", on ? "bg-green" : "bg-destructive")}>
      <PixelIcon name={on ? "check" : "cross"} className={on ? "size-3" : "size-2.5"} />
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

function Value({ meta, value }: { meta: SettingMeta; value: SeriesSettings[SettingKey] }) {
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
    case "gyms":
      return (
        <span className="flex flex-wrap justify-end gap-1.5">
          {(value as number[]).map((gym) => (
            <span key={gym} className={chipClass}>
              {settingText.gym(gym)}
            </span>
          ))}
        </span>
      );
    case "choices":
      return (
        <ul className="m-0 flex list-none flex-col items-end gap-1 p-0">
          {meta.options.map((option) => (
            <li key={option} className="flex items-center gap-2 text-sm font-bold">
              {settingText.options[option as keyof typeof settingText.options]}
              <Check on={(value as string[]).includes(option)} />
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
                <span className="font-bold text-white">{cap === null ? "—" : figure(cap)}</span>
              </li>
            ))}
          </ol>
          {(value as (number | null)[]).includes(null) && <span className="text-[0.8125rem] text-muted-foreground">{t.capsNote}</span>}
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

const wide = (meta: SettingMeta) => meta.kind === "caps" || meta.kind === "windows" || meta.kind === "trainers";

export function SettingsView({ held }: { held: HeldSettings | null }) {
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SETTING_GROUPS.map((group) => (
          <section key={group} aria-labelledby={`settings-${group}`} className={groupClass}>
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
                    <Value meta={SETTING_META[key]} value={held.settings[key]} />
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

function NumberInput({
  label,
  value,
  min,
  max,
  step,
  onChange,
  small,
  placeholder,
}: {
  label: string;
  value: number | null;
  min: number;
  max: number;
  step: number;
  onChange: (value: number | null) => void;
  small?: boolean;
  placeholder?: string;
}) {
  const [text, setText] = useState(value === null ? "" : String(value));
  const parsed = text.trim() === "" ? null : Number(text);
  const invalid = parsed !== null && (!Number.isFinite(parsed) || parsed < min || parsed > max);
  return (
    <input
      aria-label={label}
      inputMode="decimal"
      value={text}
      aria-invalid={invalid}
      placeholder={placeholder}
      step={step}
      onChange={(event) => {
        setText(event.target.value);
        const next = event.target.value.trim() === "" ? null : Number(event.target.value);
        onChange(next !== null && Number.isFinite(next) ? next : null);
      }}
      className={cn(formFieldClass, small ? "h-10 w-20 px-2 text-right" : "w-28 text-right")}
    />
  );
}

function TrainersInput({ label, value, onChange }: { label: string; value: string[]; onChange: (value: string[]) => void }) {
  const [text, setText] = useState(value.join("\n"));
  return (
    <div className="flex flex-col gap-1">
      <textarea
        aria-label={label}
        value={text}
        rows={8}
        onChange={(event) => {
          setText(event.target.value);
          onChange(
            event.target.value
              .split("\n")
              .map((line) => line.trim().toUpperCase())
              .filter((line) => line !== ""),
          );
        }}
        className="min-h-40 resize-y rounded-xl border-3 bg-ink px-3 py-2.5 text-sm leading-relaxed text-foreground outline-none focus:border-primary focus:ring-3 focus:ring-ring/30"
      />
      <span className="text-[0.8125rem] text-muted-foreground">{t.trainersNote}</span>
    </div>
  );
}

function Editor({ settingKey, value, onChange }: { settingKey: SettingKey; value: SeriesSettings[SettingKey]; onChange: (value: SeriesSettings[SettingKey]) => void }) {
  const meta: SettingMeta = SETTING_META[settingKey];
  const label = settingText.labels[settingKey];
  switch (meta.kind) {
    case "number":
      return <NumberInput label={label} value={value as number} min={meta.min} max={meta.max} step={meta.step} onChange={(next) => onChange((next ?? Number.NaN) as never)} />;
    case "check":
      return (
        <button type="button" role="switch" aria-checked={value as boolean} aria-label={label} onClick={() => onChange(!(value as boolean) as never)} className="cursor-pointer rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Check on={value as boolean} />
        </button>
      );
    case "gyms": {
      const gyms = value as number[];
      return (
        <span role="group" aria-label={label} className="flex flex-wrap justify-end gap-1.5">
          {Array.from({ length: GYMS }, (_, index) => index + 1).map((gym) => {
            const on = gyms.includes(gym);
            return (
              <button
                key={gym}
                type="button"
                aria-pressed={on}
                onClick={() => onChange((on ? gyms.filter((g) => g !== gym) : [...gyms, gym].sort((a, b) => a - b)) as never)}
                className={cn("min-h-9 min-w-9 cursor-pointer rounded-md font-heading text-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50", on ? "bg-primary text-primary-foreground" : "bg-cell text-subtle hover:text-white")}
              >
                {gym}
              </button>
            );
          })}
        </span>
      );
    }
    case "choices": {
      const picked = value as string[];
      return (
        <ul aria-label={label} className="m-0 flex list-none flex-col items-end gap-1 p-0">
          {meta.options.map((option) => {
            const on = picked.includes(option);
            const name = settingText.options[option as keyof typeof settingText.options];
            return (
              <li key={option} className="flex items-center gap-2 text-sm font-bold">
                {name}
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={name}
                  onClick={() => onChange((on ? picked.filter((p) => p !== option) : meta.options.filter((o) => o === option || picked.includes(o))) as never)}
                  className="cursor-pointer rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <Check on={on} />
                </button>
              </li>
            );
          })}
        </ul>
      );
    }
    case "trainers":
      return <TrainersInput label={label} value={value as string[]} onChange={(next) => onChange(next as never)} />;
    case "caps": {
      const caps = value as (number | null)[];
      return (
        <div className="flex flex-col gap-1.5">
          <span className="text-[0.8125rem] text-muted-foreground">{t.capsNote}</span>
          <ol className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-1.5 p-0 text-sm sm:grid-cols-3 xl:grid-cols-2">
            {caps.map((cap, index) => (
              <li key={index} className="flex items-center justify-between gap-2">
                <span className="whitespace-nowrap text-muted-foreground">{settingText.gym(index + 1)}</span>
                <NumberInput small placeholder="—" label={`${label}: ${settingText.gym(index + 1)}`} value={cap} min={1} max={meta.max} step={1} onChange={(next) => onChange(caps.map((c, i) => (i === index ? next : c)) as never)} />
              </li>
            ))}
          </ol>
        </div>
      );
    }
    case "windows": {
      const windows = value as BstWindow[];
      const set = (index: number, patch: Partial<BstWindow>) => onChange(windows.map((w, i) => (i === index ? { ...w, ...patch } : w)) as never);
      return (
        <div className="flex flex-col gap-1.5">
          <div aria-hidden="true" className="flex gap-2 text-[0.8125rem] text-muted-foreground">
            <span className="w-20 text-right">{t.badges}</span>
            <span className="w-20 text-right">{t.min}</span>
            <span className="w-20 text-right">{t.max}</span>
          </div>
          {windows.map((w, index) => (
            <div key={index} className="flex flex-wrap items-center gap-2 text-sm">
              <NumberInput small label={`${t.badges} ${index + 1}`} value={w.badges} min={0} max={GYMS} step={1} onChange={(next) => set(index, { badges: next ?? Number.NaN })} />
              <NumberInput small label={`${t.min} ${index + 1}`} value={w.min} min={0} max={meta.max} step={1} onChange={(next) => set(index, { min: next ?? Number.NaN })} />
              <NumberInput small label={`${t.max} ${index + 1}`} value={w.max} min={0} max={meta.max} step={1} onChange={(next) => set(index, { max: next ?? Number.NaN })} />
              {windows.length > 1 && (
                <button type="button" onClick={() => onChange(windows.filter((_, i) => i !== index) as never)} className={buttonVariants({ variant: "ghost", size: "icon-sm", className: "text-destructive" })} aria-label={t.remove} title={t.remove}>
                  <PixelIcon name="cross" className="size-2.5" />
                </button>
              )}
            </div>
          ))}
          {windows.length <= GYMS && (
            <button
              type="button"
              onClick={() => {
                const last = windows.at(-1)!;
                onChange([...windows, { badges: Math.min(last.badges + 1, GYMS), min: last.min, max: last.max }] as never);
              }}
              className={buttonVariants({ className: "self-start text-xl" })}
            >
              {t.add}
            </button>
          )}
        </div>
      );
    }
  }
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

const SHOWDOWN_SETTINGS: readonly SettingKey[] = ["battleLevel", "strongPerTeam"];

function SettingRow({ settingKey, value, onChange }: { settingKey: SettingKey; value: SeriesSettings[SettingKey]; onChange: (value: SeriesSettings[SettingKey]) => void }) {
  return (
    <div className={cn("flex gap-3", wide(SETTING_META[settingKey]) ? "flex-col" : "items-center justify-between")}>
      <span className="flex flex-wrap items-center gap-2 text-[0.9375rem] font-bold text-subtle">
        {settingText.labels[settingKey]}
        <AppliesTag settingKey={settingKey} />
      </span>
      <Editor settingKey={settingKey} value={value} onChange={onChange} />
    </div>
  );
}

const subheadingClass = "m-0 font-heading text-[1.625rem] leading-none font-normal text-white sm:text-[1.75rem]";

const boxClass = "m-0 flex min-w-0 flex-col gap-2 rounded-xl border-3 bg-box p-3";

export function SettingsEditor({
  seriesId,
  first,
  sectionClass,
  headingClass,
  absentNote,
  notice,
  showdown,
  pool,
  onHeld,
}: {
  seriesId: string;
  first: AdminSettings;
  sectionClass: string;
  headingClass: string;
  absentNote: string;
  notice: string | null;
  showdown: ReactNode;
  pool: ReactNode;
  onHeld: (held: AdminSettings) => void;
}) {
  const [held, setHeld] = useState(first);
  const [draft, setDraft] = useState<SeriesSettings | null>(first.held?.settings ?? null);
  const [generation, setGeneration] = useState(0);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = draft !== null && seriesSettings.safeParse(draft).success;

  async function save(settings: SeriesSettings) {
    setBusy(true);
    setError(null);
    try {
      const next = await api(`/admin/series/${seriesId}/settings`, adminSettings, { method: "PUT", body: { settings } });
      setHeld(next);
      onHeld(next);
      setDraft(next.held?.settings ?? null);
      setGeneration((g) => g + 1);
      setSaved(true);
    } catch (caught) {
      setError(message(caught));
    }
    setBusy(false);
  }

  const row = (key: SettingKey) =>
    draft && (
      <SettingRow
        key={key}
        settingKey={key}
        value={draft[key]}
        onChange={(value) => {
          setSaved(false);
          setDraft({ ...draft, [key]: value });
        }}
      />
    );

  return (
    <section aria-labelledby="series-settings" className={sectionClass}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="series-settings" className={headingClass}>
          {t.settings}
        </h2>
        {held.held && <span className="font-heading text-xl text-muted-foreground sm:text-[1.375rem]">{settingText.version(held.held.version)}</span>}
      </div>
      <span className="text-[0.8125rem] text-muted-foreground">{draft ? t.adminNote : absentNote}</span>
      {notice && <span className="text-[0.8125rem] font-bold text-warning">{notice}</span>}
      <div key={generation} className="flex flex-col gap-5">
        {draft && (
          <section aria-labelledby="series-settings-rules" className="flex flex-col gap-3">
            <h3 id="series-settings-rules" className={subheadingClass}>
              {t.seriesSettings}
            </h3>
            <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-2">
              {SETTING_GROUPS.map((group) => {
                const keys = SETTING_KEYS.filter((key) => SETTING_META[key].group === group && !SHOWDOWN_SETTINGS.includes(key));
                return (
                  keys.length > 0 && (
                    <fieldset key={group} className={boxClass}>
                      <legend className="px-1 font-heading text-xl text-primary">{settingText.groups[group]}</legend>
                      {keys.map(row)}
                    </fieldset>
                  )
                );
              })}
            </div>
          </section>
        )}
        <section aria-labelledby="series-settings-showdown" className="flex flex-col gap-3">
          <h3 id="series-settings-showdown" className={subheadingClass}>
            {t.showdown}
          </h3>
          <div className={cn(boxClass, "gap-3")}>
            {showdown}
            {draft && SHOWDOWN_SETTINGS.map(row)}
            {pool}
          </div>
        </section>
      </div>
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
      {draft && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" disabled={busy || !valid} onClick={() => void save(draft)} className={buttonVariants({ className: "min-h-12 text-[1.5rem]" })}>
            {saved && !busy ? (
              <span role="status" className="flex items-center gap-2 text-green">
                <PixelIcon name="check" className="size-3.5" />
                {t.saved}
              </span>
            ) : (
              t.save
            )}
          </button>
          <span className="min-w-0 flex-1 text-[0.8125rem] text-muted-foreground">{t.saveNote}</span>
        </div>
      )}
      {held.history.length > 0 && (
        <details className="rounded-xl border-3 bg-box">
          <summary className="min-h-11 cursor-pointer list-inside px-3.5 py-2 font-heading text-xl text-subtle">{t.history}</summary>
          <ol className="m-0 flex list-none flex-col gap-1.5 px-3.5 pb-3 text-sm">
            {held.history.map((change) => (
              <li key={change.version}>
                <span className="font-bold text-white">{settingText.version(change.version)}</span>{" "}
                <span className="text-muted-foreground">
                  {new Date(change.changedAt).toLocaleString(locale)} {t.by(change.changedBy)}
                </span>
                {" · "}
                {change.version === 1 ? t.first : change.keys.map((key) => settingText.labels[key as SettingKey] ?? key).join(", ")}
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
