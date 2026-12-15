import { type FormEvent, useEffect, useState } from "react";
import { AdminNav } from "@/components/admin-nav";
import { buttonClass, formFieldClass, formLabelClass } from "@/components/controls";
import { adminPage, AdminGamesFrame } from "@/components/page-frames";
import { PixelIcon } from "@/components/pixel-icon";
import { SelectField } from "@/components/select-field";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { formatSize, joinedOn } from "@/lib/admin-format";
import { sendFile } from "@/lib/upload";
import { cn } from "@/lib/utils";
import { downloadLink, game, gameCosts, gameList, MAX_COST, type Game } from "../../shared/games";
import { locale, messages } from "../../shared/i18n";
import { type PoolGen, POOL_GENS } from "../../shared/pool";
import { type AdminSeries, adminSeriesList } from "../../shared/series";

const t = messages({
  en: {
    failed: "Something went wrong",
    title: "Admin games",
    newGame: "New game",
    name: "Name",
    namePlaceholder: "As players will see it, e.g. Pokémon Añil · Randomlocke",
    create: "Create",
    noFile: "No file",
    size: "Size",
    uploaded: "Uploaded",
    usedBy: "Used by",
    series: (numbers: number[]) => `Series ${numbers.join(", ")}`,
    noSeries: "No series",
    itemIcons: "Item icons",
    itemSpots: "Items on maps",
    noneFound: "None found",
    noZip: "No zip yet. A series can't start on this game until it has one.",
    uploading: (file: string) => `Uploading ${file}`,
    inParts: "Sent in parts; a dropped part is retried on its own. Leaving the page stops it.",
    replaceZip: "Replace zip",
    uploadZip: "Upload zip",
    uploadZipOf: (name: string) => `Upload the zip of ${name}`,
    download: "Download",
    readMaps: "Read items on maps again",
    readingMaps: "Reading items on maps",
    mapsNeedBuild: "Only a zip of a known base build has items on maps",
    mapsRead: (items: number) => `Read again: ${items === 1 ? "1 item" : `${items} items`} on maps`,
    costsOf: (name: string) => `Team builder costs of ${name}`,
    costs: "Team builder costs",
    setasPerAbility: "Mini Setas per ability",
    moneyPerMint: "Money per mint",
    save: "Save",
    release: "Package release",
    baseBuild: "Base build",
    noRelease: "No release yet. Upload the zip that z release builds for this base.",
    build: "Build",
    packageVersion: "Package",
    uploadRelease: "Upload release",
    replaceRelease: "Replace release",
    uploadReleaseOf: (name: string) => `Upload the package release of ${name}`,
    poolOf: (name: string) => `Pokémon of ${name}`,
    pool: "Pokémon of the game",
    poolGen: "Species and moves up to",
    gen: (n: number) => `Gen ${n}`,
    poolNote: "The newest generation the game's species and moves come from: the team builder offers Pokémon and moves up to it in a series on this game, never past its Showdown format's.",
    costsNote: (max: string) =>
      `What the team builder charges a snapshot's Pokémon for a new ability and for a new nature, a mint of that nature from the bag first. 0 to 99 Mini Setas, 0 to ${max} money.`,
  },
  es: {
    failed: "Algo ha fallado",
    title: "Juegos de admin",
    newGame: "Nuevo juego",
    name: "Nombre",
    namePlaceholder: "Como lo verán los jugadores, p. ej. Pokémon Añil · Randomlocke",
    create: "Crear",
    noFile: "Sin archivo",
    size: "Tamaño",
    uploaded: "Subido",
    usedBy: "Lo usa",
    series: (numbers: number[]) => `${numbers.length === 1 ? "Serie" : "Series"} ${numbers.join(", ")}`,
    noSeries: "Ninguna serie",
    itemIcons: "Iconos de objetos",
    itemSpots: "Objetos en mapas",
    noneFound: "Ninguno",
    noZip: "Aún sin zip. Ninguna serie puede empezar con este juego hasta que tenga uno.",
    uploading: (file: string) => `Subiendo ${file}`,
    inParts: "Se envía por partes; una parte que falla se reintenta sola. Si sales de la página, se detiene.",
    replaceZip: "Cambiar zip",
    uploadZip: "Subir zip",
    uploadZipOf: (name: string) => `Subir el zip de ${name}`,
    download: "Descargar",
    readMaps: "Volver a leer los objetos en mapas",
    readingMaps: "Leyendo los objetos en mapas",
    mapsNeedBuild: "Solo un zip de una versión base conocida tiene objetos en mapas",
    mapsRead: (items: number) => `Leídos de nuevo: ${items === 1 ? "1 objeto" : `${items} objetos`} en mapas`,
    costsOf: (name: string) => `Costes del constructor de equipos de ${name}`,
    costs: "Costes del constructor de equipos",
    setasPerAbility: "Mini Setas por habilidad",
    moneyPerMint: "Dinero por menta",
    save: "Guardar",
    release: "Release del paquete",
    baseBuild: "Versión base",
    noRelease: "Aún sin release. Sube el zip que crea z release para esta base.",
    build: "Versión",
    packageVersion: "Paquete",
    uploadRelease: "Subir release",
    replaceRelease: "Cambiar release",
    uploadReleaseOf: (name: string) => `Subir la release del paquete de ${name}`,
    poolOf: (name: string) => `Pokémon de ${name}`,
    pool: "Pokémon del juego",
    poolGen: "Especies y movimientos hasta",
    gen: (n: number) => `Gen ${n}`,
    poolNote: "La generación más reciente de la que vienen las especies y los movimientos del juego: el constructor de equipos ofrece Pokémon y movimientos hasta ella en una serie de este juego, nunca más allá de la de su formato de Showdown.",
    costsNote: (max: string) =>
      `Lo que cobra el constructor de equipos a un Pokémon de una captura por una habilidad nueva y por una naturaleza nueva, antes una menta de esa naturaleza de la mochila. De 0 a 99 Mini Setas, de 0 a ${max} de dinero.`,
  },
});

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

