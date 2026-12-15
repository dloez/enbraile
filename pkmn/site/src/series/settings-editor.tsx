import { Check as CheckIcon, ChevronDown, Undo2, X } from "lucide-react";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { locale, messages } from "../../shared/i18n";
import {
  type AdminSettings,
  adminSettings,
  type BstWindow,
  followsLeaders,
  GYMS,
  LEADER_LEVELS,
  SETTING_KEYS,
  SETTING_META,
  type SettingKey,
  type SettingMeta,
  type SeriesSettings,
  seriesSettings,
  settingText,
  windowsUnderCap,
} from "../../shared/series-settings";

const t = messages({
  en: {
    settings: "Settings",
    save: "Save",
    discard: "Discard",
    saved: "Saved",
    noChanges: "No changes",
    changes: (n: number) => (n === 1 ? "1 change not saved" : `${n} changes not saved`),
    failed: "Something went wrong",
    was: (value: string) => `was ${value}`,
    undo: "Undo",
    changed: "changed",
    on: "on",
    off: "off",
    history: "Changes",
    first: "First version",
    by: (name: string | null) => (name ? `by ${name}` : "by the seed"),
    tabs: { pokemon: "Pokémon", levels: "Levels", shinies: "Shinies", items: "Items", points: "Points" },
    sections: {
      windows: "Random Pokémon",
      strong: "Strong Pokémon",
      caps: "Level caps",
      grass: "In the grass",
      eggs: "From eggs",
      perPlayer: "Per player",
      mega: "Mega Evolution",
      rewards: "Gym rewards",
      shops: "Marts and crafting",
      earned: "Earned",
      lost: "Lost",
    },
    w: {
      byBadges: "Base stat total a random Pokémon may have, by badges",
      neverAbove: "No Pokémon above this base stat total",
      strongFrom: "A Pokémon is strong from this base stat total",
      strongPerTeam: "Strong Pokémon per team, at most",
      follow: "Each cap is the gym leader's highest level",
      capsByGym: "Highest level before each gym",
      badges: "Badges",
      lowest: "Lowest",
      highest: "Highest",
      addWindow: "Add a window",
      removeWindow: "Remove window",
      startsAt: "Odds start at",
      risesEachGym: "Odds get better by this much each gym",
      risesEachEgg: "Odds get better by this much each egg",
      neverBetter: "Odds never better than",
      shinyCap: "Shinies a player may have, at most",
      chain: "A shiny hatch gives another egg",
      megaAllowed: "Mega Evolution is allowed",
      perBattle: "Mega Evolutions per battle, at most",
      leagueStone: "One Mega Stone is sold at the League",
      rollStones: "Mega Stones on the map are random",
      pickOne: "After each gym the player picks one of",
      megaFrom: "Mega Stones are a reward from gym",
      martBans: "Marts don't sell",
      oneCompetitive: "Each competitive item sells only once",
      craftingBans: "Crafting doesn't give",
      stretch: "Stretch cleared",
      story: "Story trainer beaten",
      miniBoss: "Mini-boss beaten",
      bestTry: "Best League try",
      match: "League match won",
      game: "League game won",
      cup: "Cup champion",
      final: "Cup finalist",
      semi: "Cup semifinalist",
      death: "Each death in a stretch",
      upTo: "up to",
      aStretch: "per stretch,",
      leagueDeath: "Each death in the League",
      wipe: "Total wipe",
      after: "On reaching a number of deaths",
      deaths: "deaths:",
      eachAfter: "Each death after that",
      trainer: "Trainer type, as CRISANTO2",
      add: "Add",
      removeTrainer: (name: string) => `Remove ${name}`,
      cap: (n: number) => `Gym ${n}`,
      trainers: (n: number) => (n === 1 ? "1 trainer" : `${n} trainers`),
      overCap: (cap: number) => `A window starts above ${cap}, the highest total a Pokémon may have: no wild Pokémon would fit it.`,
    },
  },
  es: {
    settings: "Ajustes",
    save: "Guardar",
    discard: "Descartar",
    saved: "Guardado",
    noChanges: "Sin cambios",
    changes: (n: number) => (n === 1 ? "1 cambio sin guardar" : `${n} cambios sin guardar`),
    failed: "Algo ha fallado",
    was: (value: string) => `antes ${value}`,
    undo: "Deshacer",
    changed: "cambiado",
    on: "sí",
    off: "no",
    history: "Cambios",
    first: "Primera versión",
    by: (name: string | null) => (name ? `por ${name}` : "por la semilla"),
    tabs: { pokemon: "Pokémon", levels: "Niveles", shinies: "Shinies", items: "Objetos", points: "Puntos" },
    sections: {
      windows: "Pokémon aleatorios",
      strong: "Pokémon fuertes",
      caps: "Niveles máximos",
      grass: "En la hierba",
      eggs: "De huevos",
      perPlayer: "Por jugador",
      mega: "Megaevolución",
      rewards: "Premios de gimnasio",
      shops: "Tiendas y crafteo",
      earned: "Se gana",
      lost: "Se pierde",
    },
    w: {
      byBadges: "Total de estadísticas base que puede tener un Pokémon aleatorio, según medallas",
      neverAbove: "Ningún Pokémon por encima de este total de estadísticas base",
      strongFrom: "Un Pokémon es fuerte desde este total de estadísticas base",
      strongPerTeam: "Pokémon fuertes por equipo, como mucho",
      follow: "Cada límite es el nivel más alto del líder",
      capsByGym: "Nivel máximo antes de cada gimnasio",
      badges: "Medallas",
      lowest: "Mínimo",
      highest: "Máximo",
      addWindow: "Añadir una ventana",
      removeWindow: "Quitar la ventana",
      startsAt: "La probabilidad empieza en",
      risesEachGym: "La probabilidad mejora esto en cada gimnasio",
      risesEachEgg: "La probabilidad mejora esto en cada huevo",
      neverBetter: "La probabilidad nunca mejor que",
      shinyCap: "Shinies que puede tener un jugador, como mucho",
      chain: "Un shiny de huevo da otro huevo",
      megaAllowed: "La megaevolución está permitida",
      perBattle: "Megaevoluciones por combate, como mucho",
      leagueStone: "Se vende una megapiedra en la Liga",
      rollStones: "Las megapiedras del mapa son aleatorias",
      pickOne: "Tras cada gimnasio el jugador elige uno de",
      megaFrom: "Las megapiedras son premio desde el gimnasio",
      martBans: "Las tiendas no venden",
      oneCompetitive: "Cada objeto competitivo se vende una sola vez",
      craftingBans: "El crafteo no da",
      stretch: "Tramo superado",
      story: "Entrenador de la historia vencido",
      miniBoss: "Minijefe vencido",
      bestTry: "Mejor intento de la Liga",
      match: "Enfrentamiento ganado",
      game: "Partida ganada",
      cup: "Campeón de la copa",
      final: "Finalista de la copa",
      semi: "Semifinalista de la copa",
      death: "Cada muerte en un tramo",
      upTo: "hasta",
      aStretch: "por tramo,",
      leagueDeath: "Cada muerte en la Liga",
      wipe: "Derrota total",
      after: "Al llegar a un número de muertes",
      deaths: "muertes:",
      eachAfter: "Cada muerte después",
      trainer: "Tipo de entrenador, como CRISANTO2",
      add: "Añadir",
      removeTrainer: (name: string) => `Quitar ${name}`,
      cap: (n: number) => `Gimnasio ${n}`,
      trainers: (n: number) => (n === 1 ? "1 entrenador" : `${n} entrenadores`),
      overCap: (cap: number) => `Una ventana empieza por encima de ${cap}, el total máximo que puede tener un Pokémon: ningún Pokémon salvaje cabría en ella.`,
    },
  },
});

