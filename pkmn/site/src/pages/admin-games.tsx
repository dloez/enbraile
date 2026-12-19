import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { AdminNav } from "@/components/admin-nav";
import { buttonClass, formFieldClass, formLabelClass, iconButtonClass } from "@/components/controls";
import { adminPage, AdminGamesFrame } from "@/components/page-frames";
import { Cartridge } from "@/components/cartridge";
import { Check, Pencil, X } from "lucide-react";
import { PixelIcon } from "@/components/pixel-icon";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { formatSize, joinedOn } from "@/lib/admin-format";
import { sendFile } from "@/lib/upload";
import { cn } from "@/lib/utils";
import { downloadLink, game, gameCosts, gameList, gameName, type Game, type GameRelease, uploadedGame } from "../../shared/games";
import { messages } from "../../shared/i18n";
import { type PoolGen } from "../../shared/pool";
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
    mapArt: "Map art",
    drawing: "Drawing…",
    mapsDrawn: (maps: number) => `${maps} maps`,
    noneFound: "None found",
    noZip: "No zip yet. A series can't start on this game until it has one.",
    uploading: (file: string) => `Uploading ${file}`,
    inParts: "Sent in parts; a dropped part is retried on its own. Leaving the page stops it.",
    replaceZip: "Replace zip",
    uploadZip: "Upload zip",
    uploadZipOf: (name: string) => `Upload the zip of ${name}`,
    download: "Download",
    readMaps: "Re-read items",
    readingMaps: "Reading maps",
    mapsNeedBuild: "Only a zip carrying a package release of a known build has items on maps",
    mapsDone: "Read again",
    mapsRead: (items: number) => `Read again: ${items === 1 ? "1 item" : `${items} items`} on maps`,
    costsOf: (name: string) => `Team builder costs of ${name}`,
    costs: "Team builder costs",
    setasPerAbility: "Mini Setas per ability",
    moneyPerMint: "Money per mint",
    save: "Save",
    cancel: "Cancel",
    rename: (name: string) => `Rename ${name}`,
    nameOf: (name: string) => `New name of ${name}`,
    release: "Package release",
    build: "Game version",
    packageVersion: "Package version",
    commit: "Commit",
    packageFiles: "Package files",
    poolGen: "Pokémon up to",
    gen: (n: number) => `Gen ${n}`,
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
    mapArt: "Dibujo de mapas",
    drawing: "Dibujando…",
    mapsDrawn: (maps: number) => `${maps} mapas`,
    noneFound: "Ninguno",
    noZip: "Aún sin zip. Ninguna serie puede empezar con este juego hasta que tenga uno.",
    uploading: (file: string) => `Subiendo ${file}`,
    inParts: "Se envía por partes; una parte que falla se reintenta sola. Si sales de la página, se detiene.",
    replaceZip: "Cambiar zip",
    uploadZip: "Subir zip",
    uploadZipOf: (name: string) => `Subir el zip de ${name}`,
    download: "Descargar",
    readMaps: "Releer objetos",
    readingMaps: "Leyendo mapas",
    mapsNeedBuild: "Solo un zip con una release del paquete de una versión conocida tiene objetos en mapas",
    mapsDone: "Leídos de nuevo",
    mapsRead: (items: number) => `Leídos de nuevo: ${items === 1 ? "1 objeto" : `${items} objetos`} en mapas`,
    costsOf: (name: string) => `Costes del constructor de equipos de ${name}`,
    costs: "Costes del constructor de equipos",
    setasPerAbility: "Mini Setas por habilidad",
    moneyPerMint: "Dinero por menta",
    save: "Guardar",
    cancel: "Cancelar",
    rename: (name: string) => `Renombrar ${name}`,
    nameOf: (name: string) => `Nuevo nombre de ${name}`,
    release: "Release del paquete",
    build: "Versión del juego",
    packageVersion: "Versión del paquete",
    commit: "Commit",
    packageFiles: "Archivos del paquete",
    poolGen: "Pokémon hasta",
    gen: (n: number) => `Gen ${n}`,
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

const factGridClass = "m-0 grid grid-cols-1 gap-2 @min-[24rem]:grid-cols-6";

const fileFactClass = "@min-[24rem]:col-span-2";

const readFactClass = "@min-[24rem]:col-span-2";

const cardButtonClass = "h-auto min-h-11 w-full min-w-0 px-2 text-center text-xl leading-none whitespace-normal sm:text-2xl";

function SteadyLabel({ labels, shown }: { labels: ReactNode[]; shown: number }) {
  return (
    <span className="grid">
      {labels.map((label, index) => (
        <span key={index} className={cn("col-start-1 row-start-1 self-center", index !== shown && "invisible")}>
          {label}
        </span>
      ))}
    </span>
  );
}