export function AdminGamesPage() {
  const [games, setGames] = useState<Game[] | null>(null);
  const [series, setSeries] = useState<AdminSeries[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api("/games", gameList), api("/admin/series", adminSeriesList)]).then(
      ([gameRows, seriesRows]) => {
        setGames(gameRows);
        setSeries(seriesRows);
      },
      (caught: unknown) => setError(message(caught)),
    );
  }, []);

  if (!games && !error) return <AdminGamesFrame />;
  const replace = (updated: Game) => setGames((current) => current?.map((g) => (g.id === updated.id ? updated : g)) ?? null);

  return (
    <main className={adminPage}>
      <h1 className="sr-only">{t.title}</h1>
      <AdminNav />
      {error && (
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      )}
      {games && (
        <>
          <NewGame onCreated={(created) => setGames((current) => [...(current ?? []), created])} />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
            {games.map((g) => (
              <GameCard
                key={g.id}
                game={g}
                usedBy={series
                  .filter((s) => s.gameId === g.id)
                  .map((s) => s.number)
                  .sort((a, b) => a - b)}
                onChange={replace}
              />
            ))}
          </div>
        </>
      )}
    </main>
  );
}

function NewGame({ onCreated }: { onCreated: (created: Game) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onCreated(await api("/games", game, { body: { name } }));
      setName("");
    } catch (caught) {
      setError(message(caught));
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl border-3 bg-card px-4 pt-3.5 pb-4 sm:flex-row sm:items-end sm:gap-3.5 sm:px-5 sm:pt-4 sm:pb-4.5">
      <h2 className="m-0 font-heading text-[1.75rem] leading-none font-normal sm:mr-1.5 sm:self-center sm:text-3xl">{t.newGame}</h2>
      <label className={cn(formLabelClass, "flex-1")}>
        {t.name}
        <input
          name="name"
          required
          maxLength={100}
          placeholder={t.namePlaceholder}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={formFieldClass}
        />
      </label>
      <button type="submit" disabled={busy} className={buttonVariants({ variant: "go", className: "min-h-11.5 px-5 text-[1.625rem]" })}>
        <PixelIcon name="plus" className="size-3.5" />
        {t.create}
      </button>
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive sm:self-center">
          {error}
        </p>
      )}
    </form>
  );
}

