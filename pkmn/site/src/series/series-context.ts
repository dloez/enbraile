import { createContext, useContext } from "react";
import type { League } from "@/league/summary";
import type { LeaguePage } from "../../shared/league";
import type { SeriesPage } from "../../shared/series";
import type { SeriesRulesPage } from "../../shared/series-rules";

type SeriesState = {
  series: SeriesPage | null;
  error: string | null;
  league: League | null;
  gone: boolean;
  setLeague: (page: LeaguePage) => void;
  reload: () => void;
  rules: SeriesRulesPage | null;
  rulesError: string | null;
  readRules: () => void;
};

export const SeriesContext = createContext<SeriesState | null>(null);

export function useSeries(): SeriesState {
  const state = useContext(SeriesContext);
  if (!state) throw new Error("useSeries outside SeriesLayout");
  return state;
}