const w = t.w;

type Sign = "+" | "−";

type Part =
  | { quiet: string }
  | { num: SettingKey; sign?: Sign }
  | { odds: SettingKey }
  | { toggle: SettingKey }
  | { chips: SettingKey; mark: "on" | "off" }
  | { gyms: SettingKey }
  | { caps: SettingKey }
  | { follow: SettingKey }
  | { windows: SettingKey }
  | { trainers: SettingKey };

type Row = { label: string; parts: Part[]; block?: boolean; dep?: SettingKey; applies?: SettingKey };

type Section = { title: string; rows: Row[] };

type GroupId = keyof typeof t.tabs;

const GROUPS: { id: GroupId; sections: Section[] }[] = [
  {
    id: "pokemon",
    sections: [
      { title: t.sections.windows, rows: [{ label: w.byBadges, block: true, parts: [{ windows: "windows" }] }] },
      {
        title: t.sections.strong,
        rows: [
          { label: w.neverAbove, parts: [{ num: "catchMax" }] },
          { label: w.strongFrom, parts: [{ num: "strongFrom" }] },
          { label: w.strongPerTeam, parts: [{ num: "strongPerTeam" }] },
        ],
      },
    ],
  },
  {
    id: "levels",
    sections: [
      {
        title: t.sections.caps,
        rows: [
          { label: w.follow, parts: [{ follow: "levelCaps" }] },
          { label: w.capsByGym, block: true, parts: [{ caps: "levelCaps" }] },
        ],
      },
    ],
  },
  {
    id: "shinies",
    sections: [
      {
        title: t.sections.grass,
        rows: [
          { label: w.startsAt, parts: [{ odds: "wildShinyBase" }] },
          { label: w.risesEachGym, dep: "wildShinyRiseOn", parts: [{ toggle: "wildShinyRiseOn" }, { num: "wildShinyRise" }] },
          { label: w.neverBetter, parts: [{ odds: "wildShinyMax" }] },
        ],
      },
      {
        title: t.sections.eggs,
        rows: [
          { label: w.startsAt, parts: [{ odds: "eggShinyBase" }] },
          { label: w.risesEachEgg, dep: "eggShinyRiseOn", parts: [{ toggle: "eggShinyRiseOn" }, { num: "eggShinyRise" }] },
          { label: w.neverBetter, parts: [{ odds: "eggShinyMax" }] },
        ],
      },
      {
        title: t.sections.perPlayer,
        rows: [
          { label: w.shinyCap, parts: [{ num: "shinyCap" }] },
          { label: w.chain, parts: [{ toggle: "shinyEggChain" }] },
        ],
      },
    ],
  },
  {
    id: "items",
    sections: [
      {
        title: t.sections.mega,
        rows: [
          { label: w.megaAllowed, parts: [{ toggle: "megaEvolution" }] },
          { label: w.perBattle, dep: "megaEvolution", parts: [{ num: "megasPerBattle" }] },
          { label: w.leagueStone, parts: [{ toggle: "leagueStone" }] },
          { label: w.rollStones, applies: "rollPlacedStones", parts: [{ toggle: "rollPlacedStones" }] },
        ],
      },
      {
        title: t.sections.rewards,
        rows: [
          { label: w.pickOne, block: true, parts: [{ chips: "gymRewards", mark: "on" }] },
          { label: w.megaFrom, parts: [{ num: "megaRewardFrom" }] },
        ],
      },
      {
        title: t.sections.shops,
        rows: [
          { label: w.martBans, block: true, parts: [{ chips: "martBans", mark: "off" }] },
          { label: w.oneCompetitive, parts: [{ toggle: "oneCompetitiveEach" }] },
          { label: w.craftingBans, block: true, parts: [{ chips: "craftingBans", mark: "off" }] },
        ],
      },
    ],
  },
  {
    id: "points",
    sections: [
      {
        title: t.sections.earned,
        rows: [
          { label: w.stretch, parts: [{ num: "stretchPoints", sign: "+" }] },
          { label: w.story, parts: [{ num: "storyTrainer", sign: "+" }] },
          { label: w.miniBoss, parts: [{ trainers: "miniBosses" }, { num: "miniBoss", sign: "+" }] },
          { label: w.bestTry, parts: [{ num: "leagueBestTry", sign: "+" }] },
          { label: w.match, parts: [{ num: "matchWin", sign: "+" }] },
          { label: w.game, parts: [{ num: "gameWin", sign: "+" }] },
          { label: w.cup, parts: [{ num: "cupChampion", sign: "+" }] },
          { label: w.final, parts: [{ num: "cupFinalist", sign: "+" }] },
          { label: w.semi, parts: [{ num: "cupSemifinal", sign: "+" }] },
        ],
      },
      {
        title: t.sections.lost,
        rows: [
          { label: w.death, parts: [{ quiet: w.upTo }, { num: "stretchDeathsMax" }, { quiet: w.aStretch }, { num: "stretchDeath", sign: "−" }] },
          { label: w.leagueDeath, parts: [{ quiet: w.upTo }, { num: "leagueDeathsMax" }, { num: "leagueDeath", sign: "−" }] },
          { label: w.wipe, parts: [{ num: "blackout", sign: "−" }] },
          { label: w.after, parts: [{ num: "deathThreshold" }, { quiet: w.deaths }, { num: "deathThresholdPenalty", sign: "−" }] },
          { label: w.eachAfter, parts: [{ num: "deathAfterThreshold", sign: "−" }] },
        ],
      },
    ],
  },
];

