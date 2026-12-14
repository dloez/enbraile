import { Link, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AdminNav } from "@/components/admin-nav";
import { adminPage, AdminDeathsFrame } from "@/components/page-frames";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/api";
import { setAt } from "@/lib/admin-format";
import { cn } from "@/lib/utils";
import { type AdminDeaths, adminDeaths } from "../../shared/feed";
import { messages } from "../../shared/i18n";

const t = messages({
  en: {
    failed: "Something went wrong",
    title: (name: string, series: string) => `${name}'s deaths in ${series}`,
    deaths: "Deaths",
    counted: (n: number, all: number) => (n === all ? `${n} counted` : `${n} of ${all} counted`),
    note: "A death marked as not counting leaves the player's count and points, and the feed shows the change. Nothing is sent to the game.",
    none: "No deaths",
    fellTo: (foe: string, map: string) => `Fell to ${foe} · ${map}`,
    lv: (n: number) => `Lv ${n}`,
    uncountedBy: (name: string, date: string) => `Not counted · by ${name} on ${date}`,
    notCount: "Doesn't count",
    count: "Counts again",
  },
  es: {
    failed: "Algo ha fallado",
    title: (name: string, series: string) => `Muertes de ${name} en ${series}`,
    deaths: "Muertes",
    counted: (n: number, all: number) => (n === all ? `${n} cuentan` : `${n} de ${all} cuentan`),
    note: "Una muerte marcada como que no cuenta sale del recuento y de los puntos del jugador, y el feed muestra el cambio. No se envía nada al juego.",
    none: "Sin muertes",
    fellTo: (foe: string, map: string) => `Cayó ante ${foe} · ${map}`,
    lv: (n: number) => `Nv ${n}`,
    uncountedBy: (name: string, date: string) => `No cuenta · por ${name} el ${date}`,
    notCount: "No cuenta",
    count: "Vuelve a contar",
  },
});

function message(error: unknown): string {
  return error instanceof Error ? error.message : t.failed;
}

export function AdminDeathsPage() {
  const { id, player } = useParams({ from: "/admin/series/$id/players/$player/deaths" });
  const path = `/admin/series/${encodeURIComponent(id)}/players/${encodeURIComponent(player)}/deaths`;
  const [loaded, setLoaded] = useState<AdminDeaths | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    setLoaded(null);
    api(path, adminDeaths).then(setLoaded, (caught: unknown) => setError(message(caught)));
  }, [path]);

  async function mark(eventId: string, uncounted: boolean) {
    setBusy(eventId);
    setError(null);
    try {
      setLoaded(await api(`${path}/${encodeURIComponent(eventId)}/uncounted`, adminDeaths, { method: uncounted ? "PUT" : "DELETE" }));
    } catch (caught) {
      setError(message(caught));
    }
    setBusy(null);
  }

  if (!loaded && error) {
    return (
      <main className={adminPage}>
        <AdminNav />
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      </main>
    );
  }
  if (!loaded) return <AdminDeathsFrame />;
  return (
    <main className={adminPage}>
      <h1 className="sr-only">{t.title(loaded.player.name, loaded.series.name)}</h1>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4.5">
        <AdminNav />
        <span className="min-w-0 truncate font-heading text-2xl text-white max-sm:hidden sm:text-[1.625rem]">
          <span aria-hidden="true" className="mr-4 text-faint">
            ›
          </span>
          <Link to="/admin/series/$id" params={{ id: loaded.series.id }} className="text-white no-underline hover:text-primary">
            {loaded.series.name}
          </Link>
          <span aria-hidden="true" className="mx-4 text-faint">
            ›
          </span>
          {loaded.player.name}
        </span>
      </div>
      <section aria-labelledby="deaths-title" className="flex flex-col gap-3 rounded-2xl border-3 bg-card p-4 sm:px-5.5 sm:py-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <PlayerBadge name={loaded.player.name} colour={playerColour(loaded.player.name)} size="xs" />
          <h2 id="deaths-title" className="m-0 font-heading text-3xl leading-none font-normal sm:text-[2.125rem]">
            {t.deaths}
          </h2>
          <span className="font-heading text-[1.375rem] text-stat-up sm:text-2xl">{t.counted(loaded.counted, loaded.deaths.length)}</span>
        </div>
        <p className="m-0 text-[0.8125rem] text-subtle sm:text-sm">{t.note}</p>
        {error && (
          <p role="alert" className="m-0 text-sm text-destructive">
            {error}
          </p>
        )}
        {loaded.deaths.length === 0 ? (
          <div className="flex min-h-15 items-center justify-center rounded-xl border-3 border-dashed font-heading text-2xl text-muted-foreground sm:min-h-18 sm:text-[1.625rem]">{t.none}</div>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {loaded.deaths.map((death) => (
              <li
                key={death.id}
                className={cn("flex flex-col gap-2.5 rounded-xl border-2 bg-box p-3 sm:min-h-16.5 sm:flex-row sm:items-center sm:gap-3.5 sm:py-2 sm:pr-3 sm:pl-3.5", death.uncounted ? "border-cell opacity-70" : "border-feed-death-rim")}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex min-w-0 items-baseline gap-2.5">
                    <span className={cn("truncate font-heading text-[1.5625rem] leading-none sm:text-[1.75rem]", death.uncounted && "line-through")}>{death.data.nickname}</span>
                    <span className="flex-none text-[0.8125rem] font-bold text-muted-foreground">
                      {death.data.species} · {t.lv(death.data.level)}
                    </span>
                  </span>
                  <span className="text-xs font-bold text-muted-foreground sm:text-[0.8125rem]">
                    {t.fellTo(death.data.foe, death.data.map)} · <time dateTime={death.at}>{setAt(death.at)}</time>
                  </span>
                  {death.uncounted && <span className="text-xs font-bold text-subtle sm:text-[0.8125rem]">{t.uncountedBy(death.uncounted.by, setAt(death.uncounted.at))}</span>}
                </span>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void mark(death.id, death.uncounted === null)}
                  className={buttonVariants({ variant: death.uncounted ? "go" : "default", className: "min-w-36 px-4 text-[1.3125rem]" })}
                >
                  {death.uncounted ? t.count : t.notCount}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
