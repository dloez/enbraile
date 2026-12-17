import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Dex } from "@pkmn/dex";
import { Icons } from "@pkmn/img";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { MiniSeta, Mint } from "@/components/pc/bag";
import { cn } from "@/lib/utils";
import { dexName, typeLabel } from "../../shared/dex-text";
import { actionOf, REACTIONS, type BattleEnding, type CaptureData, type FeedKind, type FeedPost, type Reaction } from "../../shared/feed";
import { messages } from "../../shared/i18n";
import { type GameItem, gameItemLabel, MINI_SETA, mintNature } from "../../shared/items";
import { BadgeArt, Backdrop, GIFT, Halo, KIND_ICON, Kicker, MegaGlow, Pixel, sceneShadow, type FeedScene } from "./art";
import { itemOf, megaOf, speciesOf } from "./dex";
import { MonImage } from "./mon";

function ordinalEn(n: number): string {
  const tens = n % 100;
  return n + (tens > 10 && tens < 14 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th");
}

const t = messages({
  en: {
    kinds: { capture: "Capture", death: "Death", shiny: "Shiny", gym: "Gym", mega: "Mega Stone", blackout: "Blackout", wipe: "Wipe", revive: "Revive", giftItem: "Gift", giftPokemon: "Gift", credits: "Finish", tournamentPc: "Tournament", reset: "New start", unfinished: "Game closed" } satisfies Record<FeedKind, string>,
    caught: (species: string) => `caught a ${species}`,
    caughtMany: (n: number) => `caught ${n} Pokémon`,
    lost: (species: string) => `lost a ${species}`,
    foundShiny: "found a shiny",
    beat: (badge: number) => `beat Gym ${badge}`,
    gotStone: "got a Mega Stone",
    blackedOut: "blacked out",
    wipedOut: "lost every Pokémon",
    revivedVerb: (species: string) => `got ${species} back`,
    givenItem: (item: string) => `was given ${item}`,
    givenPokemon: (species: string) => `was given a ${species}`,
    submittedPc: "submitted their PC for the tournament",
    finishedRun: "beat El Arma Definitiva",
    finishKick: "The credits",
    finishTitle: (name: string) => `${name} finishes El Arma Definitiva`,
    weapon: "El Arma Definitiva",
    startedOver: "started over",
    resetKick: "New start",
    resetTitle: (name: string) => `${name} starts from zero`,
    resetSub: "They reset their progress: the run before this no longer counts.",
    newCatch: "New catch",
    newCatches: (n: number) => `${n} new catches`,
    level: "Level",
    metAt: "Met at",
    pc: "PC",
    pcNo: (n: number) => `No. ${n}`,
    inMemory: "In memory",
    lv: (n: number) => `Lv ${n}`,
    fellTo: "Fell to",
    where: "Where",
    deaths: (name: string) => `${name}'s deaths`,
    notCounted: "Not counted",
    notCountedKick: "Death not counted",
    changedBy: "Changed by",
    adminChange: "Admin change",
    uncountedVerb: (species: string) => `had the loss of a ${species} taken off their deaths`,
    shinyKick: "Shiny!",
    shinyAlt: (species: string) => `Shiny ${species}`,
    nthShiny: (n: number) => `${ordinalEn(n)} shiny`,
    badge: (n: number) => `Badge ${n}`,
    cleared: (n: number) => `Gym ${n} cleared`,
    reward: "Reward",
    miniSeta: "Mini Seta",
    mint: (nature: string) => `${nature} Mint`,
    team: "The team",
    stoneKick: "Mega Stone",
    lets: (species: string) => `Lets ${species} Mega Evolve`,
    noneYet: (name: string, species: string) => `${name} has no ${species} yet`,
    foundOn: "Found on",
    inPc: "In the PC",
    notCaught: "Not caught",
    mega: (species: string) => `Mega ${species}`,
    blackoutKick: "Blackout",
    whitedOut: (name: string) => `${name} whited out!`,
    blackouts: "Blackouts",
    nthBlackout: (n: number) => `${ordinalEn(n)} of the run`,
    fainted: (species: string) => `${species}, fainted`,
    wipeKick: "Every Pokémon fallen",
    allFallen: (name: string) => `${name} has no Pokémon left`,
    wipeCase: "The case",
    adminReviews: "An admin reviews it",
    reviveKick: "Revived by an admin",
    revivedBy: "Revived by",
    giftKick: "Given by an admin",
    givenBy: "Given by",
    gift: "The gift",
    sentTo: "Went to",
    toParty: "The party",
    tournamentKick: "The tournament",
    tournamentReady: (name: string) => `${name} is ready for the tournament`,
    living: (n: number) => `${n} Pokémon`,
    submission: "Submission",
    nthSubmission: (n: number) => ordinalEn(n),
    closed: { fighting: "had their game close mid-battle", ended: "had their game close before it saved" },
    closedKick: { fighting: "Closed mid-battle", ended: "Closed before saving" },
    closedTitle: (name: string) => `${name}'s game closed`,
    closedCause: "A crash or a power cut looks the same.",
    against: "Against",
    wild: (species: string) => `Wild ${species}`,
    theBattle: "The battle",
    neverEnded: "Never ended",
    endings: { won: "Won", lost: "Lost", fled: "Ended in a getaway", caught: "Ended in a capture", drawn: "Drawn", aborted: "Cut short" } satisfies Record<BattleEnding, string>,
    alsoCaught: "Also caught",
    more: (n: number) => `+${n} more`,
    less: "Show less",
    reactionNames: { "🔥": "Fire", "👏": "Clap", "😂": "Laugh", "😭": "Cry", "💀": "Skull", "✨": "Sparkles" } satisfies Record<Reaction, string>,
    pick: "Pick a reaction",
    add: "Add a reaction",
    first: "Be the first to react",
    you: "You",
    others: (n: number) => (n === 1 ? "1 other" : `${n} others`),
    and: "and",
  },
  es: {
    kinds: { capture: "Captura", death: "Muerte", shiny: "Shiny", gym: "Gimnasio", mega: "Megapiedra", blackout: "Derrota", wipe: "Sin Pokémon", revive: "Reanimación", giftItem: "Regalo", giftPokemon: "Regalo", credits: "Final", tournamentPc: "Torneo", reset: "De cero", unfinished: "Juego cerrado" },
    caught: (species: string) => `capturó a ${species}`,
    caughtMany: (n: number) => `capturó ${n} Pokémon`,
    lost: (species: string) => `perdió a ${species}`,
    foundShiny: "encontró un shiny",
    beat: (badge: number) => `venció al Gimnasio ${badge}`,
    gotStone: "consiguió una Megapiedra",
    blackedOut: "se quedó sin Pokémon",
    wipedOut: "perdió a todos sus Pokémon",
    revivedVerb: (species: string) => `recuperó a ${species}`,
    givenItem: (item: string) => `recibió ${item}`,
    givenPokemon: (species: string) => `recibió a ${species}`,
    submittedPc: "envió su PC para el torneo",
    finishedRun: "superó El Arma Definitiva",
    finishKick: "Los créditos",
    finishTitle: (name: string) => `${name} termina El Arma Definitiva`,
    weapon: "El Arma Definitiva",
    startedOver: "ha empezado de cero",
    resetKick: "Empieza de cero",
    resetTitle: (name: string) => `${name} empieza de cero`,
    resetSub: "Ha reiniciado su progreso: la partida anterior ya no cuenta.",
    newCatch: "Nueva captura",
    newCatches: (n: number) => `${n} capturas nuevas`,
    level: "Nivel",
    metAt: "Capturado en",
    pc: "PC",
    pcNo: (n: number) => `N.º ${n}`,
    inMemory: "En memoria",
    lv: (n: number) => `Nv ${n}`,
    fellTo: "Cayó ante",
    where: "Dónde",
    deaths: (name: string) => `Muertes de ${name}`,
    notCounted: "No cuenta",
    notCountedKick: "Muerte que no cuenta",
    changedBy: "Cambiado por",
    adminChange: "Cambio de admin",
    uncountedVerb: (species: string) => `ya no suma entre sus muertes la de ${species}`,
    shinyKick: "¡Shiny!",
    shinyAlt: (species: string) => `${species} shiny`,
    nthShiny: (n: number) => `${n}.º shiny`,
    badge: (n: number) => `Medalla ${n}`,
    cleared: (n: number) => `Gimnasio ${n} superado`,
    reward: "Premio",
    miniSeta: "Mini Seta",
    mint: (nature: string) => `Menta ${nature}`,
    team: "El equipo",
    stoneKick: "Megapiedra",
    lets: (species: string) => `Permite megaevolucionar a ${species}`,
    noneYet: (name: string, species: string) => `${name} aún no tiene ${species}`,
    foundOn: "Encontrada en",
    inPc: "En el PC",
    notCaught: "Sin capturar",
    mega: (species: string) => `Mega-${species}`,
    blackoutKick: "Derrota",
    whitedOut: (name: string) => `¡${name} se quedó sin Pokémon!`,
    blackouts: "Derrotas",
    nthBlackout: (n: number) => `${n}.ª de la partida`,
    fainted: (species: string) => `${species}, debilitado`,
    wipeKick: "Todos han caído",
    allFallen: (name: string) => `A ${name} no le queda ningún Pokémon`,
    wipeCase: "El caso",
    adminReviews: "Lo revisa un admin",
    reviveKick: "Reanimado por un admin",
    revivedBy: "Reanimado por",
    giftKick: "Regalo de un admin",
    givenBy: "Lo da",
    gift: "El regalo",
    sentTo: "Va a",
    toParty: "El equipo",
    tournamentKick: "El torneo",
    tournamentReady: (name: string) => `El PC de ${name} está listo para el torneo`,
    living: (n: number) => `${n} Pokémon`,
    submission: "Envío",
    nthSubmission: (n: number) => `${n}.º`,
    closed: { fighting: "estaba en un combate cuando se cerró su juego", ended: "acababa de combatir cuando se cerró su juego, sin guardar" },
    closedKick: { fighting: "Cerrado en pleno combate", ended: "Cerrado antes de guardar" },
    closedTitle: (name: string) => `Se cerró el juego de ${name}`,
    closedCause: "Un fallo del juego o un corte de luz se ven igual.",
    against: "Contra",
    wild: (species: string) => `${species} salvaje`,
    theBattle: "El combate",
    neverEnded: "No terminó",
    endings: { won: "Ganado", lost: "Perdido", fled: "Acabó en huida", caught: "Acabó en captura", drawn: "Empatado", aborted: "Interrumpido" },
    alsoCaught: "También capturó",
    more: (n: number) => `+${n} más`,
    less: "Ver menos",
    reactionNames: { "🔥": "Fuego", "👏": "Aplauso", "😂": "Risa", "😭": "Llanto", "💀": "Calavera", "✨": "Destellos" },
    pick: "Elige una reacción",
    add: "Añadir una reacción",
    first: "Sé el primero en reaccionar",
    you: "Tú",
    others: (n: number) => (n === 1 ? "1 más" : `${n} más`),
    and: "y",
  },
});

const LOOK: Record<FeedKind, { rim: string; ink: string; kick: string; scene: FeedScene }> = {
  capture: { rim: "border-border", ink: "text-green", kick: "bg-green", scene: "day" },
  death: { rim: "border-feed-death-rim", ink: "text-stat-up", kick: "bg-destructive", scene: "grave" },
  shiny: { rim: "border-trophy-rim", ink: "text-yellow", kick: "bg-yellow", scene: "dusk" },
  gym: { rim: "border-feed-gym-rim", ink: "text-cyan", kick: "bg-cyan", scene: "gym" },
  mega: { rim: "border-feed-mega-rim", ink: "text-try", kick: "bg-try", scene: "mega" },
  blackout: { rim: "border-border", ink: "text-subtle", kick: "bg-subtle", scene: "black" },
  wipe: { rim: "border-feed-death-rim", ink: "text-stat-up", kick: "bg-destructive", scene: "black" },
  revive: { rim: "border-border", ink: "text-green", kick: "bg-green", scene: "day" },
  giftItem: { rim: "border-trophy-rim", ink: "text-yellow", kick: "bg-yellow", scene: "day" },
  giftPokemon: { rim: "border-trophy-rim", ink: "text-yellow", kick: "bg-yellow", scene: "day" },
  credits: { rim: "border-trophy-rim", ink: "text-yellow", kick: "bg-yellow", scene: "dusk" },
  tournamentPc: { rim: "border-trophy-rim", ink: "text-yellow", kick: "bg-yellow", scene: "dusk" },
  reset: { rim: "border-border", ink: "text-primary", kick: "bg-primary", scene: "day" },
  unfinished: { rim: "border-border", ink: "text-subtle", kick: "bg-subtle", scene: "black" },
};

function mintOf(name: string): string | null {
  const nature = Dex.natures.get(mintNature(name) ?? "");
  return nature.exists ? t.mint(dexName("natures", nature.id, nature.name)) : null;
}

function itemName(name: string): string {
  if (name === MINI_SETA) return t.miniSeta;
  const item = itemOf(name);
  return mintOf(name) ?? dexName("items", item.id, item.exists ? item.name : name);
}

function hasItemArt(name: string): boolean {
  return name === MINI_SETA || mintOf(name) !== null || itemOf(name).exists;
}

function givenText(item: GameItem | null, { name, count }: { name: string; count: number }): string {
  const shown = item ? gameItemLabel(item) : name;
  return count > 1 ? `${shown} ×${count}` : shown;
}

function ItemSprite({ name, label = itemName(name) }: { name: string; label?: string }) {
  if (name === MINI_SETA)
    return (
      <span role="img" aria-label={t.miniSeta} title={t.miniSeta} className="grid size-11 place-items-center">
        <MiniSeta className="size-9" />
      </span>
    );
  const mint = mintOf(name);
  if (mint)
    return (
      <span role="img" aria-label={mint} title={mint} className="grid size-11 place-items-center">
        <Mint className="size-9" />
      </span>
    );
  const item = itemOf(name);
  if (!item.exists) return null;
  const icon = Icons.getItem(item.name);
  return (
    <span role="img" aria-label={label} title={label} className="grid size-11 place-items-center">
      <span aria-hidden="true" className="block size-6 scale-[1.8] [image-rendering:pixelated]" style={{ background: `url(${icon.url}) no-repeat ${icon.left}px ${icon.top}px` }} />
    </span>
  );
}

function typesOf(species: string): string[] {
  const entry = speciesOf(species);
  return entry.exists ? [...entry.types] : [];
}

function Box({ label, line = "border-feed-panel-edge", children }: { label: string; line?: string; children: ReactNode }) {
  return (
    <span className={cn("flex flex-col gap-0.5 rounded-xl border-3 bg-feed-panel px-3 pt-2 pb-2.25 text-left", line)}>
      <span className="font-heading text-lg leading-none text-feed-panel-sub">{label}</span>
      {children}
    </span>
  );
}

function BoxText({ className, children }: { className?: string; children: ReactNode }) {
  return <span className={cn("font-heading text-2xl leading-[0.95] whitespace-nowrap text-white", className)}>{children}</span>;
}

function Lifted({ species, shiny, alt, imgClass, children }: { species: string; shiny?: boolean; alt: string; imgClass?: string; children?: ReactNode }) {
  return (
    <span className="relative size-37.5 sm:size-47.5">
      {children}
      <span aria-hidden="true" className="absolute inset-x-[14%] bottom-[6%] h-[12%] rounded-[50%] bg-edge" />
      <MonImage species={species} shiny={shiny} alt={alt} className={cn("relative block size-full", imgClass)} />
    </span>
  );
}

function TeamBox({ team }: { team: readonly string[] }) {
  return (
    <Box label={t.team}>
      <span className="flex gap-0.5">
        {team.map((species, i) => (
          <MonImage key={i} species={species} alt={species} className="block size-9 sm:size-11" />
        ))}
      </span>
    </Box>
  );
}

function Banner({ post }: { post: FeedPost }) {
  const { event } = post;
  const look = LOOK[event.kind];
  const name = post.player.name;
  let visual: ReactNode = null;
  let kicker = "";
  let title = "";
  let sub = "";
  let types: string[] = [];
  let boxes: ReactNode = null;
  let sparks: string | undefined;
  if (event.kind === "capture") {
    const d = event.data;
    visual = <Lifted species={d.species} alt={d.species} />;
    kicker = post.also.length ? t.newCatches(post.also.length + 1) : t.newCatch;
    title = d.nickname;
    sub = d.species;
    types = typesOf(d.species);
    boxes = (
      <>
        <Box label={t.level}>
          <BoxText>{d.level}</BoxText>
        </Box>
        <Box label={t.metAt}>
          <BoxText>{d.map}</BoxText>
        </Box>
        {d.pc !== null && (
          <Box label={t.pc}>
            <BoxText>{t.pcNo(d.pc)}</BoxText>
          </Box>
        )}
      </>
    );
  } else if (event.kind === "death") {
    const d = event.data;
    visual = <Lifted species={d.species} alt={d.species} imgClass="opacity-55 grayscale brightness-125" />;
    kicker = post.correction ? t.notCountedKick : t.inMemory;
    title = d.nickname;
    sub = `${d.species} · ${t.lv(d.level)}`;
    boxes = (
      <>
        <Box label={t.fellTo}>
          <BoxText>{d.foe}</BoxText>
        </Box>
        <Box label={t.where}>
          <BoxText>{d.map}</BoxText>
        </Box>
        {post.nth !== null && (
          <Box label={t.deaths(name)} line="border-feed-death-rim">
            <BoxText className="text-stat-up">{post.nth}</BoxText>
          </Box>
        )}
        {post.uncounted && !post.correction && (
          <Box label={t.deaths(name)}>
            <BoxText className="text-muted-foreground">{t.notCounted}</BoxText>
          </Box>
        )}
        {post.correction && (
          <Box label={t.changedBy}>
            <BoxText>{post.correction.by}</BoxText>
          </Box>
        )}
      </>
    );
  } else if (event.kind === "shiny") {
    const d = event.data;
    visual = (
      <Lifted species={d.species} shiny alt={t.shinyAlt(d.species)}>
        <Halo />
      </Lifted>
    );
    kicker = t.shinyKick;
    title = d.species;
    boxes = (
      <>
        <Box label={t.metAt}>
          <BoxText>{d.map}</BoxText>
        </Box>
        {post.nth !== null && (
          <Box label={post.series.name} line="border-trophy-rim">
            <BoxText className="text-yellow">{t.nthShiny(post.nth)}</BoxText>
          </Box>
        )}
      </>
    );
  } else if (event.kind === "gym") {
    const d = event.data;
    visual = <BadgeArt className="size-27.5 animate-feed-bob sm:size-35" />;
    kicker = t.badge(d.badge);
    title = t.cleared(d.badge);
    boxes = (
      <>
        {d.rewards.length > 0 && (
          <Box label={t.reward}>
            <span className="flex flex-wrap gap-1.5">
              {d.rewards.map((reward, i) =>
                hasItemArt(reward) ? <ItemSprite key={i} name={reward} /> : <BoxText key={i}>{itemName(reward)}</BoxText>,
              )}
            </span>
          </Box>
        )}
        {d.team.length > 0 && (
          <TeamBox team={d.team} />
        )}
      </>
    );
  } else if (event.kind === "mega") {
    const d = event.data;
    const stone = itemOf(d.stone);
    const icon = stone.exists ? Icons.getItem(stone.name) : null;
    visual = (
      <span className="relative grid size-45 place-items-center sm:size-55">
        {d.owned && <MegaGlow className="absolute inset-0 size-full animate-feed-glow" />}
        <MonImage
          species={megaOf(d.stone, d.species)}
          fallback={d.species}
          alt={t.mega(d.species)}
          className={cn("relative block size-30 sm:size-37.5", d.owned ? "[filter:drop-shadow(2px_0_0_var(--feed-mega-edge))_drop-shadow(-2px_0_0_var(--feed-mega-edge))_drop-shadow(0_2px_0_var(--feed-mega-edge))_drop-shadow(0_-2px_0_var(--feed-mega-edge))]" : "grayscale brightness-[0.55]")}
        />
        {icon && (
          <span role="img" aria-label={itemName(d.stone)} className="absolute top-0 left-0 z-2 grid size-14 animate-[feed-bob_0.7s_steps(2)_infinite_alternate] place-items-center sm:size-16">
            <span aria-hidden="true" className="block size-6 scale-[2.4] [image-rendering:pixelated]" style={{ background: `url(${icon.url}) no-repeat ${icon.left}px ${icon.top}px` }} />
          </span>
        )}
      </span>
    );
    kicker = t.stoneKick;
    title = itemName(d.stone);
    sub = d.owned ? t.lets(d.species) : t.noneYet(name, d.species);
    sparks = d.owned ? "var(--try)" : undefined;
    boxes = (
      <>
        <Box label={t.foundOn}>
          <BoxText>{d.map}</BoxText>
        </Box>
        <Box label={d.species}>
          <BoxText className={d.owned ? "text-green" : "text-muted-foreground"}>{d.owned ? t.inPc : t.notCaught}</BoxText>
        </Box>
      </>
    );
  } else if (event.kind === "wipe") {
    const d = event.data;
    visual = (
      <span className="grid grid-cols-3 gap-1">
        {d.party.map((species, i) => (
          <MonImage key={i} species={species} alt={t.fainted(species)} className="block size-14 opacity-55 grayscale brightness-125 sm:size-17" />
        ))}
      </span>
    );
    kicker = t.wipeKick;
    title = t.allFallen(name);
    boxes = (
      <>
        <Box label={t.where}>
          <BoxText>{d.map}</BoxText>
        </Box>
        <Box label={t.wipeCase} line="border-feed-death-rim">
          <BoxText>{t.adminReviews}</BoxText>
        </Box>
      </>
    );
  } else if (event.kind === "revive") {
    const d = event.data;
    visual = <Lifted species={d.species} alt={d.species} />;
    kicker = t.reviveKick;
    title = d.nickname;
    sub = `${d.species} · ${t.lv(d.level)}`;
    types = typesOf(d.species);
    boxes = (
      <Box label={t.revivedBy}>
        <BoxText>{post.admin ?? "?"}</BoxText>
      </Box>
    );
  } else if (event.kind === "giftItem") {
    const d = event.data;
    visual = (
      <span className="relative grid size-37.5 place-items-center sm:size-47.5">
        <Pixel paths={GIFT} className="size-27.5 animate-feed-bob sm:size-35" />
      </span>
    );
    kicker = t.giftKick;
    title = givenText(post.item, d);
    boxes = (
      <>
        <Box label={t.givenBy}>
          <BoxText>{post.admin ?? "?"}</BoxText>
        </Box>
        {hasItemArt(d.item) && (
          <Box label={t.gift}>
            <ItemSprite name={d.item} label={title} />
          </Box>
        )}
      </>
    );
  } else if (event.kind === "giftPokemon") {
    const d = event.data;
    visual = (
      <Lifted species={d.species} shiny={d.shiny} alt={d.shiny ? t.shinyAlt(d.species) : d.species}>
        {d.shiny && <Halo />}
      </Lifted>
    );
    kicker = t.giftKick;
    title = d.nickname;
    sub = `${d.species} · ${t.lv(d.level)}`;
    types = typesOf(d.species);
    boxes = (
      <>
        <Box label={t.givenBy}>
          <BoxText>{post.admin ?? "?"}</BoxText>
        </Box>
        <Box label={t.sentTo}>
          <BoxText>{d.pc ? t.inPc : t.toParty}</BoxText>
        </Box>
      </>
    );
  } else if (event.kind === "credits") {
    const { team } = event.data;
    visual = <img src="/badges/z/arma-definitiva.png" alt={t.weapon} className="size-37.5 animate-feed-bob object-contain [image-rendering:pixelated] sm:size-47.5" />;
    kicker = t.finishKick;
    title = t.finishTitle(name);
    sparks = "var(--yellow)";
    boxes = team.length > 0 && <TeamBox team={team} />;
  } else if (event.kind === "tournamentPc") {
    visual = (
      <span className="relative grid size-37.5 place-items-center sm:size-47.5">
        <Pixel paths={KIND_ICON.tournamentPc} className="size-27.5 animate-feed-bob sm:size-35" />
      </span>
    );
    kicker = t.tournamentKick;
    title = t.tournamentReady(name);
    boxes = (
      <>
        <Box label={t.inPc}>
          <BoxText>{t.living(event.data.living)}</BoxText>
        </Box>
        {post.nth !== null && (
          <Box label={t.submission}>
            <BoxText>{t.nthSubmission(post.nth)}</BoxText>
          </Box>
        )}
      </>
    );
  } else if (event.kind === "reset") {
    visual = (
      <span className="relative grid size-37.5 place-items-center sm:size-47.5">
        <Pixel paths={KIND_ICON.reset} className="size-27.5 animate-feed-bob sm:size-35" />
      </span>
    );
    kicker = t.resetKick;
    title = t.resetTitle(name);
    sub = t.resetSub;
  } else if (event.kind === "unfinished") {
    const d = event.data;
    visual = (
      <span className="relative grid size-37.5 place-items-center sm:size-47.5">
        <Pixel paths={KIND_ICON.unfinished} className="size-27.5 sm:size-35" />
      </span>
    );
    kicker = d.ended ? t.closedKick.ended : t.closedKick.fighting;
    title = t.closedTitle(name);
    sub = t.closedCause;
    boxes = (
      <>
        <Box label={t.against}>
          {d.foes.map((foe, i) => (
            <BoxText key={i}>{d.battle === "wild" ? t.wild(foe) : foe}</BoxText>
          ))}
        </Box>
        <Box label={t.where}>
          <BoxText>{d.map}</BoxText>
        </Box>
        <Box label={t.theBattle}>
          <BoxText>{d.ended ? t.endings[d.ended] : t.neverEnded}</BoxText>
        </Box>
      </>
    );
  } else {
    const d = event.data;
    const ball = Icons.getItem("Poke Ball");
    visual = (
      <span className="flex flex-col items-center gap-2.5">
        <span className="grid grid-cols-3 gap-1">
          {d.party.map((species, i) => (
            <MonImage
              key={i}
              species={species}
              alt={t.fainted(species)}
              className="block size-14 sm:size-17"
              style={{ animation: `feed-faint 6s steps(1) ${i * 0.45}s infinite` }}
            />
          ))}
        </span>
        <span aria-hidden="true" className="flex gap-1 rounded-full bg-feed-panel px-2 py-1">
          {d.party.map((_, i) => (
            <span key={i} className="grid size-6.5 place-items-center" style={{ animation: `feed-ballfaint 6s steps(1) ${i * 0.45}s infinite` }}>
              <span className="block size-6 [image-rendering:pixelated]" style={{ background: `url(${ball.url}) no-repeat ${ball.left}px ${ball.top}px` }} />
            </span>
          ))}
        </span>
      </span>
    );
    kicker = t.blackoutKick;
    title = t.whitedOut(name);
    boxes = (
      <>
        <Box label={t.where}>
          <BoxText>{d.where}</BoxText>
        </Box>
        {post.nth !== null && (
          <Box label={t.blackouts}>
            <BoxText>{t.nthBlackout(post.nth)}</BoxText>
          </Box>
        )}
      </>
    );
  }
  return (
    <div className="relative mx-3 overflow-hidden rounded-2xl border-4 border-cell bg-ink sm:mx-4.5">
      <Backdrop scene={look.scene} sparks={sparks} />
      <div className="relative flex flex-col flex-wrap items-center gap-3 px-3.5 py-4.5 sm:min-h-62.5 sm:flex-row sm:gap-7 sm:px-7 sm:py-5.5">
        <div className="flex flex-none items-end justify-center gap-2.5 sm:w-57.5">{visual}</div>
        <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center sm:items-start sm:text-left">
          <Kicker className={look.kick}>{kicker}</Kicker>
          <span className="font-heading text-5xl leading-[0.85] text-white sm:text-6xl" style={{ textShadow: sceneShadow(look.scene) }}>
            {title}
          </span>
          {(sub || types.length > 0) && (
            <span className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 sm:justify-start">
              {sub && <span className="text-base font-extrabold text-white [text-shadow:0_2px_0_var(--ink)]">{sub}</span>}
              {types.map((type) => (
                <span key={type} className="rounded-md border-2 border-ink px-2.25 pb-px font-heading text-lg leading-[1.15] text-white" style={{ background: `var(--type-${type.toLowerCase()})` }}>
                  {typeLabel(type)}
                </span>
              ))}
            </span>
          )}
          <span className="mt-1 flex flex-wrap justify-center gap-2 sm:justify-start">{boxes}</span>
        </div>
      </div>
    </div>
  );
}

function AlsoCaught({ also }: { also: CaptureData[] }) {
  const [open, setOpen] = useState(false);
  const shown = open ? also : also.slice(0, 3);
  return (
    <div className="mx-3 mt-3 flex flex-col gap-1 rounded-[14px] bg-box px-3 pt-2.5 pb-2 sm:mx-4.5">
      <span className="px-1 pb-0.5 font-heading text-xl leading-none text-muted-foreground">{t.alsoCaught}</span>
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
        {shown.map((mon, i) => (
          <li key={i} className="flex min-h-12 items-center gap-2.5 px-1">
            <MonImage species={mon.species} alt={mon.species} className="block size-12 flex-none" />
            <span className="flex min-w-0 flex-1 flex-col leading-[1.15]">
              <span className="truncate font-heading text-2xl text-white">{mon.nickname}</span>
              <span className="truncate text-[0.8125rem] font-bold text-muted-foreground">
                {mon.species} · {mon.map}
              </span>
            </span>
            <span className="flex-none font-heading text-2xl text-subtle">{t.lv(mon.level)}</span>
          </li>
        ))}
      </ul>
      {also.length > 3 && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="h-11 cursor-pointer self-start rounded-[10px] px-3 pb-0.5 font-heading text-2xl text-primary outline-none hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {open ? t.less : t.more(also.length - 3)}
        </button>
      )}
    </div>
  );
}

