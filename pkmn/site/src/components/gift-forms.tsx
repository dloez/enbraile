import { useEffect, useRef, useState, type ReactNode } from "react";
import { Dex } from "@pkmn/dex";
import { knownSpriteOfName } from "@/analysis/sprite";
import { ComboField } from "@/components/combo-field";
import { Segmented } from "@/components/controls";
import { GameItemIcon, TmIcon } from "@/components/pc/bag";
import { MonSprite } from "@/components/pc/mon-sprite";
import { CategoryTag, TypeTag } from "@/components/pc/summary";
import { SelectField } from "@/components/select-field";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { GameIconsProvider } from "@/lib/item-icons";
import { cn } from "@/lib/utils";
import { dexName } from "../../shared/dex-text";
import { type GameEntry, gameEntryLabel, type GameForm } from "../../shared/game-dex";
import { messages } from "../../shared/i18n";
import { gameItemLabel } from "../../shared/items";
import { type ActionGift, GAME_NATURES, type GameActionInput, GIFT_COUNT_MAX, GIFT_DRAW_KINDS, type GiftCatalogue, giftCatalogue, type GiftDraw, giftDraw, type GiftDrawKind, LEVEL_MAX, MOVES_MAX } from "../../shared/sync";

const t = messages({
  en: {
    random: "Random gift",
    drawKind: "What to draw",
    kinds: { pokemon: "Pokémon", item: "Item ball", tm: "TM" } satisfies Record<GiftDrawKind, string>,
    draw: "Draw",
    again: "Draw again",
    send: "Send",
    sendDrawn: "Send the drawn gift",
    unsaid: "Write a reason first",
    drawnAt: (badges: number) => `Drawn for ${badges === 1 ? "1 badge" : `${badges} badges`}`,
    randomNote: {
      pokemon: "From the base stat totals the player's badges open, as a wild Pokémon is. The game decides the rest.",
      item: "What an item ball can hold, a TM about one time in four. A TM is always one the player lacks.",
      tm: "A TM the player lacks, with a move none of theirs teaches. If they find that number first, the game puts the move on another.",
    } satisfies Record<GiftDrawKind, string>,
    power: "Pow",
    accuracy: "Acc",
    item: "Give an item",
    pokemon: "Give a Pokémon",
    egg: "Give an egg",
    anEgg: "Egg",
    eggNote: "Drawn by the game as a gym's egg is, in the range of the player's badges and never of a family they have had, unless they lost it. Nobody sees what is inside until it hatches.",
    give: "Give",
    itemField: "Item",
    pickItem: "Pick an item",
    count: "How many",
    pickSpecies: "Pick a Pokémon",
    form: "Form",
    plain: "Plain form",
    nthForm: (n: number) => `Form ${n}`,
    level: "Level",
    nature: "Nature",
    anyNature: "Nature: left to the game",
    ability: "Ability",
    anyAbility: "Ability: left to the game",
    move: (n: number) => `Move ${n}`,
    anyMove: (n: number) => `Move ${n}: none picked`,
    shininess: "Shiny or not",
    anyShiny: "Shiny: left to the game",
    shiny: "Shiny",
    notShiny: "Not shiny",
    note: "What you leave blank the game makes as for any gift. With any move picked, it knows only those you pick. A form the game ties to an item or a move comes with it, in place of the fourth move if you picked four; a Mega form keeps its own ability.",
    noItems: "The site holds no item list for this game. Upload its zip again, or press Re-read items on its card in Games.",
    noDex: "The site holds no Pokémon list for this game. Upload its zip again, or press Re-read items on its card in Games.",
    lv: (n: number) => `Lv ${n}`,
  },
  es: {
    random: "Regalo aleatorio",
    drawKind: "Qué sortear",
    kinds: { pokemon: "Pokémon", item: "Objeto del suelo", tm: "MT" },
    draw: "Sortear",
    again: "Sortear otra vez",
    send: "Enviar",
    sendDrawn: "Enviar el regalo sorteado",
    unsaid: "Escribe antes el motivo",
    drawnAt: (badges: number) => `Sorteado para ${badges === 1 ? "1 medalla" : `${badges} medallas`}`,
    randomNote: {
      pokemon: "De las estadísticas base que abren las medallas del jugador, como un Pokémon salvaje. El resto lo decide el juego.",
      item: "Lo que puede haber en una ball del suelo, una MT una de cada cuatro veces. La MT es siempre una que no tiene.",
      tm: "Una MT que el jugador no tiene, con un movimiento que no enseña ninguna de las suyas. Si encuentra antes ese número, el juego pone el movimiento en otra.",
    },
    power: "Pot",
    accuracy: "Prec",
    item: "Dar un objeto",
    pokemon: "Dar un Pokémon",
    egg: "Dar un huevo",
    anEgg: "Huevo",
    eggNote: "Lo sortea el juego como el huevo de un gimnasio, en el rango de las medallas del jugador y nunca de una familia que ya haya tenido, salvo si la perdió. Nadie ve qué lleva dentro hasta que eclosiona.",
    give: "Dar",
    itemField: "Objeto",
    pickItem: "Elige un objeto",
    count: "Cuántos",
    pickSpecies: "Elige un Pokémon",
    form: "Forma",
    plain: "Forma normal",
    nthForm: (n: number) => `Forma ${n}`,
    level: "Nivel",
    nature: "Naturaleza",
    anyNature: "Naturaleza: la decide el juego",
    ability: "Habilidad",
    anyAbility: "Habilidad: la decide el juego",
    move: (n: number) => `Movimiento ${n}`,
    anyMove: (n: number) => `Movimiento ${n}: sin elegir`,
    shininess: "Shiny o no",
    anyShiny: "Shiny: lo decide el juego",
    shiny: "Shiny",
    notShiny: "No shiny",
    note: "Lo que dejes sin elegir lo pone el juego, como en cualquier regalo. Si eliges algún movimiento, solo conocerá los que elijas. Una forma que el juego liga a un objeto o a un movimiento llega con él, en lugar del cuarto movimiento si elegiste cuatro; una forma Mega conserva su propia habilidad.",
    noItems: "El sitio no tiene la lista de objetos de este juego. Vuelve a subir su zip o pulsa Releer objetos en su tarjeta de Juegos.",
    noDex: "El sitio no tiene la lista de Pokémon de este juego. Vuelve a subir su zip o pulsa Releer objetos en su tarjeta de Juegos.",
    lv: (n: number) => `Nv ${n}`,
  },
});

