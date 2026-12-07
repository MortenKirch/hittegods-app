import { useCallback, useEffect, useRef, useState } from "react";

import { useAuth } from "@/context/auth";
import { useItems } from "@/context/items";
import {
  itemsPath,
  toItem,
  type ApiItemPage,
  type ItemListQuery,
  type Item,
} from "@/lib/items-api";

type ListState = {
  key: string;
  items: Item[];
  total: number;
  error: boolean;
};

export function useItemList(query: ItemListQuery, pageSize: number) {
  const { authRequest } = useAuth();
  const { rememberItems } = useItems();

  const queryJson = JSON.stringify(query);

  const [reloadCount, setReloadCount] = useState(0);
  const key = JSON.stringify([queryJson, pageSize, reloadCount]);

  const [state, setState] = useState<ListState>({
    key: "",
    items: [],
    total: 0,
    error: false,
  });
  const [loadingMore, setLoadingMore] = useState(false);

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

  useEffect(() => {
    let current = true;
    fetchPage(0)
      .then((page) => current && setState({ key, ...page, error: false }))
      .catch(
        () => current && setState({ key, items: [], total: 0, error: true }),
      );
    return () => {
      current = false;
    };
  }, [fetchPage, key]);

  const loading = state.key !== key;
  const items = loading ? [] : state.items;
  const hasMore = !loading && !state.error && items.length < state.total;

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await fetchPage(items.length);
      if (keyRef.current === key) {
        setState((s) => ({
          ...s,
          items: [...s.items, ...page.items],
          total: page.total,
        }));
      }
    } catch {
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, loadingMore, fetchPage, items.length, key]);

  const reload = useCallback(
    () => setReloadCount((c) => c + 1),
    [setReloadCount],
  );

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
