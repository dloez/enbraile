import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { LanguageSwitch } from "@/components/language-switch";
import { LoadingBar } from "@/components/loading-bar";
import { PixelIcon } from "@/components/pixel-icon";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { SignOutIcon, useSignOut } from "@/components/sign-out";
import { SiteSearch } from "@/components/site-search";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { useTeamsToBuild } from "@/lib/teams-to-build";
import { cn } from "@/lib/utils";
import { messages } from "../../shared/i18n";
import { seriesBannerList } from "../../shared/series";

const t = messages({
  en: { home: "Home", series: "Series", teams: "Teams", admin: "Admin", pc: "PC", sections: "Sections", signOut: "Sign out", profile: "Your profile", account: "Account", loading: "Loading the page", toBuild: (n: number) => (n === 1 ? "1 team to build" : `${n} teams to build`) },
  es: { home: "Inicio", series: "Series", teams: "Equipos", admin: "Admin", pc: "PC", sections: "Secciones", signOut: "Cerrar sesión", profile: "Tu perfil", account: "Cuenta", loading: "Cargando la página", toBuild: (n: number) => (n === 1 ? "1 equipo por montar" : `${n} equipos por montar`) },
});

type Target = { to: "/series" | "/teams" | "/admin" } | { to: "/players/$player/series/$number/pc"; player: string; number: string };

type Section = { label: string; target: Target; open: (pathname: string) => boolean; menu?: readonly Played[] };

type Played = { number: number; name: string };

const under = (path: string) => (pathname: string) => pathname === path || pathname.startsWith(`${path}/`);

const onPc = (pathname: string) => /^\/players\/[^/]+\/series\/[^/]+\/pc\/?$/.test(pathname);

const SERIES: Section = { label: t.series, target: { to: "/series" }, open: under("/series") };

const TEAMS: Section = { label: t.teams, target: { to: "/teams" }, open: under("/teams") };

const ADMIN: Section = { label: t.admin, target: { to: "/admin" }, open: under("/admin") };

const pcOf = (user: User, number: number): Target => ({ to: "/players/$player/series/$number/pc", player: user.id, number: String(number) });

function pcSection(user: User, running: readonly Played[]): Section {
  const [only] = running;
  if (running.length > 1) return { label: t.pc, target: pcOf(user, only.number), open: onPc, menu: running };
  return { label: t.pc, target: only ? pcOf(user, only.number) : { to: "/series" }, open: onPc };
}

type User = { id: string; name: string; admin?: boolean | null };