function keysOf(row: Part[]): SettingKey[] {
  return row.flatMap((part) => {
    const key = "num" in part ? part.num : "odds" in part ? part.odds : "toggle" in part ? part.toggle : "chips" in part ? part.chips : "gyms" in part ? part.gyms : "caps" in part ? part.caps : "windows" in part ? part.windows : "trainers" in part ? part.trainers : null;
    return key ? [key] : [];
  });
}


const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function figure(value: number): string {
  return value.toLocaleString(locale);
}

function brief(key: SettingKey, value: SeriesSettings[SettingKey]): string {
  const meta: SettingMeta = SETTING_META[key];
  if (meta.kind === "number") return "odds" in meta && meta.odds ? settingText.inScale(value as number) : figure(value as number);
  if (meta.kind === "check") return value ? t.on : t.off;
  return t.changed;
}

const fieldClass =
  "h-10 rounded-[9px] border-2 border-cell-hi bg-ink px-2 text-right font-sans text-[1.0625rem] font-bold leading-none text-white tabular-nums outline-none focus:border-primary focus:ring-3 focus:ring-ring/30 aria-invalid:border-destructive disabled:border-cell disabled:text-muted-foreground";

function NumberField({
  label,
  value,
  min,
  max,
  sign,
  width = "w-16",
  placeholder,
  disabled,
  onChange,
}: {
  label: string;
  disabled?: boolean;
  value: number | null;
  min: number;
  max: number;
  sign?: Sign;
  width?: string;
  placeholder?: string;
  onChange: (value: number | null) => void;
}) {
  const [text, setText] = useState(value === null || Number.isNaN(value) ? "" : String(value));
  const parsed = text.trim() === "" ? null : Number(text);
  const invalid = (parsed === null && placeholder === undefined) || (parsed !== null && (!Number.isFinite(parsed) || parsed < min || parsed > max));
  return (
    <span className="inline-flex items-center gap-0.5">
      {sign && <span className={cn("text-[1.0625rem] font-extrabold leading-none", sign === "+" ? "text-green" : "text-destructive")}>{sign}</span>}
      <input
        aria-label={label}
        disabled={disabled}
        inputMode="decimal"
        value={text}
        placeholder={placeholder}
        aria-invalid={invalid}
        onChange={(event) => {
          setText(event.target.value);
          const next = event.target.value.trim() === "" ? null : Number(event.target.value);
          onChange(next !== null && Number.isFinite(next) ? next : placeholder === undefined ? Number.NaN : null);
        }}
        className={cn(fieldClass, width)}
      />
    </span>
  );
}

