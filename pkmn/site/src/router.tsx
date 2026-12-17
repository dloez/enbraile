import { createRootRoute, createRoute, createRouter, redirect } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { prefetch } from "@/lib/api";
import { adminDeathsPage, adminGamePage, adminGamesPage, adminHomePage, adminPlayersPage, adminSeriesListPage, adminSeriesPage, leagueMatchPage, leaguePage, mapItemsPage, pcPage, playerSeriesPage, profilePage, quizPage, searchPage, seriesLayout, seriesListPage, seriesPage, seriesRulesPage, teamPage, teamsPage } from "@/lib/lazy-pages";
import { HomePage } from "@/pages/home";
import type { LeagueView } from "@/pages/league";
import { BOX_RULES, type BoxRule } from "../shared/pool";
import type { TeamKind, TeamState } from "../shared/team";
import { AdminMcpPage, validateMcpSearch } from "@/pages/admin-mcp";

const rootRoute = createRootRoute({ component: SiteShell });

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  loader: () => prefetch("/feed"),
  component: HomePage,
});

const seriesListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/series",
  loader: () => {
    seriesListPage.load();
    prefetch("/series");
  },
  component: seriesListPage.Page,
});

const seriesLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/series/$number",
  loader: ({ params, cause }) => {
    seriesLayout.load();
    if (cause === "stay") return;
    prefetch(`/series/${encodeURIComponent(params.number)}`);
    prefetch(`/series/${encodeURIComponent(params.number)}/league`);
  },
  component: seriesLayout.Page,
});

const seriesRoute = createRoute({
  getParentRoute: () => seriesLayoutRoute,
  path: "/",
  beforeLoad: ({ params, location }) => {
    if (location.hash) throw redirect({ to: "/series/$number/rules", params, hash: location.hash, replace: true });
  },
  loader: ({ params }) => {
    seriesPage.load();
    prefetch(`/series/${encodeURIComponent(params.number)}`);
    prefetch(`/series/${encodeURIComponent(params.number)}/quiz`);
  },
  component: seriesPage.Page,
});

const seriesRulesRoute = createRoute({
  getParentRoute: () => seriesLayoutRoute,
  path: "/rules",
  loader: ({ params }) => {
    seriesRulesPage.load();
    prefetch(`/series/${encodeURIComponent(params.number)}/rules`);
  },
  component: seriesRulesPage.Page,
});

export type LeagueSearch = { view?: Exclude<LeagueView, "overview"> };

const leagueRoute = createRoute({
  getParentRoute: () => seriesLayoutRoute,
  path: "/league",
  validateSearch: (search: Record<string, unknown>): LeagueSearch =>
    search.view === "rounds" || search.view === "tries" || search.view === "cup" ? { view: search.view } : {},
  loader: ({ params }) => {
    leaguePage.load();
    prefetch(`/series/${encodeURIComponent(params.number)}/league`);
  },
  component: leaguePage.Page,
});

const leagueMatchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/series/$number/league/matches/$id",
  loader: ({ params }) => {
    leagueMatchPage.load();
    prefetch(`/series/${encodeURIComponent(params.number)}/league/matches/${encodeURIComponent(params.id)}`);
  },
  component: leagueMatchPage.Page,
});

const playerProfileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/players/$player",
  loader: ({ params }) => {
    profilePage.load();
    prefetch(`/profiles/${encodeURIComponent(params.player)}`);
  },
  component: profilePage.Page,
});

export type PlayerSeriesSearch = { until?: string };

const playerSeriesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/players/$player/series/$number",
  validateSearch: (search: Record<string, unknown>): PlayerSeriesSearch => (typeof search.until === "string" && search.until !== "" ? { until: search.until } : {}),
  loaderDeps: ({ search }) => ({ until: search.until }),
  loader: ({ params, deps }) => {
    playerSeriesPage.load();
    prefetch(`/series/${encodeURIComponent(params.number)}/trainers/${encodeURIComponent(params.player)}/journey${deps.until === undefined ? "" : `?until=${encodeURIComponent(deps.until)}`}`);
  },
  component: playerSeriesPage.Page,
});

export type PcSearch = { snapshot?: string; mon?: number };

const pcRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/players/$player/series/$number/pc",
  validateSearch: (search: Record<string, unknown>): PcSearch => ({
    ...(typeof search.snapshot === "string" && search.snapshot !== "" ? { snapshot: search.snapshot } : {}),
    ...(typeof search.mon === "number" && Number.isInteger(search.mon) && search.mon >= 0 ? { mon: search.mon } : {}),
  }),
  loaderDeps: ({ search }) => ({ snapshot: search.snapshot }),
  loader: ({ params, deps }) => {
    pcPage.load();
    prefetch(`/series/${encodeURIComponent(params.number)}/trainers/${encodeURIComponent(params.player)}/pc${deps.snapshot === undefined ? "" : `?snapshot=${encodeURIComponent(deps.snapshot)}`}`);
  },
  component: pcPage.Page,
});

export type SearchSearch = { ability?: string; move?: string; learns?: BoxRule };

const text = (value: unknown) => (typeof value === "string" && value !== "" ? value : undefined);

const quizRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/series/$number/quiz",
  loader: ({ params }) => {
    quizPage.load();
    prefetch(`/series/${encodeURIComponent(params.number)}/quiz`);
  },
  component: quizPage.Page,
});

const searchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/series/$number/search",
  validateSearch: (search: Record<string, unknown>): SearchSearch => {
    const ability = text(search.ability);
    const move = text(search.move);
    const learns = move ? BOX_RULES.find((rule) => rule === search.learns) : undefined;
    return { ...(ability && { ability }), ...(move && { move }), ...(learns && { learns }) };
  },
  loader: ({ params }) => {
    searchPage.load();
    prefetch(`/series/${encodeURIComponent(params.number)}/search`);
  },
  component: searchPage.Page,
});

export type MapItemsSearch = { map?: number };

const mapItemsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/series/$number/items",
  validateSearch: (search: Record<string, unknown>): MapItemsSearch => {
    const map = Number(search.map);
    return Number.isInteger(map) && map > 0 ? { map } : {};
  },
  loader: ({ params }) => {
    mapItemsPage.load();
    prefetch(`/series/${encodeURIComponent(params.number)}/items`);
  },
  component: mapItemsPage.Page,
});

export type TeamsSearch = { player?: string; series?: number; kind?: TeamKind; state?: TeamState };

const oneOf = <T extends string>(options: readonly T[], value: unknown): T | undefined => options.find((option) => option === value);

const TEAM_KINDS: readonly TeamKind[] = ["free", "round", "cup", "try"];

const TEAM_STATES: readonly TeamState[] = ["todo", "locked", "edit"];

const teamsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/teams",
  validateSearch: (search: Record<string, unknown>): TeamsSearch => {
    const series = Number(search.series);
    const kind = oneOf(TEAM_KINDS, search.kind);
    const state = oneOf(TEAM_STATES, search.state);
    return {
      ...(typeof search.player === "string" && search.player !== "" ? { player: search.player } : {}),
      ...(Number.isInteger(series) && series > 0 ? { series } : {}),
      ...(kind ? { kind } : {}),
      ...(state ? { state } : {}),
    };
  },
  loader: () => {
    teamsPage.load();
    prefetch("/teams");
  },
  component: teamsPage.Page,
});

const teamRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/teams/$id",
  loader: ({ params }) => {
    teamPage.load();
    prefetch(`/teams/${encodeURIComponent(params.id)}`);
  },
  component: teamPage.Page,
});

const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  loader: () => {
    adminHomePage.load();
    for (const path of ["/admin/series", "/players", "/games"]) prefetch(path);
  },
  component: adminHomePage.Page,
});

const adminGamesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/games",
  loader: () => {
    adminGamesPage.load();
    for (const path of ["/games", "/admin/series", "/players"]) prefetch(path);
  },
  component: adminGamesPage.Page,
});

const adminPlayersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/players",
  loader: () => {
    adminPlayersPage.load();
    for (const path of ["/players"]) prefetch(path);
  },
  component: adminPlayersPage.Page,
});

const adminSeriesListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/series",
  loader: () => {
    adminSeriesListPage.load();
    for (const path of ["/admin/series", "/games", "/players"]) prefetch(path);
  },
  component: adminSeriesListPage.Page,
});

const adminSeriesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/series/$id",
  loader: ({ params }) => {
    adminSeriesPage.load();
    for (const path of [`/admin/series/${encodeURIComponent(params.id)}`, "/games", "/players", "/admin/series"]) prefetch(path);
  },
  component: adminSeriesPage.Page,
});

const adminDeathsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/series/$id/players/$player/deaths",
  loader: ({ params }) => {
    adminDeathsPage.load();
    prefetch(`/admin/series/${encodeURIComponent(params.id)}/players/${encodeURIComponent(params.player)}/deaths`);
  },
  component: adminDeathsPage.Page,
});

const adminGameRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/series/$id/players/$player",
  loader: ({ params }) => {
    adminGamePage.load();
    prefetch(`/admin/series/${encodeURIComponent(params.id)}/players/${encodeURIComponent(params.player)}/game`);
  },
  component: adminGamePage.Page,
});

const adminMcpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/mcp",
  validateSearch: validateMcpSearch,
  component: function AdminMcpRoute() {
    return <AdminMcpPage search={adminMcpRoute.useSearch()} />;
  },
});

const routeTree = rootRoute.addChildren([
  adminMcpRoute,
  homeRoute,
  seriesListRoute,
  seriesLayoutRoute.addChildren([seriesRoute, seriesRulesRoute, leagueRoute]),
  leagueMatchRoute,
  playerProfileRoute,
  playerSeriesRoute,
  pcRoute,
  searchRoute,
  mapItemsRoute,
  quizRoute,
  teamsRoute,
  teamRoute,
  adminRoute,
  adminGamesRoute,
  adminPlayersRoute,
  adminSeriesListRoute,
  adminSeriesRoute,
  adminDeathsRoute,
  adminGameRoute,
]);

export const router = createRouter({ routeTree, defaultPreload: "intent", defaultPreloadStaleTime: 0 });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