function useRunningSeries(player: User | undefined): readonly Played[] {
  const [running, setRunning] = useState<readonly Played[]>([]);
  const id = player && !player.admin ? player.id : null;
  useEffect(() => {
    if (id === null) return;
    let live = true;
    api("/series", seriesBannerList).then(
      (list) => live && setRunning(list.filter((s) => s.state === "running" && s.plays).map(({ number, name }) => ({ number, name }))),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [id]);
  return running;
}

const focus = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

function PcMenu({ section, user, className, children }: { section: Section; user: User; className: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => setOpen(false), [pathname]);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={cn(className, "cursor-pointer")}>{children}</PopoverTrigger>
      <PopoverContent side="bottom" align="start" sideOffset={8} className="w-64 gap-1">
        {section.menu?.map((played) => (
          <Link
            key={played.number}
            to="/players/$player/series/$number/pc"
            params={{ player: user.id, number: String(played.number) }}
            search={{}}
            activeOptions={{ includeSearch: false }}
            className={`flex min-h-12 items-center rounded-lg px-2.5 font-heading text-2xl text-white hover:bg-cell aria-[current=page]:bg-cell ${focus}`}
          >
            <span className="truncate">{played.name}</span>
          </Link>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function SectionLink({ section, className, children }: { section: Section; className: string; children: ReactNode }) {
  const target = section.target;
  if (target.to === "/players/$player/series/$number/pc") {
    return (
      <Link to={target.to} params={{ player: target.player, number: target.number }} search={{}} className={className} activeOptions={{ includeSearch: false }}>
        {children}
      </Link>
    );
  }
  return (
    <Link to={target.to} className={className}>
      {children}
    </Link>
  );
}

export function SiteNav() {
  const { data } = authClient.useSession();
  const user = data?.user;
  const running = useRunningSeries(user);
  const sections = !user ? [SERIES, TEAMS] : user.admin ? [SERIES, TEAMS, ADMIN] : [SERIES, pcSection(user, running), TEAMS];
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const toBuild = useTeamsToBuild(user && !user.admin ? user.id : null, pathname);
  const current = sections.find((section) => section.open(pathname));
  return (
    <header className="relative z-30 flex-none border-b-3 border-cell bg-ink">
      <div className="mx-auto grid w-full max-w-550 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2.5 px-3 py-2.5 sm:px-8 lg:h-18 lg:grid-cols-[minmax(max-content,1fr)_minmax(0,40rem)_minmax(max-content,1fr)] lg:gap-x-6 lg:py-0 2xl:px-12">
        <div className="col-span-2 flex min-w-0 items-center gap-1.5 sm:gap-3 lg:col-span-1">
          <Link to="/" aria-label={t.home} className={`grid size-11 flex-none place-items-center rounded-full ${focus}`}>
            <PixelIcon name="ball" className="size-8" />
          </Link>
          <nav aria-label={t.sections} className="flex min-w-0 items-center gap-0.5 sm:gap-1">
            {sections.map((section) => {
              const className = cn(
                `flex h-11 items-center gap-2 rounded-full px-3 pb-0.5 font-heading text-[1.375rem] whitespace-nowrap sm:px-4 sm:text-2xl ${focus}`,
                section === current ? "bg-cell text-white" : "text-muted-foreground hover:bg-card hover:text-white",
              );
              if (section.menu && user) {
                return (
                  <PcMenu key={section.label} section={section} user={user} className={className}>
                    {section.label}
                  </PcMenu>
                );
              }
              return (
                <SectionLink key={section.label} section={section} className={className}>
                  {section.label}
                  {section === TEAMS && toBuild > 0 && (
                    <span title={t.toBuild(toBuild)} className="h-5.5 min-w-5.5 rounded-full bg-yellow px-1.5 text-center text-lg/5.5 text-ink">
                      {toBuild}
                    </span>
                  )}
                </SectionLink>
              );
            })}
          </nav>
        </div>
        <SiteSearch className="row-start-2 lg:col-start-2 lg:row-start-1" />
        <div className="row-start-2 flex items-center justify-end gap-1 sm:gap-2.5 lg:col-start-3 lg:row-start-1">
          <LanguageSwitch className="flex-none rounded-full" />
          {user && <Account user={user} />}
        </div>
      </div>
      <NavProgress />
    </header>
  );
}

function NavProgress() {
  const loading = useRouterState({ select: (state) => state.status === "pending" || state.isLoading });
  if (!loading) return null;
  return <LoadingBar label={t.loading} className="absolute -bottom-[3px]" />;
}

function Account({ user }: { user: User }) {
  const { signingOut, signOut } = useSignOut();
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => setOpen(false), [pathname]);
  const row = `flex min-h-12 items-center gap-3 rounded-lg px-2.5 font-heading text-2xl ${focus}`;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={`${t.account}: ${user.name}`}
        className={`grid size-11 flex-none cursor-pointer place-items-center rounded-full hover:bg-card data-[state=open]:bg-card sm:size-12 ${focus}`}
      >
        {user.admin ? (
          <span className="grid size-9 place-items-center rounded-md border-3 border-ink bg-yellow font-heading text-2xl text-ink">{user.name.slice(0, 1).toUpperCase()}</span>
        ) : (
          <PlayerBadge name={user.name} colour={playerColour(user.name)} />
        )}
      </PopoverTrigger>
      <PopoverContent side="bottom" align="end" sideOffset={8} className="w-64 gap-1">
        {user.admin ? (
          <span className={cn(row, "text-yellow")}>
            <span className="truncate">{user.name}</span>
          </span>
        ) : (
          <Link to="/players/$player" params={{ player: user.id }} activeOptions={{ exact: true }} className={cn(row, "text-white hover:bg-cell aria-[current=page]:bg-cell")}>
            <PlayerBadge name={user.name} colour={playerColour(user.name)} size="xs" />
            <span className="flex min-w-0 flex-col leading-none">
              <span className="truncate">{user.name}</span>
              <span className="text-base text-muted-foreground">{t.profile}</span>
            </span>
          </Link>
        )}
        <button
          type="button"
          disabled={signingOut}
          onClick={signOut}
          className={cn(row, "cursor-pointer text-left text-muted-foreground hover:bg-cell hover:text-white disabled:opacity-50")}
        >
          <SignOutIcon className="size-4.5 flex-none" />
          {t.signOut}
        </button>
      </PopoverContent>
    </Popover>
  );
}
