import { useEffect, useState } from "react";

import { useAuth } from "@/context/auth";
import { itemsPath, type FilterOptions } from "@/lib/items-api";

export function useFilterOptions() {
  const { authRequest } = useAuth();
  const [options, setOptions] = useState<FilterOptions>({
    regions: [],
    cities: [],
  });

  useEffect(() => {
    let current = true;
    authRequest<FilterOptions>("/items/filters")
      .then((result) => current && setOptions(result))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [authRequest]);

  return options;
}

export function useMatchCount(queryJson: string) {
  const { authRequest } = useAuth();
  const [result, setResult] = useState<{
    queryJson: string;
    count: number;
  } | null>(null);

  useEffect(() => {
    let current = true;
    authRequest<{ total: number }>(itemsPath(JSON.parse(queryJson), 1, 0))
      .then((page) => current && setResult({ queryJson, count: page.total }))
      .catch(() => current && setResult(null));
    return () => {
      current = false;
    };
  }, [authRequest, queryJson]);

  return result?.queryJson === queryJson ? result.count : null;
}
