import { Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { LoadingBar } from "@/components/loading-bar";
import { SiteNav } from "@/components/site-nav";
import { authClient } from "@/lib/auth-client";
import { examPage } from "@/lib/lazy-pages";
import { AdminSignInPage } from "@/pages/admin-sign-in";
import { SignInPage } from "@/pages/sign-in";
import { WaitingPage } from "@/pages/waiting";
import { messages } from "../../shared/i18n";

const t = messages({
  en: { loading: "Loading the site" },
  es: { loading: "Cargando la web" },
});

const ROOT_URL = import.meta.env.VITE_ROOT_URL as string | undefined;

const SERIES_PATH = /^(?:\/players\/[^/]+)?\/series\/([^/]+)/;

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

  if (isPending) return <LoadingBar label={t.loading} className="fixed top-0" />;
  if (onAdmin) {
    if (!data?.user.admin) return <AdminSignInPage />;
  } else {
    if (!data) return ROOT_URL ? <RootRedirect /> : <SignInPage />;
    if (!data.user.admin && !data.user.allowed) return <WaitingPage player={data.user} />;
  }

  return (
    <div className="flex min-h-svh flex-col">
      <SiteNav />
      {data?.user.exams.includes(number) ? <examPage.Page key={number} /> : <Outlet />}
    </div>
  );
}
