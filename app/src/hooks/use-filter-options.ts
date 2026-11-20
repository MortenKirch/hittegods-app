import { useEffect, useState } from "react";

import { useAuth } from "@/context/auth";
import { itemsPath, type FilterOptions } from "@/lib/items-api";

/** The regions and cities on the "Filtre" screen, with counts. Empty until loaded. */
export function useFilterOptions() {
  const { authRequest } = useAuth();
  const [options, setOptions] = useState<FilterOptions>({ regions: [], cities: [] });

  useEffect(() => {
    let current = true;
    authRequest<FilterOptions>("/items/filters")
      .then((result) => current && setOptions(result))
      .catch(() => {
        // Leave the lists empty; the rest of the screen still works.
      });
    return () => {
      current = false;
    };
  }, [authRequest]);

  return options;
}

/**
 * How many items match the filters, for "Vis 3 genstande". Asks the backend
 * for a single item and reads the total. Null while it's being counted.
 */
export function useMatchCount(queryJson: string) {
  const { authRequest } = useAuth();
  const [result, setResult] = useState<{ queryJson: string; count: number } | null>(null);

  useEffect(() => {
    let current = true;
    authRequest<{ total: number }>(itemsPath(JSON.parse(queryJson), 1, 0))
      .then((page) => current && setResult({ queryJson, count: page.total }))
      .catch(() => current && setResult(null));
    return () => {
      current = false;
    };
  }, [authRequest, queryJson]);

  // An old count (for other filters) isn't shown while the new one loads.
  return result?.queryJson === queryJson ? result.count : null;
}
