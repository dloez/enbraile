import { Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { LoadingBar } from "@/components/loading-bar";
import { SiteNav } from "@/components/site-nav";
import { authClient } from "@/lib/auth-client";
import { examPage, saveGatePage } from "@/lib/lazy-pages";
import { AdminSignInPage } from "@/pages/admin-sign-in";
import { SignInPage } from "@/pages/sign-in";
import { WaitingPage } from "@/pages/waiting";
import { messages } from "../../shared/i18n";
import type { SeriesGate } from "../../shared/series";

const t = messages({
  en: { loading: "Loading the site" },
  es: { loading: "Cargando la web" },
});

const ROOT_URL = import.meta.env.VITE_ROOT_URL as string | undefined;

const GATE_PAGES: Record<SeriesGate, typeof examPage> = { exam: examPage, save: saveGatePage };

const SERIES_PATH = /^(?:\/players\/[^/]+)?\/series\/([^/]+)/;

const RULES_PATH = /^\/series\/[^/]+\/rules\/?$/;

function RootRedirect() {
  useEffect(() => {
    location.replace(`${ROOT_URL}/?return=${encodeURIComponent(location.href)}`);
  }, []);
  return <LoadingBar label={t.loading} className="fixed top-0" />;
}

export function SiteShell() {
  const { data, isPending } = authClient.useSession();
  const number = useRouterState({ select: (state) => Number(SERIES_PATH.exec(state.location.pathname)?.[1] ?? Number.NaN) });
  const onAdmin = useRouterState({ select: (state) => state.location.pathname.startsWith("/admin") });
  const onRules = useRouterState({ select: (state) => RULES_PATH.test(state.location.pathname) });

  if (isPending) return <LoadingBar label={t.loading} className="fixed top-0" />;
  if (onAdmin) {
    if (!data?.user.admin) return <AdminSignInPage />;
  } else {
    if (!data) return ROOT_URL ? <RootRedirect /> : <SignInPage />;
    if (!data.user.admin && !data.user.allowed) return <WaitingPage player={data.user} />;
  }

  const owed = !onRules && data?.user.gates.find((one) => one.number === number);
  const Gate = owed && GATE_PAGES[owed.gate].Page;
  return (
    <div className="flex min-h-svh flex-col">
      <SiteNav />
      {Gate ? <Gate key={number} /> : <Outlet />}
    </div>
  );
}
