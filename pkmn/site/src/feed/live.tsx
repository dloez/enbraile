import { type CSSProperties, Fragment, useState, type ReactNode } from "react";
import { ChevronsRight, Play } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Dex } from "@pkmn/dex";
import { Icons } from "@pkmn/img";
import { PLAYER_FILL, PlayerBadge, playerColour } from "@/components/player-badge";
import { cn } from "@/lib/utils";
import { badgeSet } from "@/series/badge-sets";
import { dexName } from "../../shared/dex-text";
import { type BattleEnding, type ChoicePlace, type FeedKind, type FeedPost, type FeedReply, type Fight, type PcLink, REACTIONS, type Reaction, type TradeData } from "../../shared/feed";
import { locale, messages } from "../../shared/i18n";
import { gameItemLabel, MINI_SETA, mintNature } from "../../shared/items";
import { GIFT, KIND_ICON, Pixel } from "./art";
import { GameSprite, TmIcon } from "@/components/pc/bag";
import { GameIconsProvider, useGameIcons } from "@/lib/item-icons";
import { EGG_SPECIES, itemOf, megaOf, picturesOf, speciesOf } from "./dex";
import { MonImage } from "./mon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import spriteFeet from "./sprite-feet.json";

function nth(n: number): string {
  const tens = n % 100;
  return n + (tens > 10 && tens < 14 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th");
}

const t = messages({
  en: {
    fightTurns: "Fight",
    kinds: {
      capture: "Catch",
      death: "Death",
      shiny: "Shiny",
      gym: "Gym",
      mega: "Mega Stone",
      blackout: "Blackout",
      wipe: "Wipe",
      revive: "Admin",
      giftItem: "Admin",
      giftPokemon: "Admin",
      giftEgg: "Admin",
      credits: "Finish",
      tournamentPc: "Tournament",
      reset: "Restart",
      unfinished: "Game closed",
      evolution: "Evolution",
      hatch: "Hatch",
      choice: "Pick",
      trade: "Trade",
      received: "Gift",
    } satisfies Record<FeedKind, string>,
    lv: (n: number) => `Lv ${n}`,
    caught: "caught",
    caughtN: (n: number) => `${n} Pokémon`,
    lost: "lost",
    beat: "beat",
    gymN: (n: number) => `Gym ${n}`,
    foundShiny: "found a shiny",
    found: "found the",
    blackedOut: "blacked out",
    lostAll: "lost every Pokémon",
    gotBack: "got back",
    received: "received",
    finished: "beat",
    weapon: "El Arma Definitiva",
    submitted: "submitted their",
    tournamentPc: "tournament PC",
    startedOver: "started over",
    closedMid: "had the game close mid-battle",
    closedSave: "had the game close before saving",
    struckA: "had",
    struckB: "taken off their deaths",
    to: (foe: string) => `to ${foe}`,
    deathNo: (n: number) => `death ${n}`,
    notCounted: "not counted",
    by: (who: string) => `by ${who}`,
    nthShiny: (n: number, series: string) => `${nth(n)} shiny of ${series}`,
    inPc: (species: string) => `${species} is in the PC`,
    noMon: (species: string) => `no ${species} yet`,
    living: (n: number) => `${n} Pokémon`,
    against: (foes: string, map: string) => `against ${foes} on ${map}`,
    wild: (species: string) => `wild ${species}`,
    pick: "Pick a reaction",
    add: "React",
    reactionNames: {
      "🔥": "Fire",
      "👏": "Clap",
      "😂": "Laugh",
      "😭": "Cry",
      "💀": "Skull",
      "✨": "Sparkles",
    } satisfies Record<Reaction, string>,
    level: "Level",
    levels: "Levels",
    pcNo: "PC No.",
    caughtTitle: (n: number) => `Caught ${n}`,
    catches: (n: number) => `${n} catches`,
    list: (names: readonly string[]) => (names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`),
    you: "You",
    fell: (nick: string) => `${nick} fell`,
    fellSub: (species: string, foe: string) => `${species}, lost to ${foe}`,
    fellMany: (n: number) => `${n} Pokémon fell`,
    deathCount: (n: number) => `${n} deaths`,
    deathNumbers: "Deaths",
    numbers: (from: number, to: number) => `No. ${from}–${to}`,
    struckTitle: (nick: string) => `${nick}'s death struck off`,
    struckSub: "An admin took it off the death count",
    byLabel: "By",
    death: "Death",
    hatchedTitle: (species: string) => `Shiny ${species} hatched`,
    anotherEgg: "Another egg on its way",
    hatchedSub: (species: string) => `${species}, hatched from an egg`,
    shinyLabel: "Shiny",
    no: (n: number) => `No. ${n}`,
    shinyTitle: (species: string) => `Shiny ${species}`,
    badgeOf: (n: number, of: number) => `Badge ${n} of ${of}`,
    rewards: "Rewards",
    watch: "Watch the fight",
    turnCount: (n: number) => (n === 1 ? "1 turn" : `${n} turns`),
    faintedMark: "Fainted",
    koCount: (n: number) => (n === 1 ? "1 KO" : `${n} KOs`),
    blackoutTitle: "Blacked out",
    blackoutSub: "The whole party fainted",
    leagueLoss: "Lost a Pokémon League fight",
    gymLoss: (n: number) => `Lost to gym ${n}'s leader`,
    blackout: "Blackout",
    wipeTitle: "Every Pokémon lost",
    wipeSub: "No Pokémon left to play on",
    revived: (species: string, who: string) => `${species}, revived by ${who}`,
    given: (who: string) => `Given by ${who}`,
    givenMon: (species: string, who: string) => `${species}, given by ${who}`,
    egg: "An egg",
    anAdmin: "an admin",
    reasonLabel: "Reason",
    creditsSub: "The credits rolled",
    tournamentTitle: "Entered the tournament",
    runOver: "Their run is over",
    continueGame: "Continue",
    newGame: "New game",
    ticketPokemon: "Pokémon",
    resetTitle: "Started over",
    evolvedTitle: (nick: string) => `${nick} evolved`,
    evolvedMany: (n: number) => `${n} Pokémon evolved`,
    evolutions: (n: number) => `${n} evolutions`,
    evolvedSub: (from: string, to: string) => `${from} into ${to}`,
    choseTitle: (species: string) => `Chose ${species}`,
    choseSub: { starter: (others: string) => `Their starter, over ${others}`, prison: (others: string) => `From the prison, over ${others}` } satisfies Record<ChoicePlace, (others: string) => string>,
    tradedSub: (species: string, nick: string, gave: string) => `${species}, traded for ${nick} the ${gave}`,
    receivedSub: (species: string) => `${species}, a gift in the game`,
    revivedFossil: (species: string) => `${species}, revived from a fossil`,
    statTotal: "Base stats",
    statsOf: (n: number) => `${n} base stats`,
    trader: "With",
    or: (names: readonly string[]) => (names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`),
    closedMidTitle: "Game closed mid-battle",
    closedSaveTitle: "Game closed before saving",
    againstFoes: (foes: string) => `Against ${foes}`,
    standings: "Standings",
    timePlayed: "Time played",
    battleLabel: "Battle",
    wildBattle: "Wild",
    trainerBattle: "Trainer",
    endedLabel: "Ended",
    unfinishedEnding: "Unfinished",
    endingNames: { won: "Won", lost: "Lost", fled: "Fled", caught: "Caught", drawn: "Drawn", aborted: "Cut short" } satisfies Record<BattleEnding, string>,
    mint: (nature: string) => `${nature} Mint`,
    sessions: (n: number) => (n === 1 ? "1 session" : `${n} sessions`),
    fallenCount: (n: number) => `${n} fallen`,
    minutesShort: (n: number) => `${n} min`,
    hoursShort: (h: number, m: number) => (m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`),
    graveyard: "Graveyard",
    openPc: (name: string) => `${name}, open in the PC`,
    shinies: "Shinies",
    week: "This week",
    caughtShort: "caught",
    gymsShort: "gyms",
    deathsShort: "deaths",
    idle: "not played yet",
  },
  es: {
    fightTurns: "Combate",
    kinds: {
      capture: "Captura",
      death: "Muerte",
      shiny: "Shiny",
      gym: "Gimnasio",
      mega: "Megapiedra",
      blackout: "Derrota",
      wipe: "Sin Pokémon",
      revive: "Admin",
      giftItem: "Admin",
      giftPokemon: "Admin",
      giftEgg: "Admin",
      credits: "Final",
      tournamentPc: "Torneo",
      reset: "De cero",
      unfinished: "Juego cerrado",
      evolution: "Evolución",
      hatch: "Eclosión",
      choice: "Elección",
      trade: "Intercambio",
      received: "Regalo",
    },
    lv: (n: number) => `Nv ${n}`,
    caught: "capturó a",
    caughtN: (n: number) => `${n} Pokémon`,
    lost: "perdió a",
    beat: "venció al",
    gymN: (n: number) => `Gimnasio ${n}`,
    foundShiny: "encontró un shiny:",
    found: "encontró la",
    blackedOut: "se quedó sin Pokémon",
    lostAll: "perdió a todos sus Pokémon",
    gotBack: "recuperó a",
    received: "recibió",
    finished: "superó",
    weapon: "El Arma Definitiva",
    submitted: "envió su",
    tournamentPc: "PC del torneo",
    startedOver: "empezó de cero",
    closedMid: "tuvo el juego cerrado en pleno combate",
    closedSave: "tuvo el juego cerrado antes de guardar",
    struckA: "ya no suma la muerte de",
    struckB: "",
    to: (foe: string) => `ante ${foe}`,
    deathNo: (n: number) => `muerte ${n}`,
    notCounted: "no cuenta",
    by: (who: string) => `por ${who}`,
    nthShiny: (n: number, series: string) => `${n}.º shiny de ${series}`,
    inPc: (species: string) => `${species} está en el PC`,
    noMon: (species: string) => `aún sin ${species}`,
    living: (n: number) => `${n} Pokémon`,
    against: (foes: string, map: string) => `contra ${foes} en ${map}`,
    wild: (species: string) => `${species} salvaje`,
    pick: "Elige una reacción",
    add: "Reaccionar",
    reactionNames: {
      "🔥": "Fuego",
      "👏": "Aplauso",
      "😂": "Risa",
      "😭": "Llanto",
      "💀": "Calavera",
      "✨": "Destellos",
    },
    level: "Nivel",
    levels: "Niveles",
    pcNo: "N.º PC",
    caughtTitle: (n: number) => `${n} capturas`,
    catches: (n: number) => `${n} capturas`,
    list: (names: readonly string[]) => (names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} y ${names.at(-1)}`),
    you: "Tú",
    fell: (nick: string) => `Cayó ${nick}`,
    fellSub: (species: string, foe: string) => `${species}, ante ${foe}`,
    fellMany: (n: number) => `Cayeron ${n} Pokémon`,
    deathCount: (n: number) => `${n} muertes`,
    deathNumbers: "Muertes",
    numbers: (from: number, to: number) => `N.º ${from}–${to}`,
    struckTitle: (nick: string) => `La muerte de ${nick} no cuenta`,
    struckSub: "Un admin la quitó del recuento",
    byLabel: "Por",
    death: "Muerte",
    hatchedTitle: (species: string) => `Eclosionó un ${species} shiny`,
    anotherEgg: "Otro huevo en camino",
    hatchedSub: (species: string) => `${species}, salido de un huevo`,
    shinyLabel: "Shiny",
    no: (n: number) => `N.º ${n}`,
    shinyTitle: (species: string) => `${species} shiny`,
    badgeOf: (n: number, of: number) => `Medalla ${n} de ${of}`,
    rewards: "Premios",
    watch: "Ver el combate",
    turnCount: (n: number) => (n === 1 ? "1 turno" : `${n} turnos`),
    faintedMark: "Debilitado",
    koCount: (n: number) => `${n} KO`,
    blackoutTitle: "Sin Pokémon",
    blackoutSub: "Todo el equipo se debilitó",
    leagueLoss: "Perdió un combate de la Liga Pokémon",
    gymLoss: (n: number) => `Perdió contra el líder del gimnasio ${n}`,
    blackout: "Derrota",
    wipeTitle: "Todos los Pokémon perdidos",
    wipeSub: "No le quedan Pokémon con los que jugar",
    revived: (species: string, who: string) => `${species}, revivido por ${who}`,
    given: (who: string) => `Regalo de ${who}`,
    givenMon: (species: string, who: string) => `${species}, regalo de ${who}`,
    egg: "Un huevo",
    anAdmin: "un admin",
    reasonLabel: "Motivo",
    creditsSub: "Salieron los créditos",
    tournamentTitle: "Dentro del torneo",
    runOver: "Su partida ha terminado",
    continueGame: "Continuar",
    newGame: "Nueva partida",
    ticketPokemon: "Pokémon",
    resetTitle: "Empezó de cero",
    evolvedTitle: (nick: string) => `${nick} evolucionó`,
    evolvedMany: (n: number) => `Evolucionaron ${n} Pokémon`,
    evolutions: (n: number) => `${n} evoluciones`,
    evolvedSub: (from: string, to: string) => `De ${from} a ${to}`,
    choseTitle: (species: string) => `Eligió a ${species}`,
    choseSub: { starter: (others: string) => `Su inicial, antes que ${others}`, prison: (others: string) => `En la prisión, antes que ${others}` },
    tradedSub: (species: string, nick: string, gave: string) => `${species}, a cambio de ${nick}, su ${gave}`,
    receivedSub: (species: string) => `${species}, un regalo del juego`,
    revivedFossil: (species: string) => `${species}, revivido de un fósil`,
    statTotal: "Stats base",
    statsOf: (n: number) => `${n} de stats base`,
    trader: "Con",
    or: (names: readonly string[]) => (names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} o ${names.at(-1)}`),
    closedMidTitle: "Juego cerrado en pleno combate",
    closedSaveTitle: "Juego cerrado antes de guardar",
    againstFoes: (foes: string) => `Contra ${foes}`,
    standings: "Clasificación",
    timePlayed: "Tiempo jugado",
    battleLabel: "Combate",
    wildBattle: "Salvaje",
    trainerBattle: "Entrenador",
    endedLabel: "Acabó",
    unfinishedEnding: "Sin terminar",
    endingNames: { won: "Ganado", lost: "Perdido", fled: "Huida", caught: "Captura", drawn: "Empate", aborted: "Interrumpido" },
    mint: (nature: string) => `Menta ${nature}`,
    sessions: (n: number) => (n === 1 ? "1 partida" : `${n} partidas`),
    fallenCount: (n: number) => `${n} caídos`,
    minutesShort: (n: number) => `${n} min`,
    hoursShort: (h: number, m: number) => (m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`),
    graveyard: "Cementerio",
    openPc: (name: string) => `${name}, abrir en el PC`,
    shinies: "Shinies",
    week: "Esta semana",
    caughtShort: "capturas",
    gymsShort: "gimnasios",
    deathsShort: "muertes",
    idle: "aún sin jugar",
  },
});

const TINT: Record<FeedKind, string> = {
  capture: "--green",
  death: "--destructive",
  shiny: "--yellow",
  gym: "--cyan",
  mega: "--try",
  blackout: "--subtle",
  wipe: "--destructive",
  revive: "--green",
  giftItem: "--yellow",
  giftPokemon: "--yellow",
  giftEgg: "--yellow",
  credits: "--yellow",
  tournamentPc: "--yellow",
  reset: "--primary",
  unfinished: "--subtle",
  evolution: "--orange",
  hatch: "--stat-down",
  choice: "--coral",
  trade: "--player-7",
  received: "--spot-gift",
};

const INK: Record<FeedKind, string> = {
  capture: "text-green",
  death: "text-stat-up",
  shiny: "text-yellow",
  gym: "text-cyan",
  mega: "text-try",
  blackout: "text-subtle",
  wipe: "text-stat-up",
  revive: "text-green",
  giftItem: "text-yellow",
  giftPokemon: "text-yellow",
  giftEgg: "text-yellow",
  credits: "text-yellow",
  tournamentPc: "text-yellow",
  reset: "text-primary",
  unfinished: "text-warning",
  evolution: "text-orange",
  hatch: "text-stat-down",
  choice: "text-coral",
  trade: "text-player-7",
  received: "text-spot-gift",
};

const FEET: Readonly<Record<string, readonly number[]>> = spriteFeet;

const MEDIAN_GAP = Object.values(FEET)
  .map(([gap]) => gap ?? 0)
  .sort((a, b) => a - b)[Math.floor(Object.keys(FEET).length / 2)]!;

function stemOf(url: string): string {
  return url.slice(url.lastIndexOf("/") + 1).replace(/\.\w+$/, "");
}

function floats(species: string): boolean {
  const entry = speciesOf(species);
  return entry.exists && (entry.types.includes("Flying") || Object.values(entry.abilities).includes("Levitate"));
}

function itemName(name: string): string {
  if (name === MINI_SETA) return "Mini Seta";
  const nature = Dex.natures.get(mintNature(name) ?? "");
  if (nature.exists) return t.mint(dexName("natures", nature.id, nature.name));
  const item = itemOf(name);
  return dexName("items", item.id, item.exists ? item.name : name);
}

type Figure = {
  species: string;
  shiny?: boolean;
  fallback?: string;
  grey?: boolean;
  nickname?: string;
  level?: number;
  flip?: boolean;
  stranger?: boolean;
  ghost?: boolean;
  pc?: PcTarget;
};

type PcTarget = { player: string; number: string; link: PcLink };

function pcTarget(post: FeedPost, link: PcLink | null): PcTarget | undefined {
  return link ? { player: post.player.id, number: String(post.series.number), link } : undefined;
}

function PcLinkTo({ target, className, style, label, children, ...hover }: { target: PcTarget; className?: string; style?: CSSProperties; label?: string; children: ReactNode; onPointerEnter?: () => void; onPointerLeave?: () => void; onFocus?: () => void; onBlur?: () => void }) {
  return (
    <Link
      to="/players/$player/series/$number/pc"
      params={{ player: target.player, number: target.number }}
      search={{ ...(target.link.milestone === null ? {} : { snapshot: target.link.milestone }), ...(target.link.pid === null ? {} : { pid: target.link.pid }) }}
      aria-label={label}
      className={className}
      style={style}
      {...hover}
    >
      {children}
    </Link>
  );
}

function fightOf({ event }: FeedPost): Fight | null {
  return event.kind === "gym" || event.kind === "blackout" ? (event.data.fight ?? null) : null;
}

type Evolved = Omit<FeedPost["evolutions"][number], "from"> & { forms: string[] };

function evolvedOf(post: FeedPost): Evolved[] {
  const mons: Evolved[] = [];
  for (const { from, ...mon } of post.evolutions) {
    const at = mons.findIndex((held) => held.species === from && held.nickname === mon.nickname && held.personalId === mon.personalId);
    if (at === -1) mons.push({ ...mon, forms: [from] });
    else mons[at] = { ...mon, forms: [...mons[at]!.forms, from] };
  }
  return mons;
}

function figuresOf(post: FeedPost): Figure[] {
  const { event } = post;
  const fight = fightOf(post);
  if (fight?.team.length) return fight.team.map((mon, i) => ({ species: mon.species, nickname: mon.nickname, grey: mon.fainted, pc: pcTarget(post, post.team[i] ?? null) }));
  if (event.kind === "capture")
    return [{ ...event.data, link: post.link }, ...post.also].map((mon) => ({
      species: mon.species,
      nickname: mon.nickname,
      pc: pcTarget(post, mon.link),
    }));
  if (event.kind === "death") return post.fallen.map((mon) => ({ species: mon.species, nickname: mon.nickname, grey: true, pc: pcTarget(post, mon.link) }));
  if (event.kind === "shiny") return [{ species: event.data.species, nickname: post.mon?.nickname, shiny: true, pc: pcTarget(post, post.link) }];
  if (event.kind === "gym" || event.kind === "credits") return event.data.team.map((species, i) => ({ species, pc: pcTarget(post, post.team[i] ?? null) }));
  if (event.kind === "mega")
    return [
      {
        species: megaOf(event.data.stone, event.data.species),
        fallback: event.data.species,
        grey: !event.data.owned,
        stranger: !event.data.owned,
      },
    ];
  if (event.kind === "blackout" || event.kind === "wipe") return event.data.party.map((species, i) => ({ species, grey: true, pc: pcTarget(post, post.team[i] ?? null) }));
  if (event.kind === "revive" || event.kind === "hatch") return [{ species: event.data.species, nickname: event.data.nickname, pc: pcTarget(post, post.link) }];
  if (event.kind === "evolution")
    return evolvedOf(post).flatMap((mon) => [
      ...mon.forms.map((species) => ({ species, grey: true, stranger: true })),
      { species: mon.species, nickname: mon.nickname, pc: pcTarget(post, mon.link) },
    ]);
  if (event.kind === "choice")
    return event.data.options.map((species, i) =>
      i === event.data.chosen ? { species, nickname: event.data.nickname, pc: pcTarget(post, post.link) } : { species, grey: true, stranger: true },
    );
  if (event.kind === "trade")
    return [
      { ...event.data.gave, flip: true },
      { species: event.data.species, nickname: event.data.nickname, shiny: event.data.shiny, pc: pcTarget(post, post.link) },
    ];
  if (event.kind === "giftEgg") return [{ species: EGG_SPECIES, stranger: true }];
  if (event.kind === "giftPokemon" || event.kind === "received")
    return [
      {
        species: event.data.species,
        nickname: event.data.nickname,
        shiny: event.data.shiny,
        pc: pcTarget(post, post.link),
      },
    ];
  return [];
}

function nameOf(figure: Figure): string {
  if (figure.level !== undefined) return `${figure.species} · ${t.lv(figure.level)}`;
  return figure.nickname && figure.nickname !== figure.species ? `${figure.nickname} · ${figure.species}` : figure.species;
}

const SMALL_STAND = 64;

function keepInCard(label: HTMLSpanElement | null) {
  const card = label?.closest("article")?.getBoundingClientRect();
  if (!label || !card) return;
  const { width, height } = label.getBoundingClientRect();
  const stand = label.parentElement!.getBoundingClientRect();
  const snap = (px: number) => Math.round(px * devicePixelRatio) / devicePixelRatio;
  const left = Math.max(card.left + 6, Math.min(stand.left + (stand.width - width) / 2, card.right - 6 - width));
  const top = stand.height < SMALL_STAND ? stand.top - height : stand.top;
  label.style.left = `${snap(left) - stand.left}px`;
  label.style.top = `${snap(top) - stand.top}px`;
}

function Standing({ figure, size, box }: { figure: Figure; size: string; box?: CSSProperties }) {
  const [gap = MEDIAN_GAP, cx = 48] = FEET[stemOf(picturesOf(figure.species, figure.shiny ?? false)[0]!.url)] ?? [];
  const lift = floats(figure.species) ? 8 : 0;
  const [hover, setHover] = useState(false);
  const named = !figure.stranger;
  const hovers = {
    onPointerEnter: () => named && setHover(true),
    onPointerLeave: () => setHover(false),
    onFocus: () => named && setHover(true),
    onBlur: () => setHover(false),
  };
  const look = cn("relative block flex-none rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50", size);
  const inside = (
    <>
      {!figure.ghost && <span aria-hidden="true" className="absolute bottom-0 h-[9%] w-1/2 -translate-x-1/2 translate-y-1/2 rounded-[50%] bg-ink/60" style={{ left: `${((figure.flip ? 96 - cx : cx) / 96) * 100}%` }} />}
      <MonImage
        species={figure.species}
        shiny={figure.shiny}
        fallback={figure.fallback}
        alt={named ? nameOf(figure) : ""}
        className={cn("absolute inset-0 block size-full", figure.grey && "opacity-60 grayscale", figure.ghost && "brightness-0 invert")}
        style={{ transform: `translateY(${(gap / 96) * 100 - lift}%)${figure.flip ? " scaleX(-1)" : ""}` }}
      />
      {hover && (
        <span
          ref={keepInCard}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-10 rounded-md bg-ink/90 px-2 pt-0.5 pb-1 font-heading text-lg leading-none whitespace-nowrap text-white ring-1 ring-cell-hi"
        >
          {nameOf(figure)}
        </span>
      )}
    </>
  );
  if (figure.pc)
    return (
      <PcLinkTo target={figure.pc} label={t.openPc(nameOf(figure))} className={cn(look, "cursor-pointer")} style={box} {...hovers}>
        {inside}
      </PcLinkTo>
    );
  return (
    <span tabIndex={named ? 0 : undefined} className={look} style={box} {...hovers}>
      {inside}
    </span>
  );
}

function StoneIcon({ item }: { item: string }) {
  const icons = useGameIcons();
  const at = icons?.at[item];
  if (icons === undefined) return null;
  if (icons && at) return <GameSprite icons={icons} at={at} scale={3.5} />;
  const known = itemOf(item);
  if (!known.exists) return null;
  const icon = Icons.getItem(known.name);
  return (
    <span
      aria-hidden="true"
      className="block size-6 scale-[3.5] [image-rendering:pixelated]"
      style={{
        background: `url(${icon.url}) no-repeat ${icon.left}px ${icon.top}px`,
      }}
    />
  );
}

function GiftItemArt({ item, move }: { item: string; move?: string }) {
  const icons = useGameIcons();
  const at = icons?.at[item];
  if (icons === undefined) return null;
  if (move) return <TmIcon type={Dex.moves.get(move).type} className="size-20" />;
  if (icons && at) return <GameSprite icons={icons} at={at} scale={4} />;
  const known = itemOf(item);
  if (known.exists) {
    const icon = Icons.getItem(known.name);
    return (
      <span
        aria-hidden="true"
        className="block size-6 scale-[3.5] [image-rendering:pixelated]"
        style={{
          background: `url(${icon.url}) no-repeat ${icon.left}px ${icon.top}px`,
        }}
      />
    );
  }
  return <Pixel paths={GIFT} size="4rem" />;
}

const TAPE = "repeating-linear-gradient(-45deg, var(--warning) 0 14px, var(--ink) 14px 28px)";

function ClosedScreen({ battle, foe }: { battle: "wild" | "trainer"; foe: string }) {
  return (
    <span aria-hidden="true" className="absolute inset-0 overflow-hidden bg-warning-soft">
      <span className="absolute inset-0 grid place-items-center">
        {battle === "wild" ? <MonImage species={foe} alt="" className="block size-32 opacity-45 grayscale" /> : <span className="font-heading text-5xl leading-none text-warning-ink/45">{foe}</span>}
      </span>
      <span className="absolute top-[26%] -left-[10%] h-5 w-[120%] -translate-y-1/2 rotate-[-4deg] border-y-2 border-ink opacity-90" style={{ background: TAPE }} />
      <span className="absolute top-[80%] -left-[10%] h-5 w-[120%] -translate-y-1/2 rotate-[3deg] border-y-2 border-ink opacity-90" style={{ background: TAPE }} />
    </span>
  );
}

const TICKET_INK = KIND_ICON.tournamentPc.map((path) => ({ ...path, fill: "var(--ink)" }));

const TICKET_BG = "color-mix(in srgb, var(--yellow) 9%, var(--box))";

function Ticket({ post, living }: { post: FeedPost; living: number }) {
  return (
    <span aria-hidden="true" className="absolute inset-0 grid place-items-center overflow-hidden pt-8 sm:pt-4">
      <span className="relative flex h-24 w-[min(21rem,88%)] rotate-[-3deg] rounded-xl bg-yellow text-ink sm:h-32">
        <span className="relative flex min-w-0 flex-1 flex-col justify-between overflow-hidden p-3 sm:p-3.5">
          <Pixel paths={TICKET_INK} size="7rem" className="absolute -right-3 -bottom-4 opacity-15" />
          <span className="truncate text-[0.6875rem] font-extrabold tracking-[0.16em] uppercase opacity-70">
            <span className="max-sm:hidden">{t.kinds.tournamentPc} · </span>
            {post.series.name}
          </span>
          <span className="flex min-w-0 items-center gap-2">
            <PlayerBadge name={post.player.name} colour={playerColour(post.player.name)} size="cell" className="size-9 flex-none" />
            <span className="truncate font-heading text-3xl leading-none sm:text-4xl">{post.player.name}</span>
          </span>
        </span>
        <span className="relative flex w-20 flex-none flex-col items-center justify-center border-l-2 border-dashed border-ink/35 sm:w-24">
          <span className="absolute -top-2.5 -left-2.5 size-5 rounded-full" style={{ background: TICKET_BG }} />
          <span className="absolute -bottom-2.5 -left-2.5 size-5 rounded-full" style={{ background: TICKET_BG }} />
          <span className="font-heading text-4xl leading-none sm:text-5xl">{living}</span>
          <span className="text-[0.625rem] font-extrabold tracking-[0.14em] uppercase opacity-70">{t.ticketPokemon}</span>
        </span>
      </span>
    </span>
  );
}

function StartMenu() {
  return (
    <span aria-hidden="true" className="absolute inset-0 grid place-items-center pt-8 sm:pt-4">
      <span className="flex w-[min(18rem,80%)] flex-col gap-2 rounded-lg border-4 border-ink bg-foreground px-5 py-4 text-ink ring-2 ring-cell-hi">
        <span className="flex items-center gap-2.5 font-heading text-3xl leading-none line-through decoration-2 opacity-35">
          <span className="w-3.5 flex-none" />
          {t.continueGame}
        </span>
        <span className="flex items-center gap-2.5 font-heading text-3xl leading-none">
          <svg viewBox="0 0 4 6" shapeRendering="crispEdges" className="h-5 w-3.5 flex-none animate-feed-live fill-ink motion-reduce:animate-none">
            <path d="M0 0h1v6H0zM1 1h1v4H1zM2 2h1v2H2z" />
          </svg>
          {t.newGame}
        </span>
      </span>
    </span>
  );
}

type Foe = NonNullable<FeedPost["rival"]>["team"][number];

function leadOf(fight: Fight): number {
  return fight.team.reduce((best, mon, i) => {
    const held = fight.team[best]!;
    return mon.kos > held.kos || (mon.kos === held.kos && mon.turns > held.turns) ? i : best;
  }, 0);
}

function aceOf(foes: readonly Foe[], won: boolean): Foe | null {
  const finisher = won ? undefined : foes.find((mon) => mon.finisher);
  return finisher ?? foes.reduce<Foe | null>((best, mon) => (!best || mon.level >= best.level ? mon : best), null);
}

function LineUp({ post, fight, colour }: { post: FeedPost; fight: Fight; colour: string }) {
  const figures = figuresOf(post);
  const most = Math.max(1, ...fight.team.map((mon) => mon.turns));
  return (
    <span className="grid justify-center gap-1.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${figures.length}, minmax(0, 4.5rem))` }}>
      {fight.team.map((mon, i) => (
        <span key={i} className="flex min-w-0 flex-col items-center gap-1">
          <span className="sr-only">{[`${mon.nickname}: ${t.turnCount(mon.turns)}`, t.koCount(mon.kos), ...(mon.fainted ? [t.faintedMark] : [])].join(", ")}</span>
          <span className="relative w-full bg-cell pb-1">
            <span className="absolute inset-x-0 bottom-0" style={{ height: `${(mon.turns / most) * 100}%`, background: mon.fainted ? "var(--cell-hi)" : colour }} />
            <Standing figure={figures[i]!} size="aspect-square w-full" />
          </span>
          <span aria-hidden="true" className={cn("font-heading text-2xl leading-none text-white", !mon.turns && "opacity-40")}>
            {mon.turns}
          </span>
          {fight.team.some(({ kos }) => kos > 0) && (
            <span aria-hidden="true" className="flex h-2 gap-0.5">
              {Array.from({ length: mon.kos }, (_, ko) => (
                <span key={ko} className="size-1.25 bg-orange sm:size-2" />
              ))}
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

function Tag({ children, className }: { children: ReactNode; className: string }) {
  return (
    <span className={cn("absolute z-2 py-1.5", className)}>
      <span aria-hidden="true" className="absolute inset-0 -skew-x-12 bg-ink" />
      <span className="relative flex flex-col gap-0.5 font-heading leading-none text-white">{children}</span>
    </span>
  );
}

const SPEED_LINES = "repeating-linear-gradient(172deg, transparent 0 14px, currentColor 14px 20px)";

const BOLT = {
  edge: "polygon(0 0, 67.5% 0, 53.5% 45%, 63.5% 45%, 38.5% 100%, 0 100%)",
  light: "polygon(0 0, 66.5% 0, 52% 46.2%, 61.6% 46.2%, 37.4% 100%, 0 100%)",
  shade: "polygon(0 0, 63.5% 0, 48.6% 48.6%, 57.8% 48.6%, 34.6% 100%, 0 100%)",
  side: "polygon(0 0, 62.5% 0, 47% 49.8%, 56% 49.8%, 33.4% 100%, 0 100%)",
};

function Versus({ post, fight }: { post: FeedPost; fight: Fight }) {
  const won = post.event.kind === "gym";
  const foes = post.rival?.team ?? [];
  const ace = aceOf(foes, won);
  const lead = leadOf(fight);
  const best = fight.team[lead]!;
  const colour = won ? `var(--player-${playerColour(post.player.name) + 1})` : "var(--cell-hi)";
  const lineUp = <LineUp post={post} fight={fight} colour={colour} />;
  if (!ace) return <span className="block px-3 pt-12 pb-2.5">{lineUp}</span>;
  return (
    <span className="block">
      <span className="relative block h-68 overflow-hidden sm:h-72" style={{ background: `color-mix(in srgb, var(${won ? "--discord" : "--destructive"}) 28%, var(--box))` }}>
        <span aria-hidden="true" className="absolute inset-0 text-ink opacity-25" style={{ background: SPEED_LINES }} />
        <span aria-hidden="true" className="absolute inset-0 bg-ink" style={{ clipPath: BOLT.edge }} />
        <span aria-hidden="true" className="absolute inset-0 bg-yellow" style={{ clipPath: BOLT.light }} />
        <span aria-hidden="true" className="absolute inset-0 bg-ink" style={{ clipPath: BOLT.shade }} />
        <span aria-hidden="true" className="absolute inset-0" style={{ clipPath: BOLT.side, background: colour }}>
          <span className="absolute inset-0 text-white opacity-20" style={{ background: SPEED_LINES }} />
        </span>
        <span className="absolute bottom-7 -left-5 sm:bottom-1 sm:left-2">
          <Standing figure={{ ...figuresOf(post)[lead]!, flip: true }} size="size-42 sm:size-60" />
        </span>
        <span className="absolute top-9 -right-1 sm:top-1 sm:right-4">
          <Standing figure={{ species: ace.species, shiny: ace.shiny, level: ace.level }} size="size-34 sm:size-50" />
        </span>
        <span aria-hidden="true" className="pointer-events-none absolute top-[47%] left-[54%] z-1 -translate-1/2 -rotate-6 font-heading text-6xl leading-none text-white sm:text-8xl" style={{ WebkitTextStroke: "6px var(--ink)", paintOrder: "stroke fill" }}>
          VS
        </span>
        <Tag className="top-11.5 -left-2 max-w-[48%] pr-4 pl-5">
          <span className="truncate text-2xl leading-none">{best.nickname}</span>
          <span className="flex gap-2 text-base leading-none">
            {t.turnCount(best.turns)}
            {best.kos > 0 && <span className="text-orange">{t.koCount(best.kos)}</span>}
          </span>
        </Tag>
        <Tag className="-right-2 bottom-3 max-w-[72%] pr-5 pl-3">
          <span className="text-2xl leading-none first-letter:uppercase">{post.rival?.name ?? t.list(foes.map((mon) => t.wild(mon.species)))}</span>
          {foes.length > 1 && (
            <span className="flex">
              {foes.map((mon, i) => (
                <Standing key={i} figure={{ species: mon.species, shiny: mon.shiny, grey: mon.fainted, level: mon.level }} size="size-6 sm:size-10" />
              ))}
            </span>
          )}
        </Tag>
      </span>
      <span className="block bg-ink px-3 pt-3 pb-2.5">{lineUp}</span>
    </span>
  );
}

const EVOLVING = "radial-gradient(ellipse at 50% 60%, color-mix(in srgb, var(--orange) 45%, var(--box)), var(--box) 75%)";

function Evolutions({ post, mons }: { post: FeedPost; mons: Evolved[] }) {
  const n = mons.length;
  const columns = { "--narrow": `${100 / (n === 2 || n === 4 ? 2 : 3)}%`, "--wide": `${100 / (n <= 5 ? n : Math.min(5, Math.ceil(n / 2)))}%` } as CSSProperties;
  return (
    <span className="flex flex-wrap justify-center gap-y-4 px-2 pt-12 pb-3.5" style={{ ...columns, background: EVOLVING }}>
      {mons.map((mon, i) => (
        <span key={i} className="flex w-(--narrow) flex-col items-center sm:w-(--wide)">
          <span className={cn("relative block aspect-square w-full max-w-27", n <= 3 && "sm:max-w-38")}>
            {mon.forms.map((species, form) => {
              const back = mon.forms.length - 1 - form;
              return (
                <span key={species} className="absolute" style={{ inset: `${2 - back * 14}% ${28 + back * 2}% ${28 + back * 14}% ${-2 - back * 2}%`, opacity: 0.65 - back * 0.25 }}>
                  <Standing figure={{ species, stranger: true, ghost: true }} size="size-full" />
                </span>
              );
            })}
            <span className="absolute right-[3%] bottom-0 size-[82%]">
              <Standing figure={{ species: mon.species, nickname: mon.nickname, pc: pcTarget(post, mon.link) }} size="size-full" />
            </span>
          </span>
        </span>
      ))}
    </span>
  );
}

const HEAD_STEPS = 6;

function laneShape(toRight: boolean): string {
  const x = (px: number) => (toRight ? `calc(100% - ${px}px)` : `${px}px`);
  const tail = toRight ? "0" : "100%";
  const upper = Array.from({ length: HEAD_STEPS }, (_, i) => [`${x((HEAD_STEPS - i) * 8)} ${i * 8}px`, `${x((HEAD_STEPS - i - 1) * 8)} ${i * 8}px`]).flat();
  const lower = Array.from({ length: HEAD_STEPS }, (_, i) => [`${x(i * 8)} ${(HEAD_STEPS + i + 1) * 8}px`, `${x((i + 1) * 8)} ${(HEAD_STEPS + i + 1) * 8}px`]).flat();
  return `polygon(${[`${tail} 16px`, `${x(HEAD_STEPS * 8)} 16px`, ...upper, ...lower, `${x(HEAD_STEPS * 8)} 80px`, `${tail} 80px`].join(", ")})`;
}

const LANE_OUT = laneShape(true);

const LANE_IN = laneShape(false);

function statTotal(species: string): number | null {
  const entry = speciesOf(species);
  return entry.exists ? Object.values(entry.baseStats).reduce((sum, stat) => sum + stat, 0) : null;
}

function LaneName({ species, shiny, className }: { species: string; shiny?: boolean; className: string }) {
  const total = statTotal(species);
  return (
    <span className={cn("absolute inset-y-4 flex min-w-0 flex-col justify-center gap-1", className)}>
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="truncate font-heading text-2xl leading-none sm:text-4xl">{species}</span>
        {shiny && (
          <span className="grid size-5 flex-none place-items-center rounded-md bg-ink sm:size-7">
            <Pixel paths={KIND_ICON.shiny} size="70%" />
          </span>
        )}
      </span>
      {total !== null && <span className="truncate text-xs leading-none font-bold">{t.statsOf(total)}</span>}
    </span>
  );
}

function Trade({ post, trade }: { post: FeedPost; trade: TradeData }) {
  const [gave, got] = figuresOf(post);
  return (
    <span className="absolute inset-0 overflow-hidden">
      <span className="absolute top-12 right-2 left-0 h-24 bg-cell-hi text-white sm:right-44" style={{ clipPath: LANE_OUT }}>
        <LaneName species={trade.gave.species} shiny={trade.gave.shiny} className="right-12 left-24 sm:left-56" />
      </span>
      <span className="absolute right-0 bottom-2 left-2 h-24 text-ink sm:left-16" style={{ clipPath: LANE_IN, background: `var(--player-${playerColour(post.player.name) + 1})` }}>
        <LaneName species={trade.species} shiny={trade.shiny} className="right-26 left-13 sm:right-52" />
      </span>
      <span className="absolute bottom-29 left-1 sm:left-24">
        <Standing figure={gave!} size="size-22 sm:size-28" />
      </span>
      <span className="absolute right-0 bottom-7 sm:right-8">
        <Standing figure={got!} size="size-26 sm:size-42" />
      </span>
    </span>
  );
}

function Scene({ post }: { post: FeedPost }) {
  const figures = figuresOf(post);
  const { event } = post;
  if (event.kind === "unfinished") return <ClosedScreen battle={event.data.battle} foe={event.data.foes[0]!} />;
  if (event.kind === "tournamentPc") return <Ticket post={post} living={event.data.living} />;
  if (event.kind === "reset") return <StartMenu />;
  if (event.kind === "trade") return <Trade post={post} trade={event.data} />;
  const fight = fightOf(post);
  if (fight && fight.team.length > 0) return <Versus post={post} fight={fight} />;
  const evolved = evolvedOf(post);
  if (evolved.length > 1) return <Evolutions post={post} mons={evolved} />;
  const many = figures.length > 1;
  const size = many ? "aspect-square" : "size-36 sm:size-40";
  const between = event.kind === "evolution" ? 3 : 0.5;
  const box = many ? { width: `min(${figures.length <= 4 ? 8 : 6.5}rem, calc((100% - ${(figures.length - 1) * between}rem) / ${figures.length}))` } : undefined;
  if (figures.length > 0)
    return (
      <span className="absolute inset-x-3 bottom-3 flex items-end justify-center gap-2">
        {figures.map((figure, i) => (
          <Fragment key={i}>
            {event.kind === "evolution" && i > 0 && <ChevronsRight aria-hidden="true" className="size-8 flex-none self-center text-orange" />}
            <Standing figure={figure} size={size} box={box} />
          </Fragment>
        ))}
        {(event.kind === "hatch" || (event.kind === "shiny" && event.data.hatched)) && (
          <span className="relative flex-none" style={box}>
            <Standing figure={{ species: EGG_SPECIES, stranger: true }} size={size} />
            {event.data.another && (
              <span className="absolute top-[52%] left-[58%] grid size-7 place-items-center rounded-lg bg-ink/80">
                <Pixel paths={GIFT} size="1.125rem" />
              </span>
            )}
          </span>
        )}
        {event.kind === "mega" && (
          <span className="grid size-16 flex-none place-items-center self-center sm:size-20">
            <GameIconsProvider game={post.series.gameId}>
              <StoneIcon item={event.data.stone} />
            </GameIconsProvider>
          </span>
        )}
      </span>
    );
  if (event.kind === "giftItem") {
    return (
      <span className="absolute inset-0 grid place-items-center">
        <GameIconsProvider game={post.series.gameId}>
          <GiftItemArt item={event.data.item} move={post.item?.moveNameEn} />
        </GameIconsProvider>
      </span>
    );
  }
  return (
    <span className="absolute inset-x-3 bottom-3 flex justify-center">
      <span className="relative block size-20 sm:size-22">
        <span aria-hidden="true" className="absolute bottom-0 left-1/2 h-[12%] w-[90%] -translate-x-1/2 translate-y-1/2 rounded-[50%] bg-ink/60" />
        <Pixel paths={KIND_ICON[event.kind]} size="100%" className="absolute inset-0 translate-y-[8.333%]" />
      </span>
    </span>
  );
}

type Fact = { label: string; value: string; ink?: string; plain?: boolean };

type Content = {
  title: string;
  sub: string;
  facts: Fact[];
  where: string;
  badge: string | null;
};

function range(values: readonly number[]): string {
  const low = Math.min(...values);
  const high = Math.max(...values);
  return low === high ? String(low) : `${low}–${high}`;
}

function contentOf(post: FeedPost): Content {
  const { event } = post;
  const none = { facts: [], where: "", badge: null };
  if (event.kind === "capture") {
    const mons = [event.data, ...post.also];
    const pcs = mons.flatMap((mon) => (mon.pc === null ? [] : [mon.pc]));
    if (mons.length === 1)
      return {
        title: event.data.nickname,
        sub: event.data.species,
        where: event.data.map,
        badge: null,
        facts: [{ label: t.level, value: String(event.data.level) }, ...(pcs.length ? [{ label: t.pcNo, value: range(pcs) }] : [])],
      };
    return {
      title: t.caughtTitle(mons.length),
      sub: t.list(mons.map((mon) => mon.species)),
      where: [...new Set(mons.map((mon) => mon.map))].join(" · "),
      badge: null,
      facts: [{ label: t.levels, value: range(mons.map((mon) => mon.level)) }, ...(pcs.length ? [{ label: t.pcNo, value: range(pcs) }] : [])],
    };
  }
  if (event.kind === "death") {
    const d = event.data;
    if (post.correction)
      return {
        ...none,
        title: t.struckTitle(d.nickname),
        sub: t.struckSub,
        where: d.map,
        facts: post.admin ? [{ label: t.byLabel, value: post.admin }] : [],
      };
    if (post.fallen.length > 1) {
      const counted = post.fallen.filter((mon) => !mon.uncounted).length;
      const left = post.fallen.filter((mon) => mon.uncounted).map((mon) => mon.nickname);
      return {
        ...none,
        title: t.fellMany(post.fallen.length),
        sub: t.fellSub(t.list(post.fallen.map((mon) => mon.species)), d.foe),
        where: d.map,
        facts: [
          { label: t.levels, value: range(post.fallen.map((mon) => mon.level)) },
          ...(post.nth !== null ? [{ label: counted > 1 ? t.deathNumbers : t.death, value: counted > 1 ? t.numbers(post.nth - counted + 1, post.nth) : t.no(post.nth), ink: "text-stat-up" }] : []),
          ...(left.length ? [{ label: t.notCounted, value: t.list(left) }] : []),
        ],
      };
    }
    return {
      title: t.fell(d.nickname),
      sub: t.fellSub(d.species, d.foe),
      where: d.map,
      badge: null,
      facts: [{ label: t.level, value: String(d.level) }, post.nth !== null ? { label: t.death, value: t.no(post.nth), ink: "text-stat-up" } : { label: t.death, value: t.notCounted }],
    };
  }
  if (event.kind === "shiny") {
    const number = post.nth !== null ? [{ label: t.shinyLabel, value: t.no(post.nth), ink: "text-yellow" }] : [];
    if (event.data.hatched) return { ...none, title: t.hatchedTitle(event.data.species), sub: event.data.another ? t.anotherEgg : "", where: event.data.map, facts: number };
    if (post.mon && post.admin) {
      const who = post.admin !== "?" ? post.admin : t.anAdmin;
      return {
        ...none,
        title: post.mon.nickname,
        sub: t.givenMon(event.data.species, who),
        facts: [{ label: t.level, value: String(post.mon.level) }, ...number, ...(post.reason ? [{ label: t.reasonLabel, value: post.reason, plain: true }] : [])],
      };
    }
    if (post.mon)
      return {
        ...none,
        title: post.mon.nickname,
        sub: event.data.species,
        where: event.data.map,
        facts: [{ label: t.level, value: String(post.mon.level) }, ...(post.mon.pc !== null ? [{ label: t.pcNo, value: String(post.mon.pc) }] : []), ...number],
      };
    return { ...none, title: t.shinyTitle(event.data.species), sub: "", where: event.data.map, facts: number };
  }

  if (event.kind === "gym") {
    const set = badgeSet(post.series.game);
    const badge = set && event.data.badge <= set.gyms ? `${set.dir}/${event.data.badge}.png` : null;
    return {
      title: t.gymN(event.data.badge),
      sub: set ? t.badgeOf(event.data.badge, set.gyms) : "",
      where: "",
      badge,
      facts: [
        ...(event.data.fight ? [{ label: t.fightTurns, value: t.turnCount(event.data.fight.turns) }] : []),
        ...(event.data.rewards.length ? [{ label: t.rewards, value: event.data.rewards.map(itemName).join(" · ") }] : []),
      ],
    };
  }
  if (event.kind === "mega") {
    const species = event.data.species;
    return {
      ...none,
      title: itemName(event.data.stone),
      sub: event.data.owned ? t.inPc(species) : t.noMon(species),
      where: event.data.map,
    };
  }
  if (event.kind === "evolution") {
    const mons = evolvedOf(post);
    const levels = range(mons.map((mon) => mon.level));
    const [only] = mons;
    return {
      ...none,
      title: mons.length > 1 ? t.evolvedMany(mons.length) : t.evolvedTitle(event.data.nickname),
      sub: mons.length > 1 ? t.list(mons.map((mon) => mon.species)) : t.evolvedSub(only!.forms[0]!, only!.species),
      where: [...new Set(post.evolutions.map((mon) => mon.map))].join(" · "),
      facts: [{ label: levels.includes("–") ? t.levels : t.level, value: levels }],
    };
  }
  if (event.kind === "hatch")
    return {
      ...none,
      title: event.data.nickname,
      sub: [t.hatchedSub(event.data.species), ...(event.data.another ? [t.anotherEgg] : [])].join(" · "),
      where: event.data.map,
      facts: [{ label: t.level, value: String(event.data.level) }],
    };
  if (event.kind === "received")
    return {
      ...none,
      title: event.data.nickname,
      sub: event.data.fossil ? t.revivedFossil(event.data.species) : t.receivedSub(event.data.species),
      where: event.data.map,
      facts: [{ label: t.level, value: String(event.data.level) }],
    };
  if (event.kind === "choice") {
    const others = event.data.options.filter((_, i) => i !== event.data.chosen);
    const chosen = event.data.options[event.data.chosen] ?? "";
    return {
      ...none,
      title: event.data.nickname !== chosen ? `${event.data.nickname} · ${chosen}` : t.choseTitle(chosen),
      sub: t.choseSub[event.data.place](t.or(others)),
      where: event.data.map,
      facts: [{ label: t.level, value: String(event.data.level) }],
    };
  }
  if (event.kind === "trade") {
    const { gave, trader } = event.data;
    const before = statTotal(gave.species);
    const after = statTotal(event.data.species);
    const change = before === null || after === null ? null : after - before;
    return {
      ...none,
      title: event.data.nickname,
      sub: t.tradedSub(event.data.shiny ? t.shinyTitle(event.data.species) : event.data.species, gave.nickname, gave.species),
      where: event.data.map,
      facts: [
        { label: t.level, value: String(event.data.level) },
        ...(change === null ? [] : [{ label: t.statTotal, value: change > 0 ? `+${change}` : change < 0 ? `−${-change}` : "=", ink: change > 0 ? "text-green" : change < 0 ? "text-stat-up" : undefined }]),
        ...(post.nth !== null ? [{ label: t.shinyLabel, value: t.no(post.nth), ink: "text-yellow" }] : []),
        ...(trader ? [{ label: t.trader, value: trader }] : []),
      ],
    };
  }
  if (event.kind === "blackout")
    return {
      ...none,
      title: t.blackoutTitle,
      sub: event.data.league ? t.leagueLoss : event.data.gym ? t.gymLoss(event.data.gym) : t.blackoutSub,
      where: event.data.where,
      facts: [
        ...(event.data.fight ? [{ label: t.fightTurns, value: t.turnCount(event.data.fight.turns) }] : []),
        ...(post.nth !== null ? [{ label: t.blackout, value: t.no(post.nth) }] : []),
      ],
    };
  if (event.kind === "wipe")
    return {
      ...none,
      title: t.wipeTitle,
      sub: t.wipeSub,
      where: event.data.map,
    };
  const who = post.admin && post.admin !== "?" ? post.admin : t.anAdmin;
  const why = post.reason ? [{ label: t.reasonLabel, value: post.reason, plain: true }] : [];
  if (event.kind === "revive")
    return {
      ...none,
      title: event.data.nickname,
      sub: t.revived(event.data.species, who),
      facts: [{ label: t.level, value: String(event.data.level) }, ...why],
    };
  if (event.kind === "giftItem") {
    const shown = post.item ? gameItemLabel(post.item) : event.data.name;
    return {
      ...none,
      title: event.data.count > 1 ? `${shown} ×${event.data.count}` : shown,
      sub: t.given(who),
      facts: why,
    };
  }
  if (event.kind === "giftEgg") return { ...none, title: t.egg, sub: t.given(who), facts: why };
  if (event.kind === "giftPokemon")
    return {
      ...none,
      title: event.data.nickname,
      sub: t.givenMon(event.data.species, who),
      facts: [{ label: t.level, value: String(event.data.level) }, ...why],
    };
  if (event.kind === "credits") return { ...none, title: t.weapon, sub: t.creditsSub };
  if (event.kind === "tournamentPc")
    return {
      ...none,
      title: t.tournamentTitle,
      sub: t.runOver,
    };
  if (event.kind === "reset") return { ...none, title: t.resetTitle, sub: "" };
  if (event.kind === "unfinished") {
    const foes = event.data.foes.map((foe) => (event.data.battle === "wild" ? t.wild(foe) : foe)).join(" & ");
    return {
      ...none,
      title: event.data.ended ? t.closedSaveTitle : t.closedMidTitle,
      sub: t.againstFoes(foes),
      where: event.data.map,
      facts: [
        { label: t.battleLabel, value: event.data.battle === "wild" ? t.wildBattle : t.trainerBattle },
        { label: t.endedLabel, value: event.data.ended ? t.endingNames[event.data.ended] : t.unfinishedEnding },
      ],
    };
  }
  return { ...none, title: "", sub: "" };
}

function Reactions({ post, onReact }: { post: FeedPost; onReact: (glyph: Reaction | null) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative flex flex-wrap items-center gap-1">
      {post.reactions.map((r) => (
        <ReactionChip key={r.glyph} reaction={r} mine={post.mine === r.glyph} onReact={onReact} />
      ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={t.add}
            className="grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground outline-none hover:bg-cell hover:text-white focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M8.5 14.5c1.8 2 5.2 2 7 0M9 9.5h.01M15 9.5h.01" />
            </svg>
          </button>
        </PopoverTrigger>
        <PopoverContent side="right" align="center" sideOffset={6} aria-label={t.pick} className="flex w-auto flex-row gap-0.5 rounded-full border-0 bg-ink p-1 shadow-none ring-1 ring-cell-hi">
          {REACTIONS.map((glyph) => (
            <button
              key={glyph}
              type="button"
              aria-label={t.reactionNames[glyph]}
              aria-pressed={post.mine === glyph}
              onClick={() => {
                setOpen(false);
                onReact(post.mine === glyph ? null : glyph);
              }}
              className={cn("size-9 cursor-pointer rounded-full text-xl outline-none hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50", post.mine === glyph && "bg-cell")}
            >
              {glyph}
            </button>
          ))}
        </PopoverContent>
      </Popover>
    </span>
  );
}

function ReactionChip({ reaction, mine, onReact }: { reaction: FeedPost["reactions"][number]; mine: boolean; onReact: (glyph: Reaction | null) => void }) {
  const [hover, setHover] = useState(false);
  const names = [...(mine ? [t.you] : []), ...reaction.names.flatMap((name) => (name === null ? [] : [name]))];
  return (
    <span className="relative" onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
      <button
        type="button"
        aria-pressed={mine}
        aria-label={`${t.reactionNames[reaction.glyph]}: ${t.list(names)}`}
        onClick={() => onReact(mine ? null : reaction.glyph)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        className={cn(
          "h-8 cursor-pointer rounded-full px-2.5 text-sm font-extrabold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          mine ? "bg-primary/15 text-primary ring-1 ring-primary" : "bg-cell/60 text-foreground hover:bg-cell",
        )}
      >
        <span aria-hidden="true">{reaction.glyph}</span> {reaction.count}
      </button>
      {hover && names.length > 0 && (
        <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 w-max max-w-60 -translate-x-1/2 rounded-md bg-ink px-2.5 py-1 text-center text-xs font-bold text-white ring-1 ring-cell-hi">
          {t.list(names)}
        </span>
      )}
    </span>
  );
}

export function LiveItem({ post, time, series, onReact }: { post: FeedPost; time: string; series: boolean; onReact: (glyph: Reaction | null) => void }) {
  const { title, sub, facts, where, badge } = contentOf(post);
  const kind = post.event.kind;
  const evolved = evolvedOf(post).length;
  const many = kind === "capture" && post.also.length > 0;
  const place = [where, series ? post.series.name : ""].filter(Boolean).join(" · ");
  return (
    <li className="flex">
      <article className="flex w-full flex-col overflow-hidden rounded-2xl bg-card">
        <div
          className={cn("relative", kind === "unfinished" ? "h-28 sm:h-32" : kind === "trade" ? "h-60" : fightOf(post)?.team.length || evolved > 1 ? "" : "h-40 sm:h-48")}
          style={{
            background: kind === "blackout" || kind === "unfinished" ? "var(--box)" : kind === "tournamentPc" ? TICKET_BG : `color-mix(in srgb, var(${TINT[kind]}) 9%, var(--box))`,
          }}
        >
          <Scene post={post} />
          <span className={cn("absolute top-3 left-3 flex h-6 items-center gap-1.5 rounded-full bg-ink/65 px-2.5 text-[0.6875rem] font-extrabold tracking-[0.12em] uppercase", INK[kind])}>
            <span aria-hidden="true" className="size-1.75 rounded-[2px] bg-current" />
            {many ? t.catches(post.also.length + 1) : post.fallen.length > 1 ? t.deathCount(post.fallen.length) : evolved > 1 ? t.evolutions(evolved) : t.kinds[kind]}
          </span>
          <time dateTime={post.at} className="absolute top-3 right-3 flex h-6 items-center rounded-full bg-ink/65 px-2.5 text-xs font-bold text-foreground tabular-nums">
            {time}
          </time>
        </div>
        <div className="flex flex-col gap-2 px-4 pt-3 pb-3">
          <Link
            to="/players/$player/series/$number"
            params={{
              player: post.player.id,
              number: String(post.series.number),
            }}
            className="flex min-w-0 items-center gap-2 no-underline"
          >
            <PlayerBadge name={post.player.name} colour={playerColour(post.player.name)} size="cell" className="size-6.5" />
            <span className="font-heading text-xl leading-none text-white hover:text-primary">{post.player.name}</span>
            {place && <span className="min-w-0 truncate text-xs font-semibold text-muted-foreground">· {place}</span>}
          </Link>
          <div className="flex flex-col gap-0.5">
            <span className="flex items-center gap-1.5">
              <span className="font-heading text-3xl leading-[0.95] text-white">{title}</span>
              {badge && <img src={badge} alt="" draggable={false} className="block size-6.5 flex-none object-contain" />}
            </span>
            {sub && <span className="text-sm font-semibold text-subtle">{sub}</span>}
          </div>
          {facts.length > 0 && (
            <div className="flex flex-wrap gap-x-4.5 gap-y-1">
              {facts.map((fact) => (
                <span key={fact.label} className="inline-flex items-baseline gap-1.5">
                  <span className="text-[0.6875rem] font-extrabold tracking-[0.08em] text-muted-foreground uppercase">{fact.label}</span>
                  <span className={cn(fact.plain ? "text-sm font-semibold" : "font-heading text-xl leading-none", fact.ink ?? "text-white")}>{fact.value}</span>
                </span>
              ))}
            </div>
          )}
          {!post.correction && (
            <div className="flex items-center gap-2 border-t border-cell pt-2">
              <Reactions post={post} onReact={onReact} />
              {post.replay && (
                <a
                  href={post.replay}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-auto inline-flex h-8 flex-none items-center gap-1.5 rounded-lg bg-accent px-3 text-sm font-bold text-white no-underline hover:bg-cell-hi"
                >
                  <Play aria-hidden="true" className="size-3.5 fill-current" />
                  {t.watch}
                </a>
              )}
            </div>
          )}
        </div>
      </article>
    </li>
  );
}

function Note({ title, aside, asideInk = "text-muted-foreground", children }: { title: string; aside?: string; asideInk?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-card px-5 py-4.5">
      <span className="flex items-baseline justify-between gap-2">
        <h2 className="m-0 font-heading text-3xl leading-none font-normal text-white">{title}</h2>
        {aside && <span className={cn("text-xs font-bold", asideInk)}>{aside}</span>}
      </span>
      {children}
    </section>
  );
}

const DAY_MS = 86_400_000;

function startOfDay(at: Date): number {
  return new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime();
}

function span(ms: number): string {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return t.minutesShort(minutes);
  return t.hoursShort(Math.floor(minutes / 60), minutes % 60);
}

function TimePlayed({ reply }: { reply: FeedReply }) {
  const today = startOfDay(new Date());
  const days = Array.from({ length: 7 }, (_, i) => today - (6 - i) * DAY_MS);
  const rows = new Map<string, { name: string; total: number; sessions: number; byDay: number[] }>();
  for (const session of reply.board.played) {
    const start = new Date(session.start);
    const length = new Date(session.end).getTime() - start.getTime();
    const row = rows.get(session.player.id) ?? {
      name: session.player.name,
      total: 0,
      sessions: 0,
      byDay: days.map(() => 0),
    };
    row.total += length;
    row.sessions++;
    const day = days.indexOf(startOfDay(start));
    if (day !== -1) row.byDay[day]! += length;
    rows.set(session.player.id, row);
  }
  const sorted = [...rows.values()].sort((a, b) => b.total - a.total);
  if (sorted.length === 0) return null;
  const most = Math.max(1, ...sorted.flatMap((row) => row.byDay));
  return (
    <Note title={t.timePlayed} aside={t.week}>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {sorted.map((row) => (
          <li key={row.name} className="flex items-end gap-3">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-heading text-xl leading-none text-white">{row.name}</span>
              <span className="text-xs font-bold text-muted-foreground tabular-nums">
                {span(row.total)} · {t.sessions(row.sessions)}
              </span>
            </span>
            <span aria-hidden="true" className="flex h-9 flex-none items-end gap-0.75">
              {row.byDay.map((ms, i) => (
                <span
                  key={i}
                  className={cn("w-2.5 rounded-[2px]", ms ? PLAYER_FILL[playerColour(row.name)] : "bg-border")}
                  style={{
                    height: ms ? `${Math.max(16, (ms / most) * 100)}%` : "3px",
                  }}
                />
              ))}
            </span>
          </li>
        ))}
      </ul>
      <span aria-hidden="true" className="flex justify-end gap-0.75 text-[0.625rem] font-extrabold text-muted-foreground">
        {days.map((day) => (
          <span key={day} className="w-2.5 text-center">
            {new Date(day).toLocaleDateString(locale, { weekday: "narrow" })}
          </span>
        ))}
      </span>
    </Note>
  );
}

export function Notes({ reply }: { reply: FeedReply }) {
  const { deaths, fallen } = reply.board;
  return (
    <div className="flex flex-col gap-5">
      <TimePlayed reply={reply} />
      {deaths.length > 0 && (
        <Note title={t.graveyard} aside={t.fallenCount(fallen)} asideInk="text-stat-up">
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {deaths.map((death) => (
              <li key={death.key}>
                <PcLinkTo
                  target={{ player: death.player.id, number: String(death.series), link: death.link }}
                  className="group -mx-1.5 flex items-center gap-2.5 rounded-lg px-1.5 no-underline outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <MonImage species={death.species} alt={death.species} className="block size-12 flex-none opacity-60 grayscale" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-heading text-xl leading-none text-white group-hover:text-primary">{death.nickname}</span>
                    <span className="truncate text-xs font-semibold text-muted-foreground">
                      {death.species} · {t.lv(death.level)} · {death.map}
                    </span>
                  </span>
                  <span title={death.player.name} aria-label={death.player.name} className={cn("size-2.5 flex-none rounded-[3px]", PLAYER_FILL[playerColour(death.player.name)])} />
                </PcLinkTo>
              </li>
            ))}
          </ul>
        </Note>
      )}
    </div>
  );
}