type Gift = Exclude<GameActionInput, { kind: "revive" }> extends infer G ? (G extends unknown ? Omit<G, "reason"> : never) : never;

type Nature = (typeof GAME_NATURES)[number];

type Give = (gift: Gift) => Promise<boolean>;

const SHININESS = { shiny: true, plain: false } as const;

const boxClass = "flex flex-col gap-2.5 rounded-xl border-2 border-cell bg-box p-3 sm:p-3.5";

const numberClass =
  "h-12 w-24 rounded-[10px] border-3 border-border bg-ink px-3 text-right text-[0.9375rem] font-bold text-foreground tabular-nums outline-none focus:border-primary focus:ring-3 focus:ring-ring/50 aria-invalid:border-destructive";

function natureLabel(nature: Nature): string {
  const found = Dex.natures.get(nature);
  return dexName("natures", found.id, found.name);
}

function formLabel(form: Pick<GameForm, "form" | "name">): string {
  return form.name ?? (form.form === 0 ? t.plain : t.nthForm(form.form));
}

export function giftLabel(gift: ActionGift): string {
  if (gift.kind === "giftEgg") return t.anEgg;
  if (gift.kind === "giftItem") return gift.count > 1 ? `${gameItemLabel(gift.item)} ×${gift.count}` : gameItemLabel(gift.item);
  return [
    gift.form.form === 0 ? gift.species.name : `${gift.species.name} (${formLabel(gift.form)})`,
    t.lv(gift.level),
    gift.shiny === null ? null : gift.shiny ? t.shiny : t.notShiny,
    gift.nature && natureLabel(gift.nature),
    gift.ability && gameEntryLabel(gift.ability),
    gift.moves.map((move) => gameEntryLabel(move)).join(", "),
  ]
    .filter(Boolean)
    .join(" · ");
}

