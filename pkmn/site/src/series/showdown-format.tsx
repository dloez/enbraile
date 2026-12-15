import type { ReactNode } from "react";
import { Segmented } from "@/components/controls";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import {
  gimmickApplies,
  leastBrought,
  megaBanned,
  type SeriesShowdown,
  SHOWDOWN_CLAUSES,
  SHOWDOWN_GAME_TYPES,
  SHOWDOWN_GENS,
  SHOWDOWN_GIMMICKS,
  SHOWDOWN_TEAM,
  type ShowdownClause,
  type ShowdownGimmick,
  showdownFormatName,
} from "../../shared/showdown";

const t = messages({
  en: {
    title: "Cup battle settings",
    generation: "Generation",
    battle: "Battle",
    gameTypes: { singles: "Singles", doubles: "Doubles" },
    brought: "Brought",
    broughtNote: "Of the six, picked at team preview",
    all: "All",
    clauses: { species: "Species Clause", sleep: "Sleep Clause", ohko: "OHKO Clause", evasion: "Evasion Moves Clause", endless: "Endless Battle Clause" },
    gimmicks: { mega: "Mega Evolution", zMove: "Z-Moves", dynamax: "Dynamax", tera: "Terastallization" },
    allowed: { mega: "Allow Mega Evolution", zMove: "Allow Z-Moves", dynamax: "Allow Dynamax", tera: "Allow Terastallization" },
    followSeries: "Use the game settings",
    followSeriesNote: "Mega Evolution as the series settings set it",
    followNote: "Follows the series settings' Mega Evolution",
    names: (league: string, open: string, friendly: string) => `${league} · ${open} · ${friendly}`,
    summary: (parts: string[]) => parts.join(" · "),
    level: (level: number) => `level ${level}`,
    bringing: (brought: number | null) => (brought === null ? "all brought" : `${brought} brought`),
    megaOff: "no Mega Evolution",
  },
  es: {
    title: "Ajustes de combate de la copa",
    generation: "Generación",
    battle: "Combate",
    gameTypes: { singles: "Individual", doubles: "Dobles" },
    brought: "Se llevan",
    broughtNote: "De los seis, elegidos en la vista previa",
    all: "Todos",
    clauses: { species: "Cláusula de especie", sleep: "Cláusula de sueño", ohko: "Cláusula de KO en un golpe", evasion: "Cláusula de evasión", endless: "Cláusula de combate infinito" },
    gimmicks: { mega: "Megaevolución", zMove: "Movimientos Z", dynamax: "Dinamax", tera: "Teracristalización" },
    allowed: { mega: "Permitir la Megaevolución", zMove: "Permitir los movimientos Z", dynamax: "Permitir el Dinamax", tera: "Permitir la Teracristalización" },
    followSeries: "Usar los ajustes del juego",
    followSeriesNote: "La Megaevolución como la fijan los ajustes de la serie",
    followNote: "Sigue la Megaevolución de los ajustes de la serie",
    names: (league: string, open: string, friendly: string) => `${league} · ${open} · ${friendly}`,
    summary: (parts: string[]) => parts.join(" · "),
    level: (level: number) => `nivel ${level}`,
    bringing: (brought: number | null) => (brought === null ? "se llevan todos" : `se llevan ${brought}`),
    megaOff: "sin Megaevolución",
  },
});

export const BATTLE_SETTINGS_TITLE = t.title;

const rowClass = "flex items-center justify-between gap-x-4 gap-y-2 border-t-2 border-cell pt-3";
const labelClass = "text-[0.9375rem] font-bold text-white sm:text-base";
const switchClass = "flex-none data-checked:bg-green";

type Brought = "all" | number;

const BROUGHT: readonly Brought[] = ["all", ...Array.from({ length: SHOWDOWN_TEAM }, (_, at) => at + 1)];

export function showdownSummary(showdown: SeriesShowdown, megaEvolution: boolean): string {
  const gimmicks = SHOWDOWN_GIMMICKS.filter((gimmick) => gimmick !== "mega" && gimmickApplies(gimmick, showdown.gen) && !showdown.gimmicks[gimmick]).map((gimmick) => `−${t.gimmicks[gimmick]}`);
  return t.summary([
    `Gen ${showdown.gen}`,
    t.gameTypes[showdown.gameType],
    t.bringing(showdown.brought),
    ...SHOWDOWN_CLAUSES.filter((clause) => showdown.clauses[clause]).map((clause) => t.clauses[clause]),
    ...gimmicks,
    ...(megaBanned(showdown, megaEvolution) ? [t.megaOff] : []),
  ]);
}