function Fact({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-baseline justify-between gap-3 rounded-xl border-2 border-cell bg-box px-2.5 py-2 @min-[24rem]:flex-col @min-[24rem]:items-start @min-[24rem]:justify-start @min-[24rem]:gap-0.5",
        className,
      )}
    >
      <dt className="font-heading text-lg leading-none text-muted-foreground">{label}</dt>
      <dd className="m-0 text-right font-heading text-2xl leading-tight wrap-break-word text-white tabular-nums @min-[24rem]:text-left">{value}</dd>
    </div>
  );
}

function ReleaseFact({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={cn("flex min-w-0 items-baseline justify-between gap-3 border-b-2 border-cell pb-1.5", className)}>
      <dt className="font-heading text-lg leading-none text-muted-foreground">{label}</dt>
      <dd className="m-0 text-right font-heading text-xl leading-tight break-all text-white tabular-nums">{value}</dd>
    </div>
  );
}

function GameCard({ game: current, usedBy, onChange }: { game: Game; usedBy: number[]; onChange: (updated: Game) => void }) {
  const [progress, setProgress] = useState<number | null>(null);
  const [sending, setSending] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const [read, setRead] = useState<number | null>(null);

  useEffect(() => {
    if (read === null) return;
    const timer = setTimeout(() => setRead(null), 4000);
    return () => clearTimeout(timer);
  }, [read]);

  async function upload(file: File) {
    setError(null);
    setWarnings([]);
    setSending(file.name);
    setProgress(0);
    try {
      const { warnings: said, ...updated } = await sendFile(`/games/${current.id}`, file, uploadedGame, setProgress);
      onChange(updated);
      setWarnings(said);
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
    <article className={cn("@container flex flex-col gap-4 rounded-2xl border-3 bg-card p-3 sm:px-6 sm:py-5.5", uploading && "border-primary")}>
      <div className="flex items-center gap-4 sm:gap-4.5">
        <Cartridge name={current.name} className={cn("size-13 sm:size-16", !hasFile && "opacity-45")} />
        <GameName game={current} onChange={onChange} />
      </div>
      {hasFile && current.fileSize !== null && current.uploadedAt ? (
        <dl className={factGridClass}>
          <Fact className={fileFactClass} label={t.size} value={formatSize(current.fileSize)} />
          <Fact className={fileFactClass} label={t.uploaded} value={joinedOn(current.uploadedAt)} />
          <Fact className={fileFactClass} label={t.usedBy} value={usedBy.length ? t.series(usedBy) : t.noSeries} />
          <Fact className={readFactClass} label={t.itemIcons} value={current.itemIcons === null ? t.noneFound : String(current.itemIcons)} />
          <Fact className={cn(readFactClass, read !== null && "border-green")} label={t.itemSpots} value={current.itemSpots === null ? t.noneFound : String(current.itemSpots)} />
          <Fact className={readFactClass} label={t.mapArt} value={current.drawingArt ? t.drawing : current.mapArt === null ? t.noneFound : t.mapsDrawn(current.mapArt)} />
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
      {warnings.length > 0 && (
        <div role="status" className="flex flex-col gap-1.5 rounded-xl border-3 border-warning px-4 py-3 text-[0.8125rem] sm:text-sm">
          {warnings.map((warning) => (
            <p key={warning} className="m-0 flex items-start gap-2.5">
              <PixelIcon name="alert" className="mt-0.5 size-4 flex-none text-warning" />
              {warning}
            </p>
          ))}
        </div>
      )}
      <p role="status" className="sr-only">
        {read !== null && t.mapsRead(read)}
      </p>
      {current.release && <ReleaseBox release={current.release} poolGen={current.poolGen} />}
      <CostsForm game={current} onChange={onChange} />
      <div className={cn("mt-auto grid gap-2", hasFile ? "grid-cols-3" : "grid-cols-1")}>
        <label
          className={cn(
            buttonVariants({ variant: hasFile ? "default" : "go", className: cn(cardButtonClass, "relative focus-within:ring-3 focus-within:ring-ring/50") }),
            uploading && "pointer-events-none opacity-45",
          )}
        >
          <PixelIcon name="upload" className="hidden size-4 flex-none @min-[30rem]:block" />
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
          <button type="button" disabled={uploading} onClick={() => void download()} className={cn(buttonClass, cardButtonClass)}>
            <PixelIcon name="download" className="hidden size-4 flex-none @min-[30rem]:block" />
            {t.download}
          </button>
        )}
        {hasFile && (
          <button
            type="button"
            disabled={uploading || reading || !current.baseBuild}
            onClick={() => void readMaps()}
            title={current.baseBuild ? undefined : t.mapsNeedBuild}
            className={cn(buttonClass, cardButtonClass)}
          >
            <SteadyLabel
              shown={reading ? 0 : read !== null ? 1 : 2}
              labels={[
                t.readingMaps,
                <span className="flex items-center justify-center gap-2 text-green">
                  <PixelIcon name="check" className="hidden size-3.5 flex-none @min-[30rem]:block" />
                  {t.mapsDone}
                </span>,
                t.readMaps,
              ]}
            />
          </button>
        )}
      </div>
    </article>
  );
}

function GameName({ game: current, onChange }: { game: Game; onChange: (updated: Game) => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(current.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = gameName.safeParse(name).success;
  const hasFile = current.fileName !== null;
  const smallButton = cn(iconButtonClass, "size-7.5 flex-none sm:size-8.5");

  function close() {
    setEditing(false);
    setName(current.name);
    setError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || name.trim() === current.name) return close();
    setBusy(true);
    setError(null);
    try {
      const updated = await api(`/games/${current.id}/name`, game, { method: "PUT", body: { name } });
      onChange(updated);
      setName(updated.name);
      setEditing(false);
    } catch (caught) {
      setError(message(caught));
    }
    setBusy(false);
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <div className="relative min-w-0">
        <h2 className={cn("m-0 min-w-0 font-heading text-3xl leading-[0.95] font-normal sm:text-4xl", editing && "invisible")}>
          {current.name}
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={t.rename(current.name)}
            title={t.rename(current.name)}
            className={cn(iconButtonClass, "relative top-[0.07em] ml-[0.25em] inline-flex size-[0.74em] rounded-md p-0 align-top text-3xl sm:text-4xl [&_svg]:size-[0.46em]")}
          >
            <Pencil aria-hidden="true" strokeWidth={2.5} />
          </button>
        </h2>
        {editing && (
          <form onSubmit={submit} className="absolute inset-x-0 top-0 flex items-center gap-1.5">
            <input
              autoFocus
              required
              maxLength={100}
              value={name}
              aria-label={t.nameOf(current.name)}
              aria-invalid={!valid || error !== null}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") close();
              }}
              className="h-7.5 min-w-0 flex-1 rounded-md border-2 border-primary bg-ink px-1.5 font-heading text-2xl leading-none text-white outline-none aria-invalid:border-destructive sm:h-8.5 sm:text-3xl"
            />
            <button type="submit" disabled={busy || !valid} aria-label={t.save} title={t.save} className={smallButton}>
              <Check aria-hidden="true" strokeWidth={3} className="size-4 sm:size-4.5" />
            </button>
            <button type="button" disabled={busy} onClick={close} aria-label={t.cancel} title={t.cancel} className={smallButton}>
              <X aria-hidden="true" strokeWidth={3} className="size-4 sm:size-4.5" />
            </button>
          </form>
        )}
      </div>
      {error ? (
        <span role="alert" className="text-[0.8125rem] font-bold break-all text-destructive sm:text-sm">
          {error}
        </span>
      ) : (
        <span className={cn("text-[0.8125rem] font-bold break-all sm:text-sm", hasFile ? "text-subtle" : "text-warning")}>{current.fileName ?? t.noFile}</span>
      )}
    </div>
  );
}

function shortCommit(commit: string): string {
  return commit.replace(/^([0-9a-f]{12})[0-9a-f]+/, "$1");
}

function ReleaseBox({ release, poolGen }: { release: GameRelease; poolGen: PoolGen | null }) {
  return (
    <section aria-label={t.release} className="flex flex-col gap-2.5 rounded-xl bg-box px-3.5 pt-2.5 pb-3.5">
      <h3 className="m-0 font-heading text-[1.375rem] leading-none font-normal text-subtle">{t.release}</h3>
      <dl className="m-0 grid grid-cols-1 gap-x-6 gap-y-2 @min-[30rem]:grid-cols-2">
        <ReleaseFact label={t.packageVersion} value={`v${release.packageVersion}`} />
        <ReleaseFact label={t.build} value={release.build} />
        <ReleaseFact label={t.commit} value={shortCommit(release.commit)} />
        <ReleaseFact label={t.packageFiles} value={String(release.files)} />
        {poolGen !== null && <ReleaseFact className="@min-[30rem]:col-span-2" label={t.poolGen} value={t.gen(poolGen)} />}
      </dl>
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
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