function wholeIn(text: string, max: number): number | null {
  const value = Number(text);
  return /^\d+$/.test(text.trim()) && value >= 1 && value <= max ? value : null;
}

function optionsOf(entries: readonly GameEntry[]) {
  return entries.map((entry) => ({ value: entry.id, label: gameEntryLabel(entry) })).sort((a, b) => a.label.localeCompare(b.label));
}

function NumberInput({ label, value, max, onChange }: { label: string; value: string; max: number; onChange: (value: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
      {label}
      <input inputMode="numeric" value={value} aria-invalid={value !== "" && wholeIn(value, max) === null} onChange={(event) => onChange(event.target.value)} className={numberClass} />
    </label>
  );
}

function GiftBox({ title, empty, children }: { title: string; empty: string | null; children: ReactNode }) {
  return (
    <div className={boxClass}>
      <h3 className="m-0 font-heading text-2xl leading-none font-normal">{title}</h3>
      {empty ? <p className="m-0 text-sm text-muted-foreground">{empty}</p> : children}
    </div>
  );
}

function DrawnThing({ gift, level, onLevel }: { gift: ActionGift; level: string; onLevel: (level: string) => void }) {
  if (gift.kind === "giftEgg") return null;
  if (gift.kind === "giftPokemon") {
    const name = knownSpriteOfName(gift.form.showdown ?? gift.species.name);
    const types = Dex.species.get(gift.form.showdown ?? gift.species.name).types;
    return (
      <>
        <MonSprite mon={{ sprite: name }} className="size-20 flex-none" />
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="font-heading text-[1.875rem] leading-none">{gift.form.form === 0 ? gift.species.name : `${gift.species.name} (${formLabel(gift.form)})`}</span>
          <span className="flex flex-wrap gap-1.5">
            {types.map((type) => (
              <TypeTag key={type} type={type} />
            ))}
          </span>
        </span>
        <NumberInput label={t.level} value={level} max={LEVEL_MAX} onChange={onLevel} />
      </>
    );
  }
  const move = gift.move ? Dex.forGen(7).moves.get(gift.item.moveNameEn ?? gift.move) : null;
  return (
    <>
      <span className="grid size-20 flex-none place-items-center">
        {move ? (
          <TmIcon type={move.type} className="size-14" />
        ) : (
          <GameItemIcon item={gift.item.item} scale={3} />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="font-heading text-[1.875rem] leading-none">{giftLabel(gift)}</span>
        {move && (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <TypeTag type={move.type} />
            <CategoryTag category={move.category} className="text-xl leading-normal" />
            <span className="font-heading text-xl text-muted-foreground">
              {t.power} <span className="text-foreground">{move.basePower || "—"}</span>
            </span>
            <span className="font-heading text-xl text-muted-foreground">
              {t.accuracy} <span className="text-foreground">{move.accuracy === true ? "—" : move.accuracy}</span>
            </span>
          </span>
        )}
      </span>
    </>
  );
}

function sentGift(gift: ActionGift, level: number): Gift {
  if (gift.kind === "giftEgg") return gift;
  if (gift.kind === "giftItem") return { ...gift, item: gift.item.item };
  return { ...gift, species: gift.species.id, form: gift.form.form, level, ability: gift.ability?.id ?? null, moves: gift.moves.map((move) => move.id) };
}

function RandomGift({ path, busy, unsaid, onGive }: { path: string; busy: boolean; unsaid: boolean; onGive: Give }) {
  const [kind, setKind] = useState<GiftDrawKind>("pokemon");
  const [drawn, setDrawn] = useState<GiftDraw | null>(null);
  const [level, setLevel] = useState("");
  const [drawing, setDrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const asked = useRef(0);
  const sent = wholeIn(level, LEVEL_MAX) ?? (drawn?.gift.kind === "giftPokemon" ? null : 1);
  function forget() {
    asked.current += 1;
    setDrawn(null);
    setError(null);
    setDrawing(false);
  }
  async function draw() {
    const mine = ++asked.current;
    setDrawing(true);
    setError(null);
    try {
      const next = await api(`${path}/draw/${kind}`, giftDraw);
      if (mine !== asked.current) return;
      setDrawn(next);
      setLevel(next.gift.kind === "giftPokemon" ? String(next.gift.level) : "");
    } catch (caught) {
      if (mine !== asked.current) return;
      setDrawn(null);
      setError(caught instanceof Error ? caught.message : String(caught));
    }
    setDrawing(false);
  }
  async function send() {
    if (drawn && sent !== null && (await onGive(sentGift(drawn.gift, sent)))) forget();
  }
  return (
    <GiftBox title={t.random} empty={null}>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          label={t.drawKind}
          options={GIFT_DRAW_KINDS.map((value) => ({ value, label: t.kinds[value] }))}
          value={kind}
          onChange={(next) => {
            setKind(next);
            forget();
          }}
        />
        <button type="button" disabled={drawing} onClick={() => void draw()} className={buttonVariants({ className: "min-w-36 px-4 text-[1.3125rem]" })}>
          {drawn ? t.again : t.draw}
        </button>
      </div>
      <p className="m-0 text-[0.8125rem] text-subtle">{t.randomNote[kind]}</p>
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
      {drawn && (
        <div aria-live="polite" className="flex flex-col gap-3 rounded-xl border-2 border-cell-hi bg-ink p-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
            <DrawnThing gift={drawn.gift} level={level} onLevel={setLevel} />
          </div>
          <div className="flex flex-col gap-1">
            <button type="button" disabled={busy || unsaid || drawing || sent === null} onClick={() => void send()} aria-label={t.sendDrawn} className={buttonVariants({ variant: "go", className: "min-w-36 px-4 text-[1.3125rem]" })}>
              {t.send}
            </button>
            <span className={cn("text-center text-xs font-bold", unsaid ? "text-warning" : "text-muted-foreground")}>{unsaid ? t.unsaid : t.drawnAt(drawn.badges)}</span>
          </div>
        </div>
      )}
    </GiftBox>
  );
}

function GiveItem({ catalogue, busy, onGive }: { catalogue: GiftCatalogue; busy: boolean; onGive: Give }) {
  const [item, setItem] = useState("");
  const [count, setCount] = useState("1");
  const wanted = wholeIn(count, GIFT_COUNT_MAX);
  async function give() {
    if (wanted === null || !(await onGive({ kind: "giftItem", item, count: wanted }))) return;
    setItem("");
    setCount("1");
  }
  return (
    <GiftBox title={t.item} empty={catalogue.items.length ? null : t.noItems}>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          <GameItemIcon item={item} />
          <ComboField label={t.itemField} value={item} onChange={setItem} options={catalogue.items.map((entry) => ({ value: entry.item, label: gameItemLabel(entry) }))} all={t.pickItem} className="flex-1" />
        </span>
        <NumberInput label={t.count} value={count} max={GIFT_COUNT_MAX} onChange={setCount} />
        <button type="button" disabled={busy || !item || wanted === null} onClick={() => void give()} aria-label={t.item} className={buttonVariants({ variant: "go", className: "min-w-36 px-4 text-[1.3125rem]" })}>
          {t.give}
        </button>
      </div>
    </GiftBox>
  );
}

function GiveEgg({ busy, onGive }: { busy: boolean; onGive: Give }) {
  return (
    <GiftBox title={t.egg} empty={null}>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <p className="m-0 flex-1 text-[0.8125rem] text-subtle">{t.eggNote}</p>
        <button type="button" disabled={busy} onClick={() => void onGive({ kind: "giftEgg" })} aria-label={t.egg} className={buttonVariants({ variant: "go", className: "min-w-36 px-4 text-[1.3125rem]" })}>
          {t.give}
        </button>
      </div>
    </GiftBox>
  );
}

const BLANK = { species: "", form: "0", level: "", nature: "", ability: "", shiny: "", moves: Array.from({ length: MOVES_MAX }, () => "") };

function GivePokemon({ dex, busy, onGive }: { dex: GiftCatalogue["dex"]; busy: boolean; onGive: Give }) {
  const [draft, setDraft] = useState(BLANK);
  const set = (change: Partial<typeof BLANK>) => setDraft({ ...draft, ...change });
  const species = dex?.species.find((entry) => entry.id === draft.species);
  const form = species?.forms.find((entry) => String(entry.form) === draft.form);
  const level = wholeIn(draft.level, LEVEL_MAX);
  const abilities = optionsOf(dex?.abilities ?? []);
  const moves = optionsOf(dex?.moves ?? []);
  async function give() {
    if (!species || !form || level === null) return;
    const given = await onGive({
      kind: "giftPokemon",
      species: species.id,
      form: form.form,
      level,
      nature: GAME_NATURES.find((nature) => nature === draft.nature) ?? null,
      ability: draft.ability || null,
      moves: draft.moves.filter(Boolean),
      shiny: draft.shiny === "" ? null : SHININESS[draft.shiny as keyof typeof SHININESS],
    });
    if (given) setDraft(BLANK);
  }
  return (
    <GiftBox title={t.pokemon} empty={dex ? null : t.noDex}>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          <MonSprite mon={{ sprite: species ? knownSpriteOfName(form?.showdown ?? species.name) : null }} className="size-12 flex-none" />
          <ComboField label="Pokémon" value={draft.species} onChange={(next) => set({ species: next, form: "0" })} options={(dex?.species ?? []).map((entry) => ({ value: entry.id, label: entry.name }))} all={t.pickSpecies} className="flex-1" />
        </span>
        {species && species.forms.length > 1 && (
          <SelectField label={t.form} value={draft.form} onChange={(next) => set({ form: next })} options={species.forms.map((entry) => ({ value: String(entry.form), label: formLabel(entry) }))} />
        )}
        <NumberInput label={t.level} value={draft.level} max={LEVEL_MAX} onChange={(next) => set({ level: next })} />
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <SelectField label={t.nature} value={draft.nature} onChange={(next) => set({ nature: next })} options={GAME_NATURES.map((nature) => ({ value: nature, label: natureLabel(nature) }))} all={t.anyNature} className="w-full" />
        <ComboField label={t.ability} value={draft.ability} onChange={(next) => set({ ability: next })} options={abilities} all={t.anyAbility} />
        <SelectField
          label={t.shininess}
          value={draft.shiny}
          onChange={(next) => set({ shiny: next })}
          options={[
            { value: "shiny", label: t.shiny },
            { value: "plain", label: t.notShiny },
          ]}
          all={t.anyShiny}
          className="w-full"
        />
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {draft.moves.map((move, index) => (
          <ComboField
            key={index}
            label={t.move(index + 1)}
            value={move}
            onChange={(next) => set({ moves: draft.moves.map((held, at) => (at === index ? next : held)) })}
            options={moves.filter((option) => option.value === move || !draft.moves.includes(option.value))}
            all={t.anyMove(index + 1)}
          />
        ))}
      </div>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <p className="m-0 flex-1 text-[0.8125rem] text-subtle">{t.note}</p>
        <button type="button" disabled={busy || !form || level === null} onClick={() => void give()} aria-label={t.pokemon} className={buttonVariants({ variant: "go", className: "min-w-36 px-4 text-[1.3125rem]" })}>
          {t.give}
        </button>
      </div>
    </GiftBox>
  );
}

export function GiftForms({ path, busy: acting, unsaid, onGive }: { path: string; busy: boolean; unsaid: boolean; onGive: Give }) {
  const busy = acting || unsaid;
  const [catalogue, setCatalogue] = useState<GiftCatalogue | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setCatalogue(null);
    setError(null);
    api(`${path}/gifts`, giftCatalogue).then(
      (next) => live && setCatalogue(next),
      (caught: unknown) => live && setError(caught instanceof Error ? caught.message : String(caught)),
    );
    return () => {
      live = false;
    };
  }, [path]);
  if (error)
    return (
      <p role="alert" className="m-0 text-sm text-destructive">
        {error}
      </p>
    );
  if (!catalogue) return null;
  return (
    <GameIconsProvider game={catalogue.game}>
      {catalogue.draws && <RandomGift key={path} path={path} busy={acting} unsaid={unsaid} onGive={onGive} />}
      <GiveItem catalogue={catalogue} busy={busy} onGive={onGive} />
      <GiveEgg busy={busy} onGive={onGive} />
      <GivePokemon dex={catalogue.dex} busy={busy} onGive={onGive} />
    </GameIconsProvider>
  );
}