function whoLine(post: FeedPost): string {
  const total = post.reactions.reduce((sum, r) => sum + r.count, 0);
  const others = total - (post.mine ? 1 : 0);
  const names = post.by.slice(0, Math.min(post.mine ? 1 : 2, others));
  const rest = others - names.length;
  const head = [...(post.mine ? [t.you] : []), ...names].join(", ");
  return rest > 0 ? `${head} ${t.and} ${t.others(rest)}` : head;
}

function Reactions({ post, onReact }: { post: FeedPost; onReact: (glyph: Reaction | null) => void }) {
  const [picking, setPicking] = useState(false);
  const total = post.reactions.reduce((sum, r) => sum + r.count, 0);
  const pick = (glyph: Reaction) => {
    setPicking(false);
    onReact(post.mine === glyph ? null : glyph);
  };
  return (
    <div className="relative flex flex-wrap items-center gap-2 p-3.5 sm:px-4.5 sm:py-4">
      {picking && (
        <span
          role="group"
          aria-label={t.pick}
          className="absolute bottom-full left-2.5 z-5 -mb-1 flex items-center gap-0.5 rounded-full border-3 border-cell-hi bg-ink p-1 shadow-[0_6px_0_var(--edge)] sm:left-3.5"
        >
          {REACTIONS.map((glyph) => (
            <button
              key={glyph}
              type="button"
              aria-label={t.reactionNames[glyph]}
              aria-pressed={post.mine === glyph}
              onClick={() => pick(glyph)}
              className={cn(
                "feed-chip size-12 flex-none cursor-pointer rounded-full text-[1.625rem] leading-none outline-none hover:-translate-y-0.75 hover:bg-cell focus-visible:ring-3 focus-visible:ring-ring/50",
                post.mine === glyph && "bg-cell",
              )}
            >
              {glyph}
            </button>
          ))}
        </span>
      )}
      {post.reactions.map((r) => (
        <button
          key={r.glyph}
          type="button"
          aria-pressed={post.mine === r.glyph}
          aria-label={`${t.reactionNames[r.glyph]}, ${r.count}`}
          onClick={() => pick(r.glyph)}
          className={cn(
            "feed-chip flex h-11 cursor-pointer items-center gap-2 rounded-full border-3 px-3.5 font-heading text-2xl outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50",
            post.mine === r.glyph ? "border-primary bg-primary/16 text-white" : "border-border bg-box text-subtle",
          )}
        >
          <span aria-hidden="true" className="font-sans text-xl leading-none">
            {r.glyph}
          </span>
          {r.count}
        </button>
      ))}
      <button
        type="button"
        aria-label={t.add}
        aria-expanded={picking}
        onClick={() => setPicking(!picking)}
        className={cn(
          "feed-chip grid size-11 flex-none cursor-pointer place-items-center rounded-full border-3 border-dashed border-cell-hi text-subtle outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50",
          picking && "bg-cell",
        )}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="12" r="8" />
          <path d="M7.5 14c.9 1.1 2 1.6 3.5 1.6s2.6-.5 3.5-1.6M8.5 9.5v.5M13.5 9.5v.5M20 3v5M17.5 5.5h5" />
        </svg>
      </button>
      {total > 0 ? (
        <span className="min-w-0 flex-[1_1_10rem] truncate text-right text-sm font-bold text-muted-foreground">{whoLine(post)}</span>
      ) : (
        <span className="text-sm font-bold text-muted-foreground">{t.first}</span>
      )}
    </div>
  );
}