const factGridClass = "m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-2";

const releaseFactGridClass = "m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.5rem),1fr))] gap-2";

const cardButtonClass = "max-w-full text-center";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-xl border-2 border-cell bg-box px-2.5 py-2">
      <dt className="font-heading text-lg leading-none text-muted-foreground">{label}</dt>
      <dd className="m-0 font-heading text-2xl leading-tight wrap-break-word text-white tabular-nums">{value}</dd>
    </div>
  );
}

function GameCard({ game: current, usedBy, onChange }: { game: Game; usedBy: number[]; onChange: (updated: Game) => void }) {
  const [progress, setProgress] = useState<number | null>(null);
  const [sending, setSending] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [read, setRead] = useState<number | null>(null);

  async function upload(file: File, base = `/games/${current.id}`) {
    setError(null);
    setSending(file.name);
    setProgress(0);
    try {
      onChange(await sendFile(base, file, game, setProgress));
    } catch (caught) {
      setError(message(caught));
    }
    setProgress(null);
  }

  async function download() {
    setError(null);
    try {
      const { url } = await api(`/games/${current.id}/download`, downloadLink);
      window.location.assign(url);
    } catch (caught) {
      setError(message(caught));
    }
  }

  async function readMaps() {
    setError(null);
    setRead(null);
    setReading(true);
    try {
      const updated = await api(`/games/${current.id}/item-maps`, game, { method: "POST" });
      onChange(updated);
      setRead(updated.itemSpots);
    } catch (caught) {
      setError(message(caught));
      const fresh = await api("/games", gameList).catch(() => null);
      const row = fresh?.find((g) => g.id === current.id);
      if (row) onChange(row);
    }
    setReading(false);
  }

  const uploading = progress !== null;
  const hasFile = current.fileName !== null;

  return (
    <article className={cn("flex flex-col gap-4 rounded-2xl border-3 bg-card p-3 sm:px-6 sm:py-5.5", uploading && "border-primary")}>
      <div className="flex items-center gap-4 sm:gap-4.5">
        <PixelIcon name="cartridge" className={cn("size-13 sm:size-16", !hasFile && "opacity-45")} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="m-0 font-heading text-3xl leading-[0.95] font-normal sm:text-4xl">{current.name}</h2>
          <span className={cn("text-[0.8125rem] font-bold break-all sm:text-sm", hasFile ? "text-subtle" : "text-warning")}>{current.fileName ?? t.noFile}</span>
        </div>
      </div>
      {hasFile && current.fileSize !== null && current.uploadedAt ? (
        <dl className={factGridClass}>
          <Fact label={t.size} value={formatSize(current.fileSize)} />
          <Fact label={t.uploaded} value={joinedOn(current.uploadedAt)} />
          <Fact label={t.usedBy} value={usedBy.length ? t.series(usedBy) : t.noSeries} />
          <Fact label={t.itemIcons} value={current.itemIcons === null ? t.noneFound : String(current.itemIcons)} />
          <Fact label={t.itemSpots} value={current.itemSpots === null ? t.noneFound : String(current.itemSpots)} />
        </dl>
      ) : (
        !uploading && (
          <div className="flex min-h-16.5 items-center gap-3 rounded-xl border-3 border-dashed border-cell-hi px-4 text-[0.8125rem] text-subtle sm:text-sm">
            <PixelIcon name="alert" className="size-5 text-warning" />
            {t.noZip}
          </div>
        )
      )}
      {uploading && (
        <div role="status" className="flex flex-col gap-1.5">
          <div className="flex justify-between gap-3 font-heading text-xl">
            <span className="min-w-0 break-all text-subtle">{t.uploading(sending)}</span>
            <span className="tabular-nums">{Math.round(progress * 100)}%</span>
          </div>
          <span className="block h-3 overflow-hidden rounded-md bg-ink">
            <span className="block h-full bg-primary" style={{ width: `${Math.round(progress * 100)}%` }} />
          </span>
          <span className="text-[0.8125rem] text-muted-foreground">{t.inParts}</span>
        </div>
      )}
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
      {read !== null && (
        <p role="status" className="m-0 text-sm text-green">
          {t.mapsRead(read)}
        </p>
      )}
      {current.baseBuild && (
        <ReleaseBox game={current} baseBuild={current.baseBuild} uploading={uploading} onUpload={(file) => void upload(file, `/games/${current.id}/release`)} />
      )}
      <CostsForm game={current} onChange={onChange} />
      <PoolGenForm game={current} onChange={onChange} />
      <div className="flex flex-wrap items-center gap-2.5">
        <label
          className={cn(
            buttonVariants({ variant: hasFile ? "default" : "go", className: cn(cardButtonClass, "relative px-4.5 text-2xl focus-within:ring-3 focus-within:ring-ring/50") }),
            uploading && "pointer-events-none opacity-45",
          )}
        >
          <PixelIcon name="upload" className="size-4" />
          {hasFile ? t.replaceZip : t.uploadZip}
          <input
            type="file"
            accept=".zip,application/zip"
            disabled={uploading}
            aria-label={t.uploadZipOf(current.name)}
            className="absolute size-px opacity-0"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void upload(file);
            }}
          />
        </label>
        {hasFile && (
          <button type="button" disabled={uploading} onClick={() => void download()} className={cn(buttonClass, cardButtonClass, "px-4.5")}>
            <PixelIcon name="download" className="size-4" />
            {t.download}
          </button>
        )}
        {hasFile && (
          <button
            type="button"
            disabled={uploading || reading || !current.baseBuild}
            onClick={() => void readMaps()}
            title={current.baseBuild ? undefined : t.mapsNeedBuild}
            className={cn(buttonClass, cardButtonClass, "px-4.5")}
          >
            {reading ? t.readingMaps : t.readMaps}
          </button>
        )}
      </div>
    </article>
  );
}

