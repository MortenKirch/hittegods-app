import { createContext, use, useMemo, useState, type ReactNode } from "react";

import type { ItemStatus, ItemListQuery } from "@/lib/items-api";

export type DateFilter = "all" | "today" | "7d" | "30d" | "period";

export type ItemFilters = {
  status: "alle" | ItemStatus;
  date: DateFilter;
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

export function countFilters(filters: ItemFilters) {
  return (
    (filters.date !== "all" ? 1 : 0) +
    filters.regions.length +
    filters.cities.length
  );
}

function startOfDay(daysAgo = 0, from = new Date()) {
  return new Date(
    from.getFullYear(),
    from.getMonth(),
    from.getDate() - daysAgo,
  );
}

export function filtersToQuery(filters: ItemFilters): ItemListQuery {
  let from: Date | undefined;
  let to: Date | undefined;
  if (filters.date === "today") from = startOfDay();
  if (filters.date === "7d") from = startOfDay(7);
  if (filters.date === "30d") from = startOfDay(30);
  if (filters.date === "period") {
    if (filters.periodFrom) from = startOfDay(0, new Date(filters.periodFrom));
    if (filters.periodTo) to = startOfDay(-1, new Date(filters.periodTo));
  }

  return {
    type: { alle: undefined, tabt: "lost", fundet: "found" }[
      filters.status
    ] as ItemListQuery["type"],
    from: from?.toISOString(),
    to: to?.toISOString(),
    regions: filters.regions,
    cities: filters.cities,
  };
}

type ItemFiltersContextValue = {
  filters: ItemFilters;
  setFilters: (filters: ItemFilters) => void;
  search: string;
  setSearch: (search: string) => void;
};

const ItemFiltersContext = createContext<ItemFiltersContextValue | null>(null);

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
  if (!value)
    throw new Error("useItemFilters must be used inside ItemFiltersProvider");
  return value;
}