function verbOf(post: FeedPost): string {
  const { event } = post;
  if (post.correction && event.kind === "death") return t.uncountedVerb(event.data.species);
  if (event.kind === "capture") return post.also.length ? t.caughtMany(post.also.length + 1) : t.caught(event.data.species);
  if (event.kind === "death") return t.lost(event.data.species);
  if (event.kind === "shiny") return t.foundShiny;
  if (event.kind === "gym") return t.beat(event.data.badge);
  if (event.kind === "mega") return t.gotStone;
  if (event.kind === "wipe") return t.wipedOut;
  if (event.kind === "revive") return t.revivedVerb(event.data.species);
  if (event.kind === "giftItem") return t.givenItem(givenText(post.item, event.data));
  if (event.kind === "giftPokemon") return t.givenPokemon(event.data.species);
  if (event.kind === "credits") return t.finishedRun;
  if (event.kind === "tournamentPc") return t.submittedPc;
  if (event.kind === "reset") return t.startedOver;
  if (event.kind === "unfinished") return event.data.ended ? t.closed.ended : t.closed.fighting;
  return t.blackedOut;
}

export function Post({ post, when, onReact }: { post: FeedPost; when: string; onReact: (glyph: Reaction | null) => void }) {
  const look = LOOK[post.event.kind];
  return (
    <article className={cn("flex flex-col overflow-hidden rounded-[20px] border-3 bg-card", look.rim, post.correction && "pb-3.5 sm:pb-4")}>
      <div className="flex items-center gap-3 px-3.5 py-3 sm:px-4.5 sm:py-3.5">
        <PlayerBadge name={post.player.name} colour={playerColour(post.player.name)} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="m-0 flex flex-wrap items-baseline gap-x-2">
            <Link
              to="/players/$player/series/$number"
              params={{ player: post.player.id, number: String(post.series.number) }}
              className="font-heading text-3xl leading-none text-white no-underline hover:text-primary"
            >
              {post.player.name}
            </Link>
            <span className="text-base font-bold text-subtle">{verbOf(post)}</span>
          </p>
          <p className="m-0 flex flex-wrap items-center gap-x-2 text-sm font-bold text-muted-foreground">
            <span className={cn("flex items-center gap-1.5", look.ink)}>
              <Pixel paths={KIND_ICON[post.event.kind]} size={14} />
              {post.correction || actionOf(post.event) !== null ? t.adminChange : t.kinds[post.event.kind]}
            </span>
            <span aria-hidden="true">·</span>
            <span>{post.series.name}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={post.at}>{when}</time>
          </p>
        </div>
      </div>
      <Banner post={post} />
      {post.also.length > 0 && <AlsoCaught also={post.also} />}
      {!post.correction && <Reactions post={post} onReact={onReact} />}
    </article>
  );
}