function Chips({ settingKey, mark, value, onChange }: { settingKey: SettingKey; mark: "on" | "off"; value: string[]; onChange: (value: string[]) => void }) {
  const meta = SETTING_META[settingKey] as SettingMeta;
  if (meta.kind !== "choices") return null;
  return (
    <span role="group" aria-label={settingText.labels[settingKey]} className="flex flex-wrap gap-1.5">
      {meta.options.map((option) => {
        const on = value.includes(option);
        const name = settingText.options[option as keyof typeof settingText.options];
        return (
          <button
            key={option}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== option) : meta.options.filter((o) => o === option || value.includes(o)))}
            className={cn(
              "flex min-h-9.5 cursor-pointer items-center gap-1.5 rounded-full border-2 px-3.5 text-[0.9375rem] font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              on ? (mark === "on" ? "border-green bg-green/15 text-white" : "border-destructive bg-destructive/15 text-white") : "border-cell-hi text-muted-foreground hover:border-primary",
            )}
          >
            {on ? mark === "on" ? <CheckIcon aria-hidden="true" strokeWidth={3} className="size-4 text-green" /> : <X aria-hidden="true" strokeWidth={3} className="size-4 text-destructive" /> : <span aria-hidden="true">+</span>}
            {name}
          </button>
        );
      })}
    </span>
  );
}

