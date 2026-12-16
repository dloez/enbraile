import { Minus, Plus, X } from "lucide-react";
import { createContext, type ReactNode, useContext, useState } from "react";
import { spriteOfName } from "@/analysis/sprite";
import { iconButtonClass } from "@/components/controls";
import { cn } from "@/lib/utils";
import { BADGES, drawn, type ExampleMon, familyOut, FINALE, finaleScore, outReason, shinyRaw, STRETCH, stretchScore, strongExample, windowAt } from "@/rules/examples";
import { t } from "@/rules/text";
import { oneIn, reachOf, ShinyLadder } from "@/series/shiny-odds";
import { locale } from "../../shared/i18n";
import { type GameItem, gameItemLabel } from "../../shared/items";
import type { CardId } from "../../shared/series-rules";
import { AREAS_BY_STRETCH } from "../../shared/trainer-stretches";
import { FIRST_BLOCK_FIGHTS, fightTotals, followsLeaders, GYMS, LEADER_LEVELS, type RewardPart, rewardText, type SeriesSettings, settingText } from "../../shared/series-settings";

const figure = (value: number) => value.toLocaleString(locale);

const odds = (raw: number) => {
  const n = oneIn(raw);
  return n === null ? "∞" : figure(n);
};

export const OnlyCard = createContext<CardId | null>(null);

function Card({ id, children, examples }: { id: CardId; children: ReactNode; examples?: ReactNode }) {
  const only = useContext(OnlyCard);
  if (only !== null && only !== id) return null;
  return (
    <section id={`rule-${id}`} aria-labelledby={`rule-${id}-title`} className="flex min-w-0 scroll-mt-4 flex-col gap-4 rounded-2xl border-3 bg-card px-4.5 py-4.5 sm:px-6 sm:py-5.5">
      <h3 id={`rule-${id}-title`} className="m-0 font-heading text-3xl font-normal text-primary">
        {t.cards[id]}
      </h3>
      {examples ? (
        <div className="grid gap-x-8 gap-y-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4">{children}</div>
          <div className="flex min-w-0 flex-col gap-3">{examples}</div>
        </div>
      ) : (
        children
      )}
    </section>
  );
}

