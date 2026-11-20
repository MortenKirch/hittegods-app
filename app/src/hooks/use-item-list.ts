import { useCallback, useEffect, useRef, useState } from "react";

import { useAuth } from "@/context/auth";
import { useItems } from "@/context/items";
import type { Item } from "@/data/item";
import {
  itemsPath,
  toItem,
  type ApiItemPage,
  type ItemListQuery,
} from "@/lib/items-api";

type ListState = {
  /** Which query (and reload) these results belong to. */
  key: string;
  items: Item[];
  total: number;
  error: boolean;
};

/**
 * Lost and found items from the backend, newest first, `pageSize` at a time.
 * Call `loadMore` (e.g. from FlatList's onEndReached) to append the next page.
 * Changing the query starts over from the first page.
 */
export function useItemList(query: ItemListQuery, pageSize: number) {
  const { authRequest } = useAuth();
  const { rememberItems } = useItems();

  // The query as text. Lists like `regions` are new objects on every render,
  // so they are compared as text; otherwise the list would refetch forever.
  const queryJson = JSON.stringify(query);

  // Bumped by reload() to fetch the first page again with the same query.
  const [reloadCount, setReloadCount] = useState(0);
  const key = JSON.stringify([queryJson, pageSize, reloadCount]);

  const [state, setState] = useState<ListState>({ key: "", items: [], total: 0, error: false });
  const [loadingMore, setLoadingMore] = useState(false);

  // The current key, readable from async code that finishes after the query changed.
  const keyRef = useRef(key);
  useEffect(() => {
    keyRef.current = key;
  });

  const fetchPage = useCallback(
    async (offset: number) => {
      const page = await authRequest<ApiItemPage>(
        itemsPath(JSON.parse(queryJson), pageSize, offset),
      );
      const items = page.items.map(toItem);
      rememberItems(items);
      return { items, total: page.total };
    },
    [authRequest, rememberItems, queryJson, pageSize],
  );

  // First page, every time the query changes. State is only set when the
  // request finishes, and only if the query hasn't changed in the meantime.
  useEffect(() => {
    let current = true;
    fetchPage(0)
      .then((page) => current && setState({ key, ...page, error: false }))
      .catch(() => current && setState({ key, items: [], total: 0, error: true }));
    return () => {
      current = false;
    };
  }, [fetchPage, key]);

  // Results for an older query are still in state until the new ones arrive.
  const loading = state.key !== key;
  const items = loading ? [] : state.items;
  const hasMore = !loading && !state.error && items.length < state.total;

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await fetchPage(items.length);
      // Ignore the page if the user changed the filter while it loaded.
      if (keyRef.current === key) {
        setState((s) => ({ ...s, items: [...s.items, ...page.items], total: page.total }));
      }
    } catch {
      // Keep what is shown; scrolling to the bottom again retries.
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, loadingMore, fetchPage, items.length, key]);

  const reload = useCallback(() => setReloadCount((c) => c + 1), [setReloadCount]);

  return {
    items,
    total: loading ? 0 : state.total,
    loading,
    loadingMore,
    error: !loading && state.error,
    loadMore,
    reload,
  };
}
