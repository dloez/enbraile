import { X } from "lucide-react";
import { createContext, type ReactNode, useContext, useId, useState } from "react";
import { spriteOfName } from "@/analysis/sprite";
import { cn } from "@/lib/utils";
import { BADGES, type ExampleMon, familyOut, FINALE, finaleScore, finaleTries, MONS, outReason, shinyRaw, STRETCH, stretchScore, strongExample, windowAt } from "@/rules/examples";
import { bandInk } from "@/rules/band";
import { t } from "@/rules/text";
import type { BadgeSet } from "@/series/badge-sets";
import { ladderText, oneIn, reachOf, ShinyLadder } from "@/series/shiny-odds";
import { locale } from "../../shared/i18n";
import { type GameItem, gameItemLabel } from "../../shared/items";
import type { CardId } from "../../shared/series-rules";
import { AREAS_BY_STRETCH, OUTSIDE_LOCKE } from "../../shared/trainer-stretches";
import { type BstWindow, fightTotals, GYMS, type RewardPart, rewardText, type SeriesSettings, settingText } from "../../shared/series-settings";

const figure = (value: number) => value.toLocaleString(locale);

const odds = (raw: number) => {
  const n = oneIn(raw);
  return n === null ? "∞" : figure(n);
};

export const OnlyCard = createContext<CardId | null>(null);

function Card({ id, children, examples, copy }: { id: CardId; children: ReactNode; examples?: ReactNode; copy?: string }) {
  const only = useContext(OnlyCard);
  if (only !== null && only !== id) return null;
  return (
    <section id={`rule-${id}`} data-copy={copy} aria-labelledby={`rule-${id}-title`} className="flex min-w-0 scroll-mt-4 flex-col gap-4 rounded-2xl border-3 bg-card px-4.5 py-4.5 sm:px-6 sm:py-5.5">
      <h3 id={`rule-${id}-title`} className={cn("m-0 font-heading text-3xl font-normal", bandInk)}>
        {t.cards[id]}
      </h3>
      {children}
      {examples && <div className="flex flex-wrap gap-3 empty:hidden *:min-w-0 *:flex-1 *:basis-80">{examples}</div>}
    </section>
  );
}

