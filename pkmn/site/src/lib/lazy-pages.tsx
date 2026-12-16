import { useEffect, useState, type ComponentType } from "react";
import { AdminDeathsFrame, AdminGameFrame, AdminGamesFrame, AdminHomeFrame, AdminPlayersFrame, AdminSeriesFrame, AdminSeriesListFrame, LeagueFrame, MapItemsFrame, MatchFrame, PcFrame, PlayerSeriesFrame, ProfileFrame, SeriesFrame, SeriesGateFrame, SeriesLayoutFrame, SeriesListFrame, SeriesRulesFrame, TeamFrame, TeamsFrame } from "@/components/page-frames";

function lazyPage(load: () => Promise<ComponentType>, Frame: ComponentType) {
  let loaded: ComponentType | null = null;
  let loading: Promise<ComponentType> | null = null;
  const start = () => (loading ??= load().then((component) => (loaded = component)));
  function Page() {
    const [Component, setComponent] = useState(() => loaded);
    useEffect(() => {
      if (!Component) void start().then((component) => setComponent(() => component));
    }, [Component]);
    return Component ? <Component /> : <Frame />;
  }
  return { Page, load: () => void start() };
}

export const seriesListPage = lazyPage(() => import("@/pages/series-list").then((m) => m.SeriesListPage), SeriesListFrame);
export const seriesLayout = lazyPage(() => import("@/pages/series-layout").then((m) => m.SeriesLayout), SeriesLayoutFrame);
export const seriesPage = lazyPage(() => import("@/pages/series").then((m) => m.SeriesPage), SeriesFrame);
export const seriesRulesPage = lazyPage(() => import("@/pages/series-rules").then((m) => m.SeriesRulesPage), SeriesRulesFrame);
export const examPage = lazyPage(() => import("@/pages/exam").then((m) => m.ExamPage), SeriesGateFrame);
export const saveGatePage = lazyPage(() => import("@/pages/save-gate").then((m) => m.SaveGatePage), SeriesGateFrame);
export const leaguePage = lazyPage(() => import("@/pages/league").then((m) => m.LeaguePage), LeagueFrame);
export const leagueMatchPage = lazyPage(() => import("@/pages/league-match").then((m) => m.LeagueMatchPage), MatchFrame);
export const profilePage = lazyPage(() => import("@/pages/player-profile").then((m) => m.PlayerProfilePage), ProfileFrame);
export const playerSeriesPage = lazyPage(() => import("@/pages/player-series").then((m) => m.PlayerSeriesPage), PlayerSeriesFrame);
export const pcPage = lazyPage(() => import("@/pages/pc").then((m) => m.PcPage), PcFrame);
function QuizShell() {
  return <div className="fixed inset-0 z-50 bg-ink" />;
}

export const quizPage = lazyPage(() => import("@/pages/quiz").then((m) => m.QuizPage), QuizShell);
export const searchPage = lazyPage(() => import("@/pages/search").then((m) => m.SearchPage), PcFrame);
export const mapItemsPage = lazyPage(() => import("@/pages/map-items").then((m) => m.MapItemsPage), MapItemsFrame);
export const teamsPage = lazyPage(() => import("@/pages/teams").then((m) => m.TeamsPage), TeamsFrame);
export const teamPage = lazyPage(() => import("@/pages/team").then((m) => m.TeamBuilderPage), TeamFrame);
export const adminHomePage = lazyPage(() => import("@/pages/admin").then((m) => m.AdminPage), AdminHomeFrame);
export const adminSeriesListPage = lazyPage(() => import("@/pages/admin-series-list").then((m) => m.AdminSeriesListPage), AdminSeriesListFrame);
export const adminSeriesPage = lazyPage(() => import("@/pages/admin-series").then((m) => m.AdminSeriesPage), AdminSeriesFrame);
export const adminDeathsPage = lazyPage(() => import("@/pages/admin-deaths").then((m) => m.AdminDeathsPage), AdminDeathsFrame);
export const adminGamePage = lazyPage(() => import("@/pages/admin-game").then((m) => m.AdminGamePage), AdminGameFrame);
export const adminPlayersPage = lazyPage(() => import("@/pages/admin-players").then((m) => m.AdminPlayersPage), AdminPlayersFrame);
export const adminGamesPage = lazyPage(() => import("@/pages/admin-games").then((m) => m.AdminGamesPage), AdminGamesFrame);