function Windows({ value, onChange }: { value: BstWindow[]; onChange: (value: BstWindow[]) => void }) {
  const max = 800;
  const set = (index: number, patch: Partial<BstWindow>) => onChange(value.map((win, i) => (i === index ? { ...win, ...patch } : win)));
  return (
    <span className="flex w-full flex-col gap-1.5">
      <span aria-hidden="true" className="grid grid-cols-[3rem_4rem_4rem_minmax(0,1fr)_2rem] gap-2 text-[0.8125rem] font-bold text-muted-foreground">
        <span className="text-right">{w.badges}</span>
        <span className="text-right">{w.lowest}</span>
        <span className="text-right">{w.highest}</span>
      </span>
      {value.map((win, index) => (
        <span key={index} className="grid grid-cols-[3rem_4rem_4rem_minmax(0,1fr)_2rem] items-center gap-2">
          {index === 0 ? (
            <span className="pr-2.5 text-right text-[1.0625rem] font-bold text-muted-foreground">0</span>
          ) : (
            <NumberField label={`${w.badges} ${index + 1}`} value={win.badges} min={1} max={GYMS} width="w-12" onChange={(badges) => set(index, { badges: badges ?? Number.NaN })} />
          )}
          <NumberField label={`${w.lowest} ${index + 1}`} value={win.min} min={0} max={max} onChange={(min) => set(index, { min: min ?? Number.NaN })} />
          <NumberField label={`${w.highest} ${index + 1}`} value={win.max} min={0} max={max} onChange={(next) => set(index, { max: next ?? Number.NaN })} />
          <span aria-hidden="true" className="relative h-2.5 rounded-full bg-ink">
            <span className="absolute inset-y-0 rounded-full bg-primary" style={{ left: `${(win.min / max) * 100}%`, width: `${(Math.max(0, win.max - win.min) / max) * 100}%` }} />
          </span>
          {index > 0 ? (
            <button type="button" onClick={() => onChange(value.filter((_, i) => i !== index))} aria-label={w.removeWindow} title={w.removeWindow} className={buttonVariants({ variant: "ghost", size: "icon-sm", className: "text-destructive" })}>
              <X aria-hidden="true" strokeWidth={3} className="size-4" />
            </button>
          ) : (
            <span />
          )}
        </span>
      ))}
      {value.length <= GYMS && (
        <button
          type="button"
          onClick={() => {
            const last = value.at(-1)!;
            onChange([...value, { badges: Math.min(last.badges + 1, GYMS), min: last.min, max: last.max }]);
          }}
          className={buttonVariants({ className: "min-h-10 self-start text-xl" })}
        >
          {w.addWindow}
        </button>
      )}
    </span>
  );
}

