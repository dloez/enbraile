import { useState } from "react";
import { Panel } from "@/components/controls";
import { adminPage } from "@/components/page-frames";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { messages } from "../../shared/i18n";

const t = messages({
  en: {
    title: "Connect an MCP client",
    ask: (client: string, name: string) => `Let ${client} on this computer act on the site as ${name}?`,
    what: "It gets your admin rights: it reads everything an admin sees and changes it through the admin moves, under your name. Allow it only if you just asked it to sign in.",
    allow: "Allow",
    deny: "Deny",
    broken: "This sign-in link is incomplete. Start the sign-in again from your MCP client.",
    failed: "Something went wrong",
  },
  es: {
    title: "Conectar un cliente MCP",
    ask: (client: string, name: string) => `¿Dejar que ${client} en este ordenador actúe en el sitio como ${name}?`,
    what: "Tendrá tus permisos de admin: lee todo lo que ve un admin y lo cambia con las acciones de admin, en tu nombre. Permítelo solo si acabas de pedirle que inicie sesión.",
    allow: "Permitir",
    deny: "Denegar",
    broken: "Este enlace de inicio de sesión está incompleto. Vuelve a iniciar sesión desde tu cliente MCP.",
    failed: "Algo ha fallado",
  },
});

export type McpSearch = { request?: string };

export function validateMcpSearch(search: Record<string, unknown>): McpSearch {
  return typeof search.request === "string" && /^[A-Za-z0-9_-]{1,4000}$/.test(search.request) ? { request: search.request } : {};
}

function clientName(request: string): string | null {
  try {
    const bytes = Uint8Array.from(atob(request.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const value = JSON.parse(new TextDecoder().decode(bytes)) as { name?: unknown };
    return typeof value.name === "string" && value.name ? value.name : null;
  } catch {
    return null;
  }
}

export function AdminMcpPage({ search }: { search: McpSearch }) {
  const { data } = authClient.useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const client = search.request ? clientName(search.request) : null;

  async function answer(allow: boolean) {
    setBusy(true);
    setError(null);
    const response = await apiFetch("/oauth/consent", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ request: search.request, allow }) }).catch(() => null);
    const body = (await response?.json().catch(() => null)) as { redirect?: string; error?: string } | null;
    if (!response?.ok || !body?.redirect) {
      setBusy(false);
      setError(body?.error ?? t.failed);
      return;
    }
    location.replace(body.redirect);
  }

  return (
    <main className={adminPage}>
      <h1 className="sr-only">{t.title}</h1>
      <Panel title={t.title} className="w-full max-w-160 self-center">
        {search.request && client ? (
          <>
            <p className="m-0 text-lg font-bold">{t.ask(client, data?.user.name ?? "")}</p>
            <p className="m-0 text-muted-foreground">{t.what}</p>
            <div className="flex flex-wrap gap-3">
              <Button variant="go" disabled={busy} onClick={() => answer(true)}>
                {t.allow}
              </Button>
              <Button disabled={busy} onClick={() => answer(false)}>
                {t.deny}
              </Button>
            </div>
          </>
        ) : (
          <p className="m-0">{t.broken}</p>
        )}
        {error && (
          <p role="alert" className="m-0 font-bold text-destructive">
            {error}
          </p>
        )}
      </Panel>
    </main>
  );
}
