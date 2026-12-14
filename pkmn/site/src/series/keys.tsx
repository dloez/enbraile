import { useEffect, useState } from "react";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { api } from "@/lib/api";
import { joinedOn } from "@/lib/admin-format";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import { type AdminKeys, adminKeys, keyRevoked } from "../../shared/player-keys";

const t = messages({
  en: {
    keys: "Keys",
    note: "Each player's download carries their own key, made on their first download. Revoking one retires it; their next download carries a new one.",
    held: (date: string) => `Key since ${date}`,
    none: "No key yet",
    revoked: (count: number, date: string) => `${count} revoked, last ${date}`,
    revoke: "Revoke",
    confirm: "Confirm revoke",
    failed: "Something went wrong",
  },
  es: {
    keys: "Claves",
    note: "La descarga de cada jugador lleva su propia clave, creada en su primera descarga. Revocarla la retira; su siguiente descarga lleva una nueva.",
    held: (date: string) => `Clave desde el ${date}`,
    none: "Sin clave todavía",
    revoked: (count: number, date: string) => `${count} ${count === 1 ? "revocada" : "revocadas"}, la última el ${date}`,
    revoke: "Revocar",
    confirm: "Confirmar",
    failed: "Algo ha fallado",
  },
});

export function KeysEditor({ seriesId, sectionClass, headingClass }: { seriesId: string; sectionClass: string; headingClass: string }) {
  const [keys, setKeys] = useState<AdminKeys | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api(`/admin/series/${seriesId}/keys`, adminKeys).then(setKeys, () => setError(t.failed));
  }, [seriesId]);

  async function revoke(player: string) {
    setBusy(true);
    setError(null);
    setAsking(null);
    try {
      await api(`/admin/series/${seriesId}/keys/${player}/revoke`, keyRevoked, { method: "POST", body: {} });
      setKeys(await api(`/admin/series/${seriesId}/keys`, adminKeys));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t.failed);
    }
    setBusy(false);
  }

  if (!keys?.builds || keys.players.length === 0) return null;

  return (
    <section aria-labelledby="series-keys" className={sectionClass}>
      <h2 id="series-keys" className={headingClass}>
        {t.keys}
      </h2>
      <span className="text-[0.8125rem] text-muted-foreground">{t.note}</span>
      {error && (
        <p role="alert" className="m-0 text-sm text-destructive">
          {error}
        </p>
      )}
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {keys.players.map((p) => {
          const confirming = asking === p.userId;
          return (
            <li key={p.userId} className="flex flex-wrap items-center gap-3 rounded-xl border-3 border-cell bg-box px-3 py-2">
              <PlayerBadge name={p.name} colour={playerColour(p.name)} size="xs" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-heading text-[1.375rem] leading-none sm:text-[1.625rem]">{p.name}</span>
                <span className="text-xs font-bold text-muted-foreground sm:text-[0.8125rem]">
                  {p.heldSince ? t.held(joinedOn(p.heldSince)) : t.none}
                  {p.lastRevokedAt && ` · ${t.revoked(p.revoked, joinedOn(p.lastRevokedAt))}`}
                </span>
              </span>
              {p.heldSince && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => (confirming ? void revoke(p.userId) : setAsking(p.userId))}
                  className={cn(
                    "min-h-11 cursor-pointer rounded-lg border-2 px-3.5 font-heading text-[1.3125rem] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-50",
                    confirming ? "border-destructive bg-destructive text-ink" : "border-destructive/45 bg-transparent text-destructive hover:bg-destructive/15",
                  )}
                >
                  {confirming ? t.confirm : t.revoke}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