function Trainers({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const add = () => {
    const name = draft.trim().toUpperCase();
    if (name && !value.includes(name)) onChange([...value, name]);
    setDraft("");
  };
  const toggle = (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => setOpen(!open)}
      className="flex min-h-9 cursor-pointer items-center gap-1 rounded-full border-2 border-cell-hi px-3 text-[0.9375rem] font-bold text-subtle outline-none hover:border-primary hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {w.trainers(value.length)}
      <ChevronDown aria-hidden="true" strokeWidth={3} className={cn("size-4 transition-transform", open && "rotate-180")} />
    </button>
  );
  if (!open) return toggle;
  return (
    <>
    {toggle}
    <span className="flex w-full flex-wrap items-center gap-1.5 pl-1">
      {value.map((name) => (
        <span key={name} className="flex items-center gap-1 rounded-md bg-cell py-0.5 pr-1 pl-2 text-sm font-bold text-white">
          {name}
          <button type="button" onClick={() => onChange(value.filter((v) => v !== name))} aria-label={w.removeTrainer(name)} className="grid size-5 cursor-pointer place-items-center rounded text-muted-foreground hover:text-destructive">
            <X aria-hidden="true" strokeWidth={3} className="size-3.5" />
          </button>
        </span>
      ))}
      <input
        aria-label={w.trainer}
        placeholder={w.trainer}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            add();
          }
        }}
        className="h-8 w-56 rounded-md border-2 border-cell-hi bg-ink px-2 text-sm font-bold text-white uppercase outline-none placeholder:normal-case focus:border-primary"
      />
    </span>
    </>
  );
}

