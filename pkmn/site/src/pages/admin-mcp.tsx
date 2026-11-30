import { useState } from "react";
import { Panel } from "@/components/controls";
import { adminPage } from "@/components/page-frames";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { messages } from "../../shared/i18n";

const t = messages({
  en: {
    title: "Connect Claude Code",
    ask: (name: string) => `Let Claude Code on this computer act on the site as ${name}?`,
    what: "It gets your admin rights: it reads everything an admin sees and changes it through the admin moves, under your name. Allow it only if you just asked Claude Code to sign in.",
    allow: "Allow",
    deny: "Deny",
    broken: "This link is incomplete. Ask Claude Code to sign in again.",
    denied: "Denied. Claude Code stays signed out; you can close this tab.",
    failed: "Something went wrong",
  },
  es: {
    title: "Conectar Claude Code",
    ask: (name: string) => `¿Dejar que Claude Code en este ordenador actúe en el sitio como ${name}?`,
    what: "Tendrá tus permisos de admin: lee todo lo que ve un admin y lo cambia con las acciones de admin, en tu nombre. Permítelo solo si acabas de pedir a Claude Code que inicie sesión.",
    allow: "Permitir",
    deny: "Denegar",
    broken: "Este enlace está incompleto. Pide a Claude Code que inicie sesión de nuevo.",
    denied: "Denegado. Claude Code sigue sin sesión; puedes cerrar esta pestaña.",
    failed: "Algo ha fallado",
  },
});

export type McpSearch = { port?: number; pkce?: string; nonce?: string };

export function validateMcpSearch(search: Record<string, unknown>): McpSearch {
  const port = Number(search.port);
  const text = (value: unknown) => (typeof value === "string" && /^[A-Za-z0-9_-]{16,128}$/.test(value) ? value : undefined);
  return {
    port: Number.isInteger(port) && port >= 1024 && port <= 65535 ? port : undefined,
    pkce: text(search.pkce),
    nonce: text(search.nonce),
  };
}

export function AdminMcpPage({ search }: { search: McpSearch }) {
  const { data } = authClient.useSession();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const { port, pkce, nonce } = search;
  const complete = port !== undefined && pkce !== undefined && nonce !== undefined;

  async function allow() {
    if (!complete) return;
    setBusy(true);
    setNote(null);
    const response = await fetch("/api/auth/mcp/grant", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ challenge: pkce }) }).catch(() => null);
    const body = (await response?.json().catch(() => null)) as { code?: string; message?: string } | null;
    if (!response?.ok || !body?.code) {
      setBusy(false);
      setNote(body?.message ?? t.failed);
      return;
    }
    location.replace(`http://127.0.0.1:${port}/callback?${new URLSearchParams({ code: body.code, nonce })}`);
  }

  return (
    <main className={adminPage}>
      <h1 className="sr-only">{t.title}</h1>
      <Panel title={t.title} className="w-full max-w-160 self-center">
        {complete ? (
          <>
            <p className="m-0 text-lg font-bold">{t.ask(data?.user.name ?? "")}</p>
            <p className="m-0 text-muted-foreground">{t.what}</p>
            <div className="flex flex-wrap gap-3">
              <Button variant="go" disabled={busy || note === t.denied} onClick={allow}>
                {t.allow}
              </Button>
              <Button disabled={busy || note === t.denied} onClick={() => setNote(t.denied)}>
                {t.deny}
              </Button>
            </div>
          </>
        ) : (
          <p className="m-0">{t.broken}</p>
        )}
        {note && (
          <p role="alert" className={note === t.denied ? "m-0 text-muted-foreground" : "m-0 font-bold text-destructive"}>
            {note}
          </p>
        )}
      </Panel>
    </main>
  );
}