function Row({ label, note, children, id, first, wrap }: { label: string; note?: ReactNode; children: ReactNode; id: string; first?: boolean; wrap?: boolean }) {
  return (
    <div className={cn(rowClass, first && "border-t-0 pt-0", wrap && "flex-wrap")}>
      <span id={id} className="flex flex-col gap-0.5">
        <span className={labelClass}>{label}</span>
        {note && <span className="text-[0.8125rem] text-muted-foreground">{note}</span>}
      </span>
      {children}
    </div>
  );
}

export function ShowdownFields({
  seriesNumber,
  value,
  megaEvolution,
  editable,
  level,
  onChange,
}: {
  level: ReactNode;
  seriesNumber: number;
  value: SeriesShowdown;
  megaEvolution: boolean;
  editable: boolean;
  onChange: (next: SeriesShowdown) => void;
}) {
  const set = (part: Partial<SeriesShowdown>) => editable && onChange({ ...value, ...part });
  const setClause = (clause: ShowdownClause, on: boolean) => set({ clauses: { ...value.clauses, [clause]: on } });
  const setGimmick = (gimmick: ShowdownGimmick, on: boolean) => set({ gimmicks: { ...value.gimmicks, [gimmick]: on } });
  const gimmicks = SHOWDOWN_GIMMICKS.filter((gimmick) => gimmickApplies(gimmick, value.gen));
  const choice = <T extends string | number>(options: readonly T[], label: (option: T) => string, current: T) =>
    options.map((option) => ({ value: option, label: label(option), disabled: !editable && option !== current }));
  return (
    <>
      <Row first wrap id="showdown-gen" label={t.generation} note={t.names(showdownFormatName(seriesNumber, value, "closed"), showdownFormatName(seriesNumber, value, "open"), showdownFormatName(seriesNumber, value, "friendly"))}>
        <Segmented labelledBy="showdown-gen" options={choice(SHOWDOWN_GENS, String, value.gen)} value={value.gen} onChange={(gen) => set({ gen })} />
      </Row>
      <Row wrap id="showdown-battle" label={t.battle}>
        <Segmented labelledBy="showdown-battle" options={choice(SHOWDOWN_GAME_TYPES, (type) => t.gameTypes[type], value.gameType)} value={value.gameType} onChange={(gameType) => set({ gameType, brought: value.brought === null ? null : Math.max(value.brought, leastBrought(gameType)) })} />
      </Row>
      <Row wrap id="showdown-brought" label={t.brought} note={t.broughtNote}>
        <Segmented
          labelledBy="showdown-brought"
          options={choice(BROUGHT, (brought) => (brought === "all" ? t.all : String(brought)), value.brought ?? "all").map((option) =>
            option.value !== "all" && option.value < leastBrought(value.gameType) ? { ...option, disabled: true } : option,
          )}
          value={value.brought ?? "all"}
          onChange={(brought) => set({ brought: brought === "all" ? null : brought })}
        />
      </Row>
      {level}
      {SHOWDOWN_CLAUSES.map((clause) => (
        <Row key={clause} id={`showdown-clause-${clause}`} label={t.clauses[clause]}>
          <Switch aria-labelledby={`showdown-clause-${clause}`} disabled={!editable} checked={value.clauses[clause]} onCheckedChange={(on) => setClause(clause, on)} className={switchClass} />
        </Row>
      ))}
      {gimmicks.map((gimmick) => {
        const following = gimmick === "mega" && value.followSeries;
        return (
          <Row key={gimmick} id={`showdown-gimmick-${gimmick}`} label={t.allowed[gimmick]} note={following ? t.followNote : undefined}>
            <Switch
              aria-labelledby={`showdown-gimmick-${gimmick}`}
              disabled={!editable || following}
              checked={following ? megaEvolution : value.gimmicks[gimmick]}
              onCheckedChange={(on) => setGimmick(gimmick, on)}
              className={switchClass}
            />
          </Row>
        );
      })}
      <Row id="showdown-follow" label={t.followSeries} note={t.followSeriesNote}>
        <Switch aria-labelledby="showdown-follow" disabled={!editable} checked={value.followSeries} onCheckedChange={(followSeries) => set({ followSeries })} className={switchClass} />
      </Row>
    </>
  );
}