function ReleaseBox({ game: current, baseBuild, uploading, onUpload }: { game: Game; baseBuild: string; uploading: boolean; onUpload: (file: File) => void }) {
  const release = current.release;
  return (
    <section aria-label={t.release} className="flex flex-col gap-2.5 rounded-xl bg-box px-3.5 pt-2.5 pb-3.5">
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="m-0 font-heading text-[1.375rem] leading-none font-normal text-subtle">{t.release}</h3>
        {release && <span className="text-[0.8125rem] font-bold break-all text-subtle sm:text-sm">{release.fileName}</span>}
      </div>
      <dl className={releaseFactGridClass}>
        <Fact label={t.baseBuild} value={baseBuild} />
        {release && (
          <>
            <Fact label={t.packageVersion} value={`v${release.packageVersion}`} />
            <Fact label={t.build} value={release.build} />
            <Fact label={t.size} value={formatSize(release.fileSize)} />
            <Fact label={t.uploaded} value={joinedOn(release.uploadedAt)} />
          </>
        )}
      </dl>
      {!release && <p className="m-0 text-[0.8125rem] text-muted-foreground">{t.noRelease}</p>}
      <label
        className={cn(
          buttonVariants({ variant: "default", className: cn(cardButtonClass, "relative self-start px-4.5 text-2xl focus-within:ring-3 focus-within:ring-ring/50") }),
          uploading && "pointer-events-none opacity-45",
        )}
      >
        <PixelIcon name="upload" className="size-4" />
        {release ? t.replaceRelease : t.uploadRelease}
        <input
          type="file"
          accept=".zip,application/zip"
          disabled={uploading}
          aria-label={t.uploadReleaseOf(current.name)}
          className="absolute size-px opacity-0"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onUpload(file);
          }}
        />
      </label>
    </section>
  );
}

