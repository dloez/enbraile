import { useState } from "react";
import { Pencil } from "lucide-react";
import { SelectField } from "@/components/select-field";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { locale, messages } from "../../shared/i18n";

const t = messages({
  en: {
    label: "Date",
    presets: { any: "Any time", today: "Today", yesterday: "Yesterday", week: "Last 7 days", month: "Last 30 days", custom: "Custom range…" },
    range: "Pick the days",
    from: "From",
    to: "To",
    apply: "Apply",
    cancel: "Cancel",
    edit: "Change the days",
  },
  es: {
    label: "Fecha",
    presets: { any: "Cualquier fecha", today: "Hoy", yesterday: "Ayer", week: "Últimos 7 días", month: "Últimos 30 días", custom: "Elegir días…" },
    range: "Elige los días",
    from: "Desde",
    to: "Hasta",
    apply: "Aplicar",
    cancel: "Cancelar",
    edit: "Cambiar los días",
  },
});

type Preset = "any" | "today" | "yesterday" | "week" | "month";

export type DatePick = { preset: Preset } | { preset: "custom"; from: string; to: string };

export const ANY_TIME: DatePick = { preset: "any" };

function dayOf(text: string): Date {
  const [y, m, d] = text.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
}

function textOf(day: Date): string {
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
}

function shifted(day: Date, days: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);
}

export function rangeOf(pick: DatePick, now = new Date()): { from: Date; to: Date } | null {
  const today = shifted(now, 0);
  if (pick.preset === "any") return null;
  if (pick.preset === "today") return { from: today, to: shifted(today, 1) };
  if (pick.preset === "yesterday") return { from: shifted(today, -1), to: today };
  if (pick.preset === "week") return { from: shifted(today, -6), to: shifted(today, 1) };
  if (pick.preset === "custom") return { from: dayOf(pick.from), to: shifted(dayOf(pick.to), 1) };
  return { from: shifted(today, -29), to: shifted(today, 1) };
}

function rangeText(from: string, to: string): string {
  const short = (text: string) => dayOf(text).toLocaleDateString(locale, { day: "numeric", month: "short" });
  return from === to ? short(from) : `${short(from)} – ${short(to)}`;
}

const dateInput =
  "h-10 w-full min-w-0 rounded-[10px] border-3 border-border bg-ink px-2.5 font-sans text-sm font-bold text-foreground [color-scheme:dark] outline-none hover:border-cell-hi focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/50";

export function DateFilter({ value, onChange }: { value: DatePick; onChange: (pick: DatePick) => void }) {
  const [open, setOpen] = useState(false);
  const today = textOf(new Date());
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const custom = value.preset === "custom" ? value : null;
  const valid = from !== "" && to !== "" && from <= to;

  const reopen = () => {
    setFrom(custom?.from ?? today);
    setTo(custom?.to ?? today);
    requestAnimationFrame(() => setOpen(true));
  };

  const pick = (next: string) => {
    if (next === "custom") reopen();
    else onChange({ preset: next as Preset });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <span className="flex items-center gap-1">
          <SelectField
            label={t.label}
            size="sm"
            value={value.preset}
            onChange={pick}
            options={[
              ...(["any", "today", "yesterday", "week", "month"] as const).map((preset) => ({ value: preset, label: t.presets[preset] })),
              { value: "custom", label: custom ? rangeText(custom.from, custom.to) : t.presets.custom },
            ]}
          />
          {custom && (
            <button
              type="button"
              aria-label={t.edit}
              onClick={reopen}
              className="grid size-9 cursor-pointer place-items-center rounded-full text-subtle outline-none hover:bg-cell hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Pencil className="size-4" aria-hidden="true" />
            </button>
          )}
        </span>
      </PopoverAnchor>
      <PopoverContent align="start" sideOffset={8} aria-label={t.range} onFocusOutside={(event) => event.preventDefault()} className="w-72 gap-3 rounded-xl border border-cell-hi bg-ink p-3 shadow-none">
        <span className="font-heading text-xl leading-none text-white">{t.range}</span>
        <span className="grid grid-cols-2 gap-2">
          <label className="flex min-w-0 flex-col gap-1 text-xs font-bold text-muted-foreground">
            {t.from}
            <input type="date" value={from} max={to || today} onChange={(event) => setFrom(event.target.value)} className={dateInput} />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-xs font-bold text-muted-foreground">
            {t.to}
            <input type="date" value={to} min={from} max={today} onChange={(event) => setTo(event.target.value)} className={dateInput} />
          </label>
        </span>
        <span className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-9 cursor-pointer rounded-full px-3.5 pb-0.5 font-heading text-xl text-subtle outline-none hover:bg-cell hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            disabled={!valid}
            onClick={() => {
              setOpen(false);
              onChange({ preset: "custom", from, to });
            }}
            className={cn(
              "h-9 cursor-pointer rounded-full bg-primary px-4 pb-0.5 font-heading text-xl text-ink outline-none hover:brightness-110 focus-visible:ring-3 focus-visible:ring-ring/50",
              !valid && "cursor-default opacity-50 hover:brightness-100",
            )}
          >
            {t.apply}
          </button>
        </span>
      </PopoverContent>
    </Popover>
  );
}