function Points({ items }: { items: (string | false | null)[] }) {
  return (
    <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-base leading-relaxed marker:text-muted-foreground sm:text-lg">
      {items.filter((item): item is string => Boolean(item)).map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function Example({ children, figure: drawing }: { children: ReactNode; figure?: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-x-8 gap-y-3 rounded-xl bg-ink px-4 py-3.5", drawing && "basis-full! lg:flex-row lg:items-center")}>
      <p className="m-0 text-base leading-relaxed text-subtle">
        <strong className="mr-1 font-heading text-xl font-normal text-yellow">{t.example}</strong>{" "}
        {children}
      </p>
      {drawing}
    </div>
  );
}

function Mon({ mon }: { mon: ExampleMon }) {
  return (
    <span className="flex w-20 flex-none flex-col items-center text-center sm:w-24">
      <img src={spriteOfName(mon.name)} alt="" loading="lazy" className="size-14 object-contain sm:size-18 [image-rendering:pixelated]" />
      <span className="text-sm leading-tight font-bold text-white">{mon.name}</span>
      <span className="font-heading text-xl leading-tight text-subtle tabular-nums">{figure(mon.total)}</span>
    </span>
  );
}

function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center rounded-xl bg-ink px-3 py-3 text-center">
      <dt className="text-sm font-bold text-muted-foreground">{label}</dt>
      <dd className="m-0 flex flex-col">
        <span className="font-heading text-4xl leading-tight text-white tabular-nums">{value}</span>
        {note && <span className="text-[0.8125rem] leading-tight text-muted-foreground">{note}</span>}
      </dd>
    </div>
  );
}

function BadgePicker({ badges, set, onPick }: { badges: number; set: BadgeSet | null; onPick: (badges: number) => void }) {
  const name = useId();
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="sr-only">{t.run.pick}</legend>
      <div className="grid grid-cols-7 gap-1.5 lg:grid-cols-13">
        {BADGES.map((count) => (
          <label
            key={count}
            className={cn(
              "relative grid h-13 cursor-pointer place-items-center rounded-xl border-3 bg-ink has-focus-visible:ring-3 has-focus-visible:ring-ring/50 sm:h-16",
              count === badges ? "border-yellow" : "border-cell hover:border-cell-hi",
            )}
          >
            <input type="radio" name={name} checked={count === badges} onChange={() => onPick(count)} aria-label={t.run.badges(count)} className="sr-only" />
            {count === 0 || !set ? (
              <span className={cn("font-heading text-3xl leading-none", count <= badges ? "text-white" : "text-faint")}>{count}</span>
            ) : (
              <img src={`${set.dir}/${count}.png`} alt="" draggable={false} className={cn("size-8 object-contain drop-shadow-[0_2px_0_var(--ink)] sm:size-10", count > badges && "opacity-25 grayscale")} />
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function RunByBadges({ settings, levelCaps, set }: { settings: SeriesSettings; levelCaps: (number | null)[]; set: BadgeSet | null }) {
  const [badges, setBadges] = useState(0);
  const window = windowAt(settings.windows, badges);
  const cap = levelCaps[badges] ?? null;
  return (
    <Card id="run" copy="">
      <p className="m-0 text-base sm:text-lg">{t.run.how}</p>
      <BadgePicker badges={badges} set={set} onPick={setBadges} />
      <output className="font-heading text-3xl leading-none text-yellow tabular-nums">{t.run.badges(badges)}</output>
      <dl className="m-0 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Fact label={t.run.cap} value={cap !== null ? figure(cap) : badges < GYMS ? "—" : t.run.noCap} />
        <Fact label={t.run.window} value={spanOf(window, settings.catchMax)} note={t.run.bst} />
        <Fact label={t.run.egg} value={t.run.upTo(figure(Math.min(window.max, settings.catchMax)))} note={t.run.bst} />
        <Fact label={t.run.shiny} value={`1/${odds(shinyRaw(settings, "wild", badges))}`} note={t.run.shinyNote} />
      </dl>
      <div className="flex flex-col gap-2">
        <h4 className="m-0 font-heading text-xl font-normal text-subtle">{t.run.wild}</h4>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-1.5 p-0">
          {MONS.map((mon) => {
            const out = outReason(settings, badges, mon);
            return (
              <li key={mon.name} className={cn("flex min-w-0 flex-col items-center rounded-xl border-3 px-0.5 pt-1 pb-2 text-center", out ? "border-cell bg-box" : "border-green bg-ink")}>
                <img src={spriteOfName(mon.name)} alt="" loading="lazy" className={cn("size-14 object-contain [image-rendering:pixelated]", out && "opacity-40 grayscale")} />
                <span className={cn("text-[0.8125rem] leading-tight font-bold", out ? "text-muted-foreground" : "text-white")}>{mon.name}</span>
                <span className={cn("font-heading text-xl leading-tight tabular-nums", out ? "text-muted-foreground" : "text-white")}>{figure(mon.total)}</span>
                <span className={cn("text-[0.75rem] leading-tight font-bold", out ? "text-destructive" : "text-green")}>{out ? t.run.reason[out] : t.run.can}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}

function Tiles({ tiles, className }: { tiles: { key: string | number; label: ReactNode; value: ReactNode; note?: ReactNode }[]; className: string }) {
  return (
    <ol className={cn("m-0 grid list-none gap-2 p-0", className)}>
      {tiles.map(({ key, label, value, note }) => (
        <li key={key} className="flex min-w-0 flex-col items-center justify-between gap-1 rounded-lg bg-cell px-2 py-2 text-center">
          <span className="text-sm leading-tight text-subtle">{label}</span>
          <span className="font-heading text-[1.75rem] leading-none text-white tabular-nums">{value}</span>
          {note && <span className="text-[0.8125rem] leading-tight text-muted-foreground tabular-nums">{note}</span>}
        </li>
      ))}
    </ol>
  );
}

function spanOf({ min, max }: BstWindow, top: number): string {
  const most = figure(Math.min(max, top));
  return min === 0 ? t.run.upTo(most) : `${figure(min)}–${most}`;
}

function Windows({ settings }: { settings: SeriesSettings }) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="m-0 font-heading text-xl font-normal text-subtle">{t.random.range}</h4>
      <Tiles
        className="grid-cols-2 sm:grid-cols-4 lg:grid-cols-7"
        tiles={settings.windows.map((w) => ({ key: w.badges, label: t.random.from(w.badges), value: spanOf(w, settings.catchMax) }))}
      />
    </div>
  );
}

function Banned({ title, options }: { title: string; options: string[] }) {
  if (options.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <h4 className="m-0 text-base font-bold text-white">{title}</h4>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {options.map((option) => (
          <li key={option} className="flex items-center gap-1.5 rounded-md bg-cell px-2.5 py-1 text-[0.9375rem] font-bold text-white">
            <X aria-hidden="true" strokeWidth={3} className="size-3.5 text-destructive" />
            {settingText.options[option as keyof typeof settingText.options]}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Described({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="m-0">
      {rows.map(([what, how]) => (
        <div key={what} className="flex flex-col gap-x-4 border-t-2 border-cell py-1.5 sm:flex-row">
          <dt className="flex-none font-bold text-white sm:w-44">{what}</dt>
          <dd className="m-0">{how}</dd>
        </div>
      ))}
    </dl>
  );
}

function Score({ title, rows, note }: { title?: string; rows: [string, number, "+" | "−"][]; note?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      {title && <h4 className="m-0 font-heading text-xl font-normal text-subtle">{title}</h4>}
      <dl className="m-0">
        {rows.map(([label, value, sign]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 border-t-2 border-cell py-1.5">
            <dt>{label}</dt>
            <dd className={cn("m-0 flex-none font-heading text-2xl leading-none tabular-nums", sign === "+" ? "text-green" : "text-destructive")}>
              {value === 0 ? "0" : `${sign}${figure(value)}`}
            </dd>
          </div>
        ))}
      </dl>
      {note && <p className="m-0 text-[0.9375rem] text-muted-foreground">{note}</p>}
    </div>
  );
}

function Finale({ settings }: { settings: SeriesSettings }) {
  const totals = fightTotals(settings.leagueFights);
  const finale = finaleScore(settings);
  const tries = finaleTries(settings);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h4 className="m-0 font-heading text-xl font-normal text-subtle">{t.points.finale}</h4>
      <Points items={[t.points.finaleRule]} />
      <Tiles
        className="grid-cols-2 sm:grid-cols-4 lg:grid-cols-8"
        tiles={settings.leagueFights.map((value, index) => ({
          key: index,
          label: `${index + 1}. ${settingText.fights[index]}`,
          value: <span className={value > 0 ? "text-green" : "text-muted-foreground"}>{value > 0 ? `+${figure(value)}` : "0"}</span>,
          note: `${t.points.fightTotal} ${figure(totals[index]!)}`,
        }))}
      />
      {settings.leagueDeath > 0 && <Score rows={[[t.points.leagueDeath(settings.leagueDeathsMax), settings.leagueDeath, "−"]]} />}
      <Points items={[t.points.finaleDeaths, t.points.finaleRetry]} />
      <div className="flex flex-wrap gap-3 *:min-w-0 *:flex-1 *:basis-80">
        <Example>{t.points.finaleTries(figure(tries.four), figure(tries.five), figure(tries.two), figure(tries.all))}</Example>
        <Example>{t.points.finaleExample(FINALE.deaths, FINALE.more, figure(finale.won), figure(finale.lost), figure(finale.score))}</Example>
      </div>
    </div>
  );
}

function FightRewards({ fights, nameOf }: { fights: RewardPart[][]; nameOf: (item: string) => string }) {
  if (fights.every((parts) => parts.length === 0)) return null;
  const draws = (draw: string) => fights.flat().some((part) => "draw" in part && part.draw === draw);
  const texts = fights.map((parts) => (parts.length ? rewardText(parts, nameOf) : t.rewards.leagueNothing));
  const same = texts.every((text) => text === texts[0]);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h4 className="m-0 font-heading text-xl font-normal text-subtle">{t.rewards.league}</h4>
      <Points items={[same ? t.rewards.leagueSame(texts[0]!) : t.rewards.leagueRule, fights[3]!.length > 0 && t.rewards.leagueFourth, t.rewards.leagueRoom, draws("megaStone") && t.rewards.leagueSkip, draws("egg") && t.rewards.leagueHatch]} />
      {!same && <Tiles className="grid-cols-2 sm:grid-cols-4 lg:grid-cols-8" tiles={texts.map((text, index) => ({ key: index, label: `${index + 1}. ${settingText.fights[index]}`, value: <span className="font-sans text-sm leading-tight font-bold">{text}</span> }))} />}
    </div>
  );
}

const BOSS_NAMES: Record<string, string> = {
  NUBILA: "Núbila",
  ALTOMANDO: t.points.eliteFour,
  ALCACADUCA: "Alca",
  PRIMULATORNASOLA: "Primula & Tornasola",
  GRANMONJE: "Cornelio",
  REYACERTIJOS: "Rey de los Acertijos",
  LOTOFINAL: "Loto",
  AZ: "AZ",
};

function bossesOf(types: string[]): string[] {
  const names = types.map((type) => {
    const base = type.replace(/\d+$/, "");
    return BOSS_NAMES[base] ?? base.charAt(0) + base.slice(1).toLowerCase();
  });
  return [...new Set(names)];
}

function Bosses({ types }: { types: string[] }) {
  if (types.length === 0) return null;
  return (
    <details className="rounded-xl border-3 bg-box">
      <summary className="min-h-11 cursor-pointer list-inside px-3.5 py-2 font-heading text-[1.375rem] text-subtle outline-none focus-visible:ring-3 focus-visible:ring-ring/50">{t.points.bosses}</summary>
      <ul className="m-0 flex list-none flex-wrap gap-2 px-3.5 pb-3.5">
        {bossesOf(types).map((name) => (
          <li key={name} className="rounded-md bg-cell px-2.5 py-1 text-[0.9375rem] font-bold text-white">
            {name}
          </li>
        ))}
      </ul>
    </details>
  );
}

function Areas() {
  return (
    <details className="rounded-xl border-3 bg-box">
      <summary className="min-h-11 cursor-pointer list-inside px-3.5 py-2 font-heading text-[1.375rem] text-subtle outline-none focus-visible:ring-3 focus-visible:ring-ring/50">{t.points.areas}</summary>
      <div className="flex flex-col gap-3 px-3.5 pb-3.5">
        <dl className="m-0">
          {Object.entries(AREAS_BY_STRETCH).map(([key, areas]) => {
            const stretch = Number(key);
            return (
              <div key={key} className="border-t-2 border-cell py-1.5">
                <dt className="font-bold text-white">{stretch > GYMS ? t.points.untilFinale : stretch === GYMS ? t.points.untilBoth : t.points.untilGym(stretch)}</dt>
                <dd className="m-0 text-subtle">{areas.join(" · ")}</dd>
              </div>
            );
          })}
        </dl>
      </div>
    </details>
  );
}

export function Enforced({ settings, rewardItems, levelCaps, badges = null }: { settings: SeriesSettings; rewardItems: Record<string, GameItem>; levelCaps: (number | null)[]; badges?: BadgeSet | null }) {
  const max = figure(settings.catchMax);
  const family = familyOut(settings);
  const strong = strongExample(settings);
  const stretch = stretchScore(settings);
  const nameOf = (item: string) => (rewardItems[item] ? gameItemLabel(rewardItems[item]) : item);
  const rewards = settings.gymRewards.map((reward) => ({ text: rewardText(reward.parts, nameOf), reward }));
  const hasDraw = (draw: string) => settings.gymRewards.some((reward) => reward.parts.some((part) => "draw" in part && part.draw === draw));
  const wildSteps = reachOf(settings.wildShinyBase, settings.wildShinyMax, settings.wildShinyRise);
  const wildRises = settings.wildShinyRiseOn && settings.wildShinyMax > settings.wildShinyBase && settings.wildShinyRise > 0;
  const eggRises = settings.eggShinyRiseOn && settings.eggShinyMax > settings.eggShinyBase && settings.eggShinyRise > 0;
  const cap = levelCaps[2] ?? null;
  const next = levelCaps[3] ?? null;

  return (
    <div className="flex flex-col gap-4">
      <RunByBadges settings={settings} levelCaps={levelCaps} set={badges} />
      <Card id="nuzlocke">
        <Points items={[t.nuzlocke.start, t.nuzlocke.dead, t.nuzlocke.body, t.nuzlocke.party, t.nuzlocke.wipe, t.nuzlocke.nickname, t.nuzlocke.set, t.nuzlocke.unwinnable, t.nuzlocke.prison, t.nuzlocke.prisonCatch, t.nuzlocke.admin, t.nuzlocke.uncounted, t.nuzlocke.gifts(max)]} />
      </Card>
      <Card
        id="captures"
        examples={
          <>
            <Example>{t.captures.example}</Example>
            <Example>{t.captures.exampleDupe}</Example>
          </>
        }
      >
        <Points items={[t.captures.first, t.captures.kinds, t.captures.free, t.captures.bosses, t.captures.chonk, t.captures.always, t.captures.dupe, t.captures.names, t.captures.partner, t.captures.refused, t.captures.monotype]} />
        <h4 className="m-0 font-heading text-xl font-normal text-subtle">{t.captures.legends}</h4>
        <Points items={[t.captures.legendsAnil, t.captures.legendsOnce, t.captures.legendsRandom, t.captures.legendsBoss]} />
      </Card>
      <Card
        id="random"
        examples={
          <>
            {family && <Example>{t.random.example(family.small.name, figure(family.small.total), family.last.name, figure(family.last.total), max)}</Example>}
          </>
        }
      >
        <Points items={[t.random.all, t.random.current, t.random.trainerMegas, t.random.top(max), t.random.fixed, t.random.trainers, t.random.starters(figure(Math.min(windowAt(settings.windows, 0).max, settings.catchMax))), t.random.trade(max), t.random.tradeOthers, t.random.tradeFresh, t.random.fossils, t.random.dig, t.random.prison, t.random.never, t.random.changed]} />
        <Windows settings={settings} />
      </Card>
      <Card
        id="moves"
        examples={<Example>{t.moves.example}</Example>}
      >
        <Points items={[t.moves.gen, t.moves.newItems, t.moves.lists, t.moves.dex, t.moves.own, t.moves.tms, t.moves.ohko, t.moves.trainerMoves, settings.trainerRandomMoves && t.moves.trainerRandom(settings.trainersFrom), settings.trainerRandomMoves && t.moves.trainerPool(settings.trainerLowPower, settings.trainerLowPowerUntil, settings.trainerNoWeakFrom), settings.trainerRandomMoves && settings.finaleOwnType > 0 && t.moves.trainerFinale(settings.finaleOwnType), settings.trainerSmart && t.moves.trainerSmart(settings.trainersFrom), settings.trainerSmart && settings.bossCut > settings.trainerCut && t.moves.bossSmart, t.moves.caduco, t.moves.metronome]} />
      </Card>
      <Card id="nests" examples={<Example>{t.nests.example}</Example>}>
        <Points items={[t.nests.fight, t.nests.same, t.nests.free, t.nests.items, t.nests.bosses]} />
      </Card>
      <Card
        id="evolutions"
        examples={
          <>
            <Example>{t.evolutions.exampleLevels}</Example>
            <Example>{t.evolutions.exampleEviolite}</Example>
          </>
        }
      >
        <Points items={[t.evolutions.blocked, t.evolutions.levels, t.evolutions.moves, t.evolutions.eviolite, t.evolutions.superEviolite]} />
      </Card>
      <Card
        id="strong"
        examples={
          strong && (
          <>
            <Example
              figure={
                <div data-copy="" className="flex flex-none flex-wrap items-start gap-x-6 gap-y-3">
                  <StrongSide title={t.strong.team} mons={[...strong.held, strong.from]} />
                  <StrongSide title={t.strong.toPc} mons={[strong.to]} />
                </div>
              }
            >
              {t.strong.example(
                strong.held.map((mon) => `${mon.name} (${figure(mon.total)})`),
                strong.from.name,
                figure(strong.from.total),
                strong.to.name,
                figure(strong.to.total),
                settings.strongPerTeam,
              )}
            </Example>
            {strong.plain && <Example>{t.strong.plain(strong.plain.name, figure(strong.plain.total), figure(settings.strongFrom))}</Example>}
          </>
        )
        }
      >
        <Points items={[t.strong.rule(settings.strongPerTeam, figure(settings.strongFrom), max), t.strong.banned(max), t.strong.both, t.strong.current, t.strong.counts, t.strong.arrives(settings.strongPerTeam)]} />
      </Card>
      <Card
        id="levels"
        examples={
          <>
            {cap !== null && next !== null && next > cap && <Example>{t.levels.example(2, cap, next)}</Example>}
          </>
        }
      >
        <Points items={[t.levels.rule, t.levels.lost, settings.levelCapRule === "official" ? t.levels.official : settings.levelCapRule === "leader" && t.levels.leader, t.levels.menu(GYMS), t.levels.freeCandies, levelCaps[1] != null && t.levels.candies(levelCaps[1], levelCaps[1] - 7), t.levels.evolves]} />
        <Tiles className="grid-cols-3 sm:grid-cols-6 lg:grid-cols-12" tiles={BADGES.slice(0, GYMS).map((badges) => ({ key: badges, label: t.levels.gym(badges + 1), value: levelCaps[badges] ?? "—" }))} />
      </Card>
      <Card
        id="shinies"
        examples={wildRises && <Example>{t.shinies.example(wildSteps, odds(shinyRaw(settings, "wild", wildSteps)), odds(settings.wildShinyBase))}</Example>}
      >
        <Points
          items={[t.shinies.base(odds(settings.wildShinyBase)), wildRises && t.shinies.rise(odds(settings.wildShinyMax)), t.shinies.cap(settings.shinyCap), t.shinies.met, t.shinies.keep, t.shinies.trainers]}
        />
        {wildRises && <Ladder title={t.shinies.ladder} base={settings.wildShinyBase} rise={settings.wildShinyRise} best={settings.wildShinyMax} />}
      </Card>
      <Card
        id="eggs"
        examples={
          <>
            {hasDraw("egg") && <Example>{t.eggs.example(4, figure(Math.min(windowAt(settings.windows, 4).max, settings.catchMax)))}</Example>}
            <Example>{t.eggs.exampleWaits}</Example>
          </>
        }
      >
        <Points items={[t.eggs.range, t.eggs.species, t.eggs.fallen, t.eggs.arma, t.eggs.decided, settings.eggSteps > 0 && t.eggs.steps(settings.eggSteps), t.eggs.daycare, t.eggs.base(odds(settings.eggShinyBase)), eggRises && t.eggs.rise(odds(settings.eggShinyMax)), settings.shinyEggChain && t.eggs.chain, t.eggs.waits]} />
        {eggRises && <Ladder title={t.eggs.ladder} base={settings.eggShinyBase} rise={settings.eggShinyRise} best={settings.eggShinyMax} />}
      </Card>
      <Card
        id="rewards"
        examples={
          <>
            {hasDraw("megaStone") && <Example>{t.rewards.example}</Example>}
          </>
        }
      >
        <Points items={rewards.length === 0 ? [t.rewards.none] : [t.rewards.rule, t.rewards.reopen, t.rewards.room, hasDraw("megaStone") && t.rewards.mega, (hasDraw("megaStone") || hasDraw("egg")) && t.rewards.missing(hasDraw("megaStone"), hasDraw("egg")), hasDraw("mint") && t.rewards.mint, hasDraw("tm") && t.rewards.tm]} />
        {rewards.length > 0 && (
          <dl className="m-0">
            {rewards.map(({ text, reward }, index) => (
              <div key={index} className="flex items-baseline justify-between gap-4 border-t-2 border-cell py-1.5">
                <dt className="font-bold text-white">{text}</dt>
                <dd className="m-0 flex-none text-muted-foreground">{settingText.gyms(reward.from, reward.until)}</dd>
              </div>
            ))}
          </dl>
        )}
        <FightRewards fights={settings.leagueRewards} nameOf={nameOf} />
      </Card>
      <Card
        id="megas"
        examples={
          <>
            {settings.rollPlacedStones && <Example>{t.megas.example}</Example>}
            {settings.rollPlacedStones && <Example>{t.megas.exampleRecent}</Example>}
          </>
        }
      >
        <Points
          items={[
            settings.megaEvolution ? t.megas.on : t.megas.off,
            settings.megaEvolution && t.megas.once,
            settings.megaEvolution && t.megas.ability,
            settings.megaEvolution && t.megas.floette,
            settings.martBans.includes("megaStones") ? t.megas.sources : t.megas.sourcesSold,
            settings.leagueStone && t.megas.league,
            settings.rollPlacedStones && t.megas.rolled,
            settings.rollPlacedStones && t.megas.recent,
          ]}
        />
      </Card>
      <Card
        id="shops"
        examples={
          <>
            {settings.oneCompetitiveEach && <Example>{t.shops.example}</Example>}
          </>
        }
      >
        <Banned title={t.shops.marts} options={settings.martBans} />
        <Points items={[settings.martBans.includes("mints") && t.shops.herbalist, settings.martBans.includes("vitamins") && t.shops.martsToo, settings.oneCompetitiveEach && t.shops.one, settings.oneCompetitiveEach && t.shops.tms, t.shops.cafes, t.shops.lottery, t.shops.found, t.shops.never, t.shops.can, t.shops.noRevive, t.shops.swapped([t.shops.swapItems.revive, ...(["shinyPotion", "ivEvItems"] as const).filter((ban) => settings.craftingBans.includes(ban)).map((ban) => t.shops.swapItems[ban])]), t.shops.tower, t.shops.gymDoors, t.shops.tokens, settings.craftingBans.includes("shinyPotion") && t.shops.tile]} />
      </Card>
      <Card id="crafting" examples={<Example>{t.crafting.example}</Example>}>
        <Points items={[t.crafting.open, t.crafting.recipes, t.crafting.parts, t.crafting.drops, t.crafting.farm, t.crafting.kept]} />
        <h4 className="m-0 font-heading text-xl font-normal text-subtle">{t.crafting.makes}</h4>
        <Described rows={t.crafting.list} />
        <Banned title={t.crafting.out} options={settings.craftingBans} />
        <Points items={[t.crafting.noRevive]} />
      </Card>
      <Card id="saving">
        <Points items={[t.saving.save, t.saving.sent, t.saving.closed, t.saving.notPosted, t.saving.offline, t.saving.settings, t.saving.update, t.saving.outdated, t.saving.own, t.saving.fresh]} />
      </Card>
      <Card id="rounds" examples={<Example>{t.rounds.example}</Example>}>
        <Points items={[t.rounds.gym, t.rounds.reward, t.rounds.once, ...(settings.learnableMoves !== "cap" ? [t.rounds.anyMoves] : [levelCaps[3] != null && t.rounds.moves(4, figure(levelCaps[3])), t.rounds.tournamentMoves]), t.rounds.calc, t.rounds.before]} />
        <h4 className="m-0 font-heading text-xl font-normal text-subtle">{t.rounds.rest}</h4>
        <Described rows={t.rounds.prepare} />
        <Points items={[t.rounds.spent]} />
      </Card>
      <Card id="credits" examples={<Example>{t.credits.example}</Example>}>
        <p className="m-0 text-base leading-relaxed sm:text-lg">{t.credits.submit}</p>
        <Points items={[t.credits.after, t.credits.early]} />
        <Points items={[t.credits.quiet, settings.noCapturesAfterCredits && t.credits.noCaptures, t.credits.postgame, t.credits.between, t.credits.revive, t.credits.eggs, t.credits.again, t.credits.failed]} />
      </Card>
      <Card
        id="tournament"
        examples={settings.tournamentBrought < settings.tournamentTeam && <Example>{t.tournament.example(settings.tournamentTeam, settings.tournamentBrought)}</Example>}
      >
        <Points items={[t.tournament.team(settings.tournamentTeam), settings.tournamentBrought < settings.tournamentTeam ? t.tournament.brought(settings.tournamentBrought, settings.tournamentTeam) : t.tournament.all, t.tournament.noBans]} />
      </Card>
      <Card
        id="points"
        examples={
          <>
            <Example>{t.points.winnerExample}</Example>
            <Example>{t.points.example(figure(settings.stretchPoints), STRETCH.deaths, figure(stretch.lost), STRETCH.trainers, figure(stretch.won), figure(stretch.boss), figure(stretch.score))}</Example>
            <Example>{t.points.expiresExample}</Example>
          </>
        }
      >
        <Points items={[t.points.winner, t.points.total, t.points.outside, t.points.gymTrainers, t.points.evTrainers, t.points.expires, t.points.left, settings.deathThreshold > 0 && t.points.goesOn(settings.deathThreshold)]} />
        <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
          <Score
            title={t.points.run}
            note={settings.leagueDeath > 0 ? t.points.finaleApart : undefined}
            rows={[
              [t.points.stretch, settings.stretchPoints, "+"],
              [t.points.death(settings.stretchDeathsMax), settings.stretchDeath, "−"],
              [t.points.trainer, settings.storyTrainer, "+"],
              [t.points.boss, settings.miniBoss, "+"],
              [t.points.blackout, settings.blackout, "−"],
              ...(settings.deathThreshold > 0
                ? ([
                    [t.points.threshold(settings.deathThreshold), settings.deathThresholdPenalty, "−"],
                    [t.points.after(settings.deathThreshold), settings.deathAfterThreshold, "−"],
                  ] satisfies [string, number, "−"][])
                : []),
            ]}
          />
          <Score
            title={t.points.battles}
            rows={[
              [t.points.match, settings.matchWin, "+"],
              [t.points.game, settings.gameWin, "+"],
              [t.points.champion, settings.tournamentChampion, "+"],
              [t.points.finalist, settings.tournamentFinalist, "+"],
              [t.points.semi, settings.tournamentSemifinal, "+"],
            ]}
          />
        </div>
        <Finale settings={settings} />
        <Areas />
        <Bosses types={settings.miniBosses.filter((type) => !OUTSIDE_LOCKE.some(([outside]) => outside === type))} />
      </Card>
    </div>
  );
}

function StrongSide({ title, mons }: { title: string; mons: ExampleMon[] }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="font-heading text-xl text-muted-foreground">{title}</span>
      <span className="flex flex-wrap gap-2">
        {mons.map((mon) => (
          <Mon key={mon.name} mon={mon} />
        ))}
      </span>
    </div>
  );
}

function Ladder({ title, base, rise, best }: { title: string; base: number; rise: number; best: number }) {
  return (
    <div data-copy={`${title}: ${ladderText(base, rise, best)}`} className="flex flex-col gap-2">
      <h4 className="m-0 text-sm font-bold text-muted-foreground">{title}</h4>
      <ShinyLadder base={base} rise={rise} best={best} on />
    </div>
  );
}