function Points({ items }: { items: (string | false | null)[] }) {
  return (
    <ul className="m-0 flex max-w-[75ch] list-disc flex-col gap-1.5 pl-5 text-base leading-relaxed marker:text-muted-foreground sm:text-lg">
      {items.filter((item): item is string => Boolean(item)).map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function Example({ children, figure: drawing }: { children: ReactNode; figure?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-ink px-4 py-3.5">
      <p className="m-0 max-w-[75ch] text-base leading-relaxed text-subtle">
        <strong className="mr-1 font-heading text-xl font-normal text-yellow">{t.example}</strong>{" "}
        {children}
      </p>
      {drawing}
    </div>
  );
}

function Mon({ mon, note, faded }: { mon: ExampleMon; note?: string; faded?: boolean }) {
  return (
    <span className="flex w-20 flex-none flex-col sm:w-24 items-center text-center">
      <img src={spriteOfName(mon.name)} alt="" loading="lazy" className={cn("size-14 object-contain sm:size-18 [image-rendering:pixelated]", faded && "opacity-55 grayscale")} />
      <span className="text-sm leading-tight font-bold text-white">{mon.name}</span>
      <span className="font-heading text-xl leading-tight text-subtle tabular-nums">{figure(mon.total)}</span>
      {note && <span className="text-[0.8125rem] leading-tight text-muted-foreground">{note}</span>}
    </span>
  );
}

function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-sm font-bold text-muted-foreground">{label}</dt>
      <dd className="m-0 flex flex-col">
        <span className="font-heading text-3xl leading-tight text-white tabular-nums">{value}</span>
        {note && <span className="text-[0.8125rem] leading-tight text-muted-foreground">{note}</span>}
      </dd>
    </div>
  );
}

const capOf = (settings: SeriesSettings, badges: number): number | null => (badges >= GYMS ? null : (settings.levelCaps[badges] ?? LEADER_LEVELS[badges] ?? null));

function RunByBadges({ settings }: { settings: SeriesSettings }) {
  const [badges, setBadges] = useState(3);
  const window = windowAt(settings.windows, badges);
  const pool = drawn(settings, badges);
  const cap = capOf(settings, badges);
  return (
    <Card id="run">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" aria-label={t.run.less} disabled={badges === 0} onClick={() => setBadges(badges - 1)} className={iconButtonClass}>
          <Minus aria-hidden="true" />
        </button>
        <input
          type="range"
          aria-label={t.run.pick}
          min={0}
          max={BADGES.length - 1}
          value={badges}
          onChange={(event) => setBadges(Number(event.target.value))}
          className="h-11 min-w-0 flex-1 cursor-pointer accent-primary sm:max-w-100"
        />
        <button type="button" aria-label={t.run.more} disabled={badges === GYMS} onClick={() => setBadges(badges + 1)} className={iconButtonClass}>
          <Plus aria-hidden="true" />
        </button>
        <output className="font-heading text-3xl whitespace-nowrap text-white tabular-nums">
          {badges} <span className="text-xl text-muted-foreground">{t.run.pick.toLowerCase()}</span>
        </output>
      </div>
      <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3 lg:grid-cols-4">
        <Fact label={t.run.window} value={`${figure(window.min)}–${figure(Math.min(window.max, settings.catchMax))}`} note={t.run.bst} />
        <Fact label={t.run.cap} value={cap === null ? t.run.noCap : figure(cap)} />
        <Fact label={t.run.shiny} value={`1/${odds(shinyRaw(settings, "wild", badges))}`} note={t.run.shinyNote} />
        <Fact label={t.run.egg} value={t.run.upTo(figure(Math.min(window.max, settings.catchMax)))} note={t.run.bst} />
      </dl>
      <div className="grid gap-x-6 gap-y-4 lg:grid-cols-2">
        {(["can", "cannot"] as const).map((side) => (
          <div key={side} className="flex min-w-0 flex-col gap-2">
            <h4 className={cn("m-0 font-heading text-xl font-normal", side === "can" ? "text-green" : "text-destructive")}>{t.run[side]}</h4>
            <div className="grid grid-cols-3 justify-items-center gap-x-1 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-2">
              {(side === "can" ? pool.in : pool.out).map((mon) => (
                <Mon key={mon.name} mon={mon} faded={side === "cannot"} note={side === "cannot" ? t.run.reason[outReason(settings, badges, mon)] : undefined} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Windows({ settings }: { settings: SeriesSettings }) {
  return (
    <table className="w-full max-w-120 border-collapse text-base tabular-nums">
      <thead>
        <tr className="text-sm text-muted-foreground">
          <th className="pb-1 text-left font-bold">{t.random.badges}</th>
          <th className="pb-1 text-right font-bold">{t.random.range}</th>
        </tr>
      </thead>
      <tbody>
        {settings.windows.map((w) => (
          <tr key={w.badges} className="border-t-2 border-cell">
            <th className="py-1.5 text-left font-normal">{t.random.from(w.badges)}</th>
            <td className="py-1.5 text-right font-bold text-white">
              {figure(w.min)}–{figure(Math.min(w.max, settings.catchMax))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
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

function Score({ title, rows }: { title: string; rows: [string, number, "+" | "−"][] }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h4 className="m-0 font-heading text-xl font-normal text-subtle">{title}</h4>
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
    </div>
  );
}

function Finale({ settings }: { settings: SeriesSettings }) {
  const totals = fightTotals(settings.leagueFights);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h4 className="m-0 font-heading text-xl font-normal text-subtle">{t.points.finale}</h4>
      <div className="grid gap-x-8 gap-y-4 lg:grid-cols-2">
        <table className="w-full self-start border-collapse">
          <thead>
            <tr className="text-sm text-muted-foreground">
              <th scope="col" className="pb-1 text-left font-bold">{t.points.fight}</th>
              <th scope="col" className="pb-1 pl-4 text-right font-bold">{t.points.fightGives}</th>
              <th scope="col" className="pb-1 pl-4 text-right font-bold">{t.points.fightTotal}</th>
            </tr>
          </thead>
          <tbody>
            {settings.leagueFights.map((value, index) => (
              <tr key={index} className="border-t-2 border-cell">
                <th scope="row" className="py-1.5 text-left font-normal">
                  {index + 1}. {settingText.fights[index]}
                </th>
                <td className={cn("py-1.5 pl-4 text-right font-heading text-2xl leading-none tabular-nums", value > 0 ? "text-green" : "text-muted-foreground")}>{value > 0 ? `+${figure(value)}` : "0"}</td>
                <td className="py-1.5 pl-4 text-right font-heading text-2xl leading-none text-white tabular-nums">{figure(totals[index]!)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Points items={[t.points.finaleRule, t.points.finaleRetry]} />
      </div>
    </div>
  );
}

function FightRewards({ fights, nameOf }: { fights: RewardPart[][]; nameOf: (item: string) => string }) {
  const blocks = [
    { title: t.rewards.leagueFirst, from: 0, fights: fights.slice(0, FIRST_BLOCK_FIGHTS) },
    { title: t.rewards.leagueLast, from: FIRST_BLOCK_FIGHTS, fights: fights.slice(FIRST_BLOCK_FIGHTS) },
  ];
  const [first, last] = blocks.map((block) => block.fights.some((parts) => parts.length > 0));
  if (!first && !last) return null;
  const draws = (parts: RewardPart[], draw: string) => parts.some((part) => "draw" in part && part.draw === draw);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h4 className="m-0 font-heading text-xl font-normal text-subtle">{t.rewards.league}</h4>
      <Points items={[t.rewards.leagueRule, t.rewards.leagueRoom, draws(fights.flat(), "megaStone") && t.rewards.leagueSkip, draws(blocks[0]!.fights.flat(), "egg") && t.rewards.leagueHatch]} />
      <div className="grid gap-x-8 gap-y-4 lg:grid-cols-2">
        {blocks.map((block) => (
          <div key={block.from} className="flex min-w-0 flex-col gap-1">
            <h5 className="m-0 text-base font-bold text-white">{block.title}</h5>
            <dl className="m-0">
              {block.fights.map((parts, index) => (
                <div key={index} className="flex items-baseline justify-between gap-4 border-t-2 border-cell py-1.5">
                  <dt>
                    {block.from + index + 1}. {settingText.fights[block.from + index]}
                  </dt>
                  <dd className={cn("m-0 text-right font-bold", parts.length ? "text-white" : "text-muted-foreground")}>{parts.length ? rewardText(parts, nameOf) : t.rewards.leagueNothing}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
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
        <p className="m-0 text-[0.9375rem] text-muted-foreground">{t.points.areasNote}</p>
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

export function Enforced({ settings, rewardItems }: { settings: SeriesSettings; rewardItems: Record<string, GameItem> }) {
  const max = figure(settings.catchMax);
  const family = familyOut(settings);
  const strong = strongExample(settings);
  const finale = finaleScore(settings);
  const nameOf = (item: string) => (rewardItems[item] ? gameItemLabel(rewardItems[item]) : item);
  const rewards = settings.gymRewards.map((reward) => ({ text: rewardText(reward.parts, nameOf), reward }));
  const hasDraw = (draw: string) => settings.gymRewards.some((reward) => reward.parts.some((part) => "draw" in part && part.draw === draw));
  const wildSteps = reachOf(settings.wildShinyBase, settings.wildShinyMax, settings.wildShinyRise);
  const wildRises = settings.wildShinyRiseOn && settings.wildShinyMax > settings.wildShinyBase && settings.wildShinyRise > 0;
  const eggRises = settings.eggShinyRiseOn && settings.eggShinyMax > settings.eggShinyBase && settings.eggShinyRise > 0;
  const cap = capOf(settings, 2);
  const next = capOf(settings, 3);

  return (
    <div className="flex flex-col gap-4">
      <RunByBadges settings={settings} />
      <Card id="nuzlocke">
        <Points items={[t.nuzlocke.dead, t.nuzlocke.body, t.nuzlocke.admin, t.nuzlocke.gifts, t.nuzlocke.giftsFree(max), t.nuzlocke.party, t.nuzlocke.wipe, t.nuzlocke.nickname, t.nuzlocke.set, t.nuzlocke.prison]} />
      </Card>
      <Card
        id="captures"
        examples={
          <>
            <Example>{t.captures.example}</Example>
            <Example>{t.captures.exampleDupe}</Example>
            <Example>{t.captures.exampleLegend}</Example>
          </>
        }
      >
        <Points items={[t.captures.first, t.captures.kinds, t.captures.free, t.captures.dupe, t.captures.names, t.captures.pair, t.captures.refused]} />
      </Card>
      <Card
        id="random"
        examples={
          <>
            {family && <Example>{t.random.example(family.small.name, figure(family.small.total), family.last.name, figure(family.last.total), max)}</Example>}
          </>
        }
      >
        <Points items={[t.random.all, t.random.current, t.random.top(max), t.random.fixed, t.random.trainers, t.random.starters, t.random.never, t.random.changed]} />
        <Windows settings={settings} />
      </Card>
      <Card
        id="moves"
        examples={
          <>
            <Example>{t.moves.exampleGen}</Example>
            <Example>{t.moves.example}</Example>
          </>
        }
      >
        <Points items={[t.moves.gen, t.moves.texts, t.moves.newItems, t.moves.lists, t.moves.tms, t.moves.ohko, t.moves.metronome]} />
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
        <Points items={[t.evolutions.blocked, t.evolutions.levels, t.evolutions.eviolite, t.evolutions.superEviolite]} />
      </Card>
      <Card
        id="strong"
        examples={
          strong && (
          <>
            <Example
              figure={
                <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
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
        <Points items={[t.strong.rule(settings.strongPerTeam, figure(settings.strongFrom), max), t.strong.banned(max), t.strong.current, t.strong.arrives, t.strong.pc, t.strong.counts, t.strong.daycare, t.strong.prison, t.strong.both]} />
      </Card>
      <Card
        id="levels"
        examples={
          <>
            {cap !== null && next !== null && next > cap && <Example>{t.levels.example(2, cap, next)}</Example>}
          </>
        }
      >
        <Points items={[t.levels.rule, t.levels.lost, t.levels.freeCandies, t.levels.candies, t.levels.evolves, followsLeaders(settings.levelCaps) && t.levels.leader, t.levels.after(GYMS), t.levels.menu(GYMS), t.levels.trainers, settings.learnableMoves === "cap" ? t.levels.moves : t.levels.anyMoves]} />
        <ol className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-4 lg:grid-cols-6">
          {BADGES.slice(0, GYMS).map((badges) => (
            <li key={badges} className="flex flex-col items-center rounded-lg bg-cell px-2 py-1.5">
              <span className="text-sm text-subtle">{t.levels.gym(badges + 1)}</span>
              <span className="font-heading text-3xl leading-none text-white tabular-nums">{capOf(settings, badges)}</span>
            </li>
          ))}
        </ol>
      </Card>
      <Card
        id="shinies"
        examples={
          wildRises && (
            <>
            <Ladder title={t.shinies.ladder} base={settings.wildShinyBase} rise={settings.wildShinyRise} best={settings.wildShinyMax} />
            <Example>{t.shinies.example(wildSteps, odds(shinyRaw(settings, "wild", wildSteps)), odds(settings.wildShinyBase))}</Example>
            </>
          )
        }
      >
        <Points
          items={[t.shinies.base(odds(settings.wildShinyBase)), wildRises && t.shinies.rise(odds(settings.wildShinyMax)), t.shinies.cap(settings.shinyCap), t.shinies.met, t.shinies.keep, t.shinies.trainers]}
        />
      </Card>
      <Card
        id="eggs"
        examples={
          <>
            {eggRises && <Ladder title={t.eggs.ladder} base={settings.eggShinyBase} rise={settings.eggShinyRise} best={settings.eggShinyMax} />}
            {hasDraw("egg") && <Example>{t.eggs.example(4, figure(Math.min(windowAt(settings.windows, 4).max, settings.catchMax)))}</Example>}
          </>
        }
      >
        <Points items={[t.eggs.range, t.eggs.free, t.eggs.daycare, t.eggs.base(odds(settings.eggShinyBase)), eggRises && t.eggs.rise(odds(settings.eggShinyMax)), settings.shinyEggChain && t.eggs.chain]} />
      </Card>
      <Card
        id="rewards"
        examples={
          <>
            {hasDraw("megaStone") && <Example>{t.rewards.example}</Example>}
            {settings.leagueRewards.slice(0, FIRST_BLOCK_FIGHTS).some((parts) => parts.length > 0) && <Example>{t.rewards.leagueExample}</Example>}
          </>
        }
      >
        <Points items={rewards.length === 0 ? [t.rewards.none] : [t.rewards.rule, t.rewards.reopen, t.rewards.room, hasDraw("megaStone") && t.rewards.mega, hasDraw("megaStone") && t.rewards.missing, hasDraw("mint") && t.rewards.mint, hasDraw("tm") && t.rewards.tm]} />
        {rewards.length > 0 && (
          <dl className="m-0 max-w-160">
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
        <Banned title={t.shops.crafting} options={settings.craftingBans} />
        <Points items={[
            t.shops.found,
            settings.martBans.includes("mints") && t.shops.herbalist,
            t.shops.never,
            t.shops.can,
            t.shops.noRevive,
            t.shops.revives,
            settings.craftingBans.includes("shinyPotion") && t.shops.swappedPotion,
            settings.craftingBans.includes("ivEvItems") && t.shops.swappedIvEv,
            t.shops.masterBall,
            t.shops.tower,
            settings.craftingBans.includes("shinyPotion") && t.shops.tile,
            settings.oneCompetitiveEach && t.shops.one,
          ]} />
      </Card>
      <Card id="saving" examples={<Example>{t.saving.example}</Example>}>
        <Points items={[t.saving.save, t.saving.offline, t.saving.settings, t.saving.update, t.saving.outdated, t.saving.own, t.saving.fresh]} />
      </Card>
      <Card id="rounds" examples={<Example>{settings.submitRounds ? t.rounds.example : t.rounds.offExample}</Example>}>
        <Points
          items={
            settings.submitRounds
              ? [t.rounds.option, t.rounds.until, t.rounds.prepare, t.rounds.counts, t.rounds.none, t.rounds.locked, t.rounds.connect, t.rounds.failed]
              : [t.rounds.off]
          }
        />
      </Card>
      <Card id="credits" examples={<Example>{t.credits.example}</Example>}>
        <Points items={[settings.noCapturesAfterCredits && t.credits.noCaptures, t.credits.quiet, t.credits.submit, t.credits.early, t.credits.revive, t.credits.eggs, t.credits.again, t.credits.failed]} />
      </Card>
      <Card
        id="cup"
        examples={<Example>{settings.cupBrought < settings.cupTeam ? t.cup.example(settings.cupTeam, settings.cupBrought) : t.cup.allExample(settings.cupTeam)}</Example>}
      >
        <Points items={[t.cup.team(settings.cupTeam), settings.cupBrought < settings.cupTeam ? t.cup.brought(settings.cupBrought) : t.cup.all, t.cup.noBans]} />
      </Card>
      <Card
        id="points"
        examples={
          <>
            <Example>{t.points.winnerExample}</Example>
            <Example>{t.points.example(STRETCH.deaths, STRETCH.trainers, figure(stretchScore(settings)))}</Example>
            <Example>{t.points.expiresExample}</Example>
            <Example>{t.points.finaleExample(FINALE.deaths, FINALE.more, figure(finale.won), figure(finale.lost), figure(finale.score))}</Example>
          </>
        }
      >
        <Points items={[t.points.winner, t.points.total, t.points.rule, t.points.expires, t.points.expiresLast, settings.deathThreshold > 0 && t.points.goesOn(settings.deathThreshold)]} />
        <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
          <Score
            title={t.points.run}
            rows={[
              [t.points.stretch, settings.stretchPoints, "+"],
              [t.points.death(settings.stretchDeathsMax), settings.stretchDeath, "−"],
              [t.points.trainer, settings.storyTrainer, "+"],
              [t.points.boss, settings.miniBoss, "+"],
              [t.points.blackout, settings.blackout, "−"],
              [t.points.leagueDeath(settings.leagueDeathsMax), settings.leagueDeath, "−"],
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
              [t.points.champion, settings.cupChampion, "+"],
              [t.points.finalist, settings.cupFinalist, "+"],
              [t.points.semi, settings.cupSemifinal, "+"],
            ]}
          />
        </div>
        <Finale settings={settings} />
        <Areas />
        <Bosses types={settings.miniBosses} />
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
    <div className="flex max-w-160 flex-col gap-2">
      <h4 className="m-0 text-sm font-bold text-muted-foreground">{title}</h4>
      <ShinyLadder base={base} rise={rise} best={best} on />
    </div>
  );
}
