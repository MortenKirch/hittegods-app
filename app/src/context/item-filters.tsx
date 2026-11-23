import { createContext, use, useMemo, useState, type ReactNode } from "react";

import type { ItemStatus } from "@/data/item";
import type { ItemListQuery } from "@/lib/items-api";

export type DateFilter = "all" | "today" | "7d" | "30d" | "period";

/** What can be chosen on the "Filtre" screen (and the chips on Genstande). */
export type ItemFilters = {
  status: "alle" | ItemStatus;
  date: DateFilter;
  /** Only used when `date` is "period": the first and last day, as ISO strings. */
  periodFrom: string | null;
  periodTo: string | null;
  regions: string[];
  cities: string[];
};

export const NO_FILTERS: ItemFilters = {
  status: "alle",
  date: "all",
  periodFrom: null,
  periodTo: null,
  regions: [],
  cities: [],
};

/** How many filters are chosen, e.g. for "Filtre (2)". Status has its own chips. */
export function countFilters(filters: ItemFilters) {
  return (
    (filters.date !== "all" ? 1 : 0) + filters.regions.length + filters.cities.length
  );
}

/** Midnight at the start of the day, `daysAgo` days before today. */
function startOfDay(daysAgo = 0, from = new Date()) {
  return new Date(from.getFullYear(), from.getMonth(), from.getDate() - daysAgo);
}

/** Turns the chosen filters into what GET /items understands. */
export function filtersToQuery(filters: ItemFilters): ItemListQuery {
  let from: Date | undefined;
  let to: Date | undefined;
  if (filters.date === "today") from = startOfDay();
  if (filters.date === "7d") from = startOfDay(7);
  if (filters.date === "30d") from = startOfDay(30);
  if (filters.date === "period") {
    if (filters.periodFrom) from = startOfDay(0, new Date(filters.periodFrom));
    // "To" includes the whole last day, so stop at midnight the day after.
    if (filters.periodTo) to = startOfDay(-1, new Date(filters.periodTo));
  }

  return {
    type: { alle: undefined, tabt: "lost", fundet: "found" }[filters.status] as ItemListQuery["type"],
    from: from?.toISOString(),
    to: to?.toISOString(),
    regions: filters.regions,
    cities: filters.cities,
  };
}

type ItemFiltersContextValue = {
  filters: ItemFilters;
  setFilters: (filters: ItemFilters) => void;
  /**
   * The text in Genstande's search field. Shared, so the front page's search
   * can fill it in before opening Genstande.
   */
  search: string;
  setSearch: (search: string) => void;
};

const ItemFiltersContext = createContext<ItemFiltersContextValue | null>(null);

/** The filters used on the Genstande tab. Reset when the app restarts. */
export function ItemFiltersProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [search, setSearch] = useState("");
  const value = useMemo(
    () => ({ filters, setFilters, search, setSearch }),
    [filters, search],
  );
  return <ItemFiltersContext value={value}>{children}</ItemFiltersContext>;
}

export function useItemFilters() {
  const value = use(ItemFiltersContext);
  if (!value) throw new Error("useItemFilters must be used inside ItemFiltersProvider");
  return value;
}