function PartView({ part, draft, set }: { part: Part; draft: SeriesSettings; set: (key: SettingKey, value: SeriesSettings[SettingKey]) => void }) {
  if ("quiet" in part) return <span className="text-muted-foreground">{part.quiet}</span>;
  if ("num" in part || "odds" in part) {
    const key = "num" in part ? part.num : part.odds;
    const meta = SETTING_META[key] as SettingMeta;
    if (meta.kind !== "number") return null;
    const value = draft[key] as number;
    return (
      <>
        <NumberField label={settingText.labels[key]} value={value} min={meta.min} max={meta.max} sign={"num" in part ? part.sign : undefined} width={"odds" in part ? "w-20" : "w-16"} onChange={(next) => set(key, (next ?? Number.NaN) as never)} />
      </>
    );
  }
  if ("toggle" in part)
    return <Switch aria-label={settingText.labels[part.toggle]} checked={draft[part.toggle] as boolean} onCheckedChange={(on) => set(part.toggle, on as never)} className="flex-none data-checked:bg-green" />;
  if ("chips" in part) return <Chips settingKey={part.chips} mark={part.mark} value={draft[part.chips] as string[]} onChange={(next) => set(part.chips, next as never)} />;
  if ("gyms" in part) {
    const gyms = draft[part.gyms] as number[];
    return (
      <span role="group" aria-label={settingText.labels[part.gyms]} className="grid grid-cols-6 gap-1.5 @min-[36rem]:grid-cols-12">
        {Array.from({ length: GYMS }, (_, index) => index + 1).map((gym) => {
          const on = gyms.includes(gym);
          return (
            <button
              key={gym}
              type="button"
              aria-pressed={on}
              onClick={() => set(part.gyms, (on ? gyms.filter((g) => g !== gym) : [...gyms, gym].sort((a, b) => a - b)) as never)}
              className={cn("size-9 cursor-pointer rounded-lg font-heading text-[1.1875rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/50", on ? "bg-primary text-primary-foreground" : "bg-cell text-subtle hover:text-white")}
            >
              {gym}
            </button>
          );
        })}
      </span>
    );
  }
  if ("follow" in part) {
    const caps = draft[part.follow] as (number | null)[];
    return (
      <Switch
        aria-label={w.follow}
        checked={followsLeaders(caps)}
        onCheckedChange={(on) => set(part.follow, (on ? caps.map(() => null) : caps.map((cap, index) => cap ?? LEADER_LEVELS[index] ?? null)) as never)}
        className="flex-none data-checked:bg-green"
      />
    );
  }
  if ("caps" in part) {
    const caps = draft[part.caps] as (number | null)[];
    const following = followsLeaders(caps);
    return (
      <span className="grid w-full grid-cols-6 gap-1.5 @min-[44rem]:grid-cols-12">
        {caps.map((cap, index) => (
          <label key={index} className="flex flex-col items-center gap-0.5 font-heading text-lg text-muted-foreground">
            {index + 1}
            <NumberField
              key={following ? "leader" : "set"}
              label={w.cap(index + 1)}
              value={following ? (LEADER_LEVELS[index] ?? null) : cap}
              disabled={following}
              min={1}
              max={100}
              width="w-full text-center"
              placeholder={String(LEADER_LEVELS[index] ?? "—")}
              onChange={(next) => set(part.caps, caps.map((c, i) => (i === index ? next : c)) as never)}
            />
          </label>
        ))}
      </span>
    );
  }
  if ("windows" in part) return <Windows value={draft[part.windows] as BstWindow[]} onChange={(next) => set(part.windows, next as never)} />;
  if ("trainers" in part) return <Trainers value={draft[part.trainers] as string[]} onChange={(next) => set(part.trainers, next as never)} />;
  return null;
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

const groupClass = "m-0 font-heading text-[1.625rem] leading-none font-normal text-white sm:text-[1.75rem]";

const subheadingClass = "m-0 font-heading text-xl leading-none font-normal text-primary";

export function SettingsEditor({
  seriesId,
  first,
  sectionClass,
  headingClass,
  absentNote,
  notice,
  onHeld,
}: {
  seriesId: string;
  first: AdminSettings;
  sectionClass: string;
  headingClass: string;
  absentNote: string;
  notice: string | null;
  onHeld: (held: AdminSettings) => void;
}) {
  const [held, setHeld] = useState(first);
  const [draft, setDraft] = useState<SeriesSettings | null>(first.held?.settings ?? null);
  const [generation, setGeneration] = useState(0);
  const [ticks, setTicks] = useState(0);
  const [busy, setBusy] = useState(false);
  const [savedNow, setSavedNow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saved = held.held?.settings ?? null;
  const valid = draft !== null && seriesSettings.safeParse(draft).success;
  const changedKeys = draft && saved ? SETTING_KEYS.filter((key) => !same(draft[key], saved[key])) : [];

  async function save(settings: SeriesSettings) {
    setBusy(true);
    setError(null);
    try {
      const next = await api(`/admin/series/${seriesId}/settings`, adminSettings, { method: "PUT", body: { settings } });
      setHeld(next);
      onHeld(next);
      setDraft(next.held?.settings ?? null);
      setGeneration((g) => g + 1);
      setSavedNow(true);
    } catch (caught) {
      setError(message(caught));
    }
    setBusy(false);
  }

  const set = (key: SettingKey, value: SeriesSettings[SettingKey]) => {
    setSavedNow(false);
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  };

  return (
    <section aria-labelledby="series-settings" className={sectionClass}>
      <div className="sticky top-0 z-10 -mx-4 -mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-t-2xl border-b-3 bg-card px-4 pt-4 pb-3 sm:-mx-6 sm:-mt-5 sm:px-6 sm:pt-5">
        <h2 id="series-settings" className={headingClass}>
          {t.settings}
        </h2>
        {held.held && <span className="font-heading text-xl text-muted-foreground sm:text-[1.375rem]">v{held.held.version}</span>}
        {draft && (
          <>
            <span role="status" className={cn("min-w-0 flex-1 font-heading text-[1.375rem] leading-none sm:text-2xl", changedKeys.length ? "text-primary" : "text-muted-foreground")}>
              {changedKeys.length ? t.changes(changedKeys.length) : savedNow ? t.saved : t.noChanges}
            </span>
            <span className="flex w-full gap-2 sm:w-auto">
              <button
                type="button"
                disabled={busy || changedKeys.length === 0}
                onClick={() => {
                  setDraft(saved);
                  setGeneration((g) => g + 1);
                }}
                className={buttonVariants({ className: "min-h-11 flex-1 text-xl sm:flex-none" })}
              >
                {t.discard}
              </button>
              <button type="button" disabled={busy || !valid || changedKeys.length === 0} onClick={() => draft && void save(draft)} className={buttonVariants({ variant: "go", className: "min-h-11 flex-1 text-xl sm:flex-none" })}>
                {t.save}
              </button>
            </span>
          </>
        )}
      </div>
      {!draft && <span className="text-[0.8125rem] text-muted-foreground">{absentNote}</span>}
      {notice && <span className="text-[0.8125rem] font-bold text-warning">{notice}</span>}
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
      {draft && (
        <div key={`${generation}-${ticks}`} className="@container flex flex-col gap-6">
          {GROUPS.map((group) => (
            <section key={group.id} aria-labelledby={`settings-${group.id}`} className="flex flex-col gap-3">
              <h3 id={`settings-${group.id}`} className={groupClass}>
                {t.tabs[group.id]}
              </h3>
              {group.sections.map((section) => (
                <section key={section.title} aria-label={section.title} className="flex flex-col gap-1.5">
                  <h4 className={subheadingClass}>{section.title}</h4>
                  <div className="flex flex-col divide-y-2 divide-cell overflow-hidden rounded-xl border-3 bg-box">
                    {section.rows.map((row) => {
                      const keys = keysOf(row.parts);
                      const diff = saved ? keys.filter((key) => !same(draft[key], saved[key])) : [];
                      const applies = row.applies ? SETTING_META[row.applies].applies : "live";
                      const off = row.dep !== undefined && !draft[row.dep];
                      const inline = !row.block && row.parts.length <= 2;
                      const problem = (keys.includes("windows") || keys.includes("catchMax")) && !windowsUnderCap(draft.windows, draft.catchMax) ? w.overCap(draft.catchMax) : null;
                      const odds = row.parts.flatMap((part) => ("odds" in part && Number.isFinite(draft[part.odds] as number) ? [settingText.inScale(draft[part.odds] as number)] : []));
                      return (
                        <div
                          key={row.label}
                          className={cn(
                            "grid min-h-13 grid-cols-1 items-center gap-x-4 gap-y-2 px-3.5 py-2.5",
                            inline ? "grid-cols-[minmax(0,1fr)_auto]" : !row.block && "@min-[30rem]:grid-cols-[minmax(0,1fr)_auto]",
                            diff.length > 0 && "bg-primary/10 shadow-[inset_4px_0_0_var(--primary)]",
                          )}
                        >
                          <span className="flex min-w-0 flex-col gap-0.5">
                            <span className={cn("text-[0.9375rem] leading-snug font-bold text-white sm:text-base", off && "text-muted-foreground")}>
                              {row.label}
                              {applies !== "live" && <span className="ml-2 inline-block rounded-full bg-secondary px-2 py-0.5 align-middle text-[0.8125rem] text-chart-3">{settingText.applies[applies]}</span>}
                            </span>
                            {problem && <span className="text-[0.8125rem] font-bold text-destructive">{problem}</span>}
                            {odds.length > 0 && <span className="text-[0.8125rem] text-muted-foreground">{odds.join(", ")}</span>}
                            {diff.length > 0 && saved && (
                              <span className="flex items-center gap-0.5 text-[0.8125rem] font-bold text-primary">
                                {t.was(diff.map((key) => brief(key, saved[key])).join(", "))}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDraft({ ...draft, ...Object.fromEntries(diff.map((key) => [key, saved[key]])) });
                                    setTicks((n) => n + 1);
                                  }}
                                  aria-label={t.undo}
                                  title={t.undo}
                                  className="grid size-7 cursor-pointer place-items-center rounded-md text-primary outline-none hover:bg-primary/20 focus-visible:ring-3 focus-visible:ring-ring/50"
                                >
                                  <Undo2 aria-hidden="true" strokeWidth={2.5} className="size-4" />
                                </button>
                              </span>
                            )}
                          </span>
                          <span className={cn("flex flex-wrap items-center gap-2 text-[0.9375rem] font-bold", inline ? "justify-end" : !row.block && "@min-[30rem]:justify-end")}>
                            {row.parts.map((part, partIndex) => {
                              const dimmed = off && !("toggle" in part);
                              return dimmed ? (
                                <span key={partIndex} className="inline-flex items-center opacity-55">
                                  <PartView part={part} draft={draft} set={set} />
                                </span>
                              ) : (
                                <PartView key={partIndex} part={part} draft={draft} set={set} />
                              );
                            })}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </section>
          ))}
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