function CostsForm({ game: current, onChange }: { game: Game; onChange: (updated: Game) => void }) {
  const [setas, setSetas] = useState(String(current.costs.abilitySetas));
  const [price, setPrice] = useState(String(current.costs.mintPrice));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = gameCosts.safeParse({ abilitySetas: Number(setas), mintPrice: Number(price) });
  const valid = setas.trim() !== "" && price.trim() !== "" && input.success;
  const changed = valid && (input.data.abilitySetas !== current.costs.abilitySetas || input.data.mintPrice !== current.costs.mintPrice);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!input.success) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await api(`/games/${current.id}/costs`, game, { method: "PUT", body: input.data }));
    } catch (caught) {
      setError(message(caught));
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} aria-label={t.costsOf(current.name)} className="flex flex-col gap-2.5 rounded-xl bg-box px-3.5 pt-2.5 pb-3.5">
      <h3 className="m-0 font-heading text-[1.375rem] leading-none font-normal text-subtle">{t.costs}</h3>
      <div className="flex flex-wrap items-end gap-2.5">
        <div className="grid flex-[999_1_20.625rem] grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] items-end gap-2.5">
          <label className={formLabelClass}>
            {t.setasPerAbility}
            <input
              inputMode="numeric"
              value={setas}
              onChange={(event) => setSetas(event.target.value)}
              aria-invalid={!valid && setas.trim() !== ""}
              className={formFieldClass}
            />
          </label>
          <label className={formLabelClass}>
            {t.moneyPerMint}
            <input
              inputMode="numeric"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              aria-invalid={!valid && price.trim() !== ""}
              className={formFieldClass}
            />
          </label>
        </div>
        <button type="submit" disabled={busy || !changed} className={cn(buttonClass, "min-h-11.5 px-4.5")}>
          {t.save}
        </button>
      </div>
      <p className="m-0 text-[0.8125rem] text-muted-foreground">
        {t.costsNote(MAX_COST.toLocaleString(locale))}
      </p>
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}

function PoolGenForm({ game: current, onChange }: { game: Game; onChange: (updated: Game) => void }) {
  const [gen, setGen] = useState<PoolGen>(current.poolGen);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onChange(await api(`/games/${current.id}/pool`, game, { method: "PUT", body: { poolGen: gen } }));
    } catch (caught) {
      setError(message(caught));
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} aria-label={t.poolOf(current.name)} className="flex flex-col gap-2.5 rounded-xl bg-box px-3.5 pt-2.5 pb-3.5">
      <h3 className="m-0 font-heading text-[1.375rem] leading-none font-normal text-subtle">{t.pool}</h3>
      <div className="flex flex-wrap items-end gap-2.5">
        <div className={cn(formLabelClass, "flex-[1_1_9rem]")}>
          {t.poolGen}
          <SelectField
            label={t.poolGen}
            value={String(gen)}
            onChange={(value) => setGen(Number(value) as PoolGen)}
            options={POOL_GENS.map((n) => ({ value: String(n), label: t.gen(n) }))}
            className="min-h-11.5 w-full justify-between"
          />
        </div>
        <button type="submit" disabled={busy || gen === current.poolGen} className={cn(buttonClass, "min-h-11.5 px-4.5")}>
          {t.save}
        </button>
      </div>
      <p className="m-0 text-[0.8125rem] text-muted-foreground">{t.poolNote}</p>
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
