import {
  createContext,
  use,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { Item } from "@/lib/items-api";

type ItemsContextValue = {
  getItem: (id: string) => Item | undefined;
  rememberItems: (items: Item[]) => void;
};

const ItemsContext = createContext<ItemsContextValue | null>(null);

export function ItemsProvider({ children }: { children: ReactNode }) {
  const [byId, setById] = useState<Record<string, Item>>({});

  const rememberItems = useCallback((items: Item[]) => {
    setById((current) => {
      const next = { ...current };
      for (const item of items) next[item.id] = item;
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ getItem: (id: string) => byId[id], rememberItems }),
    [byId, rememberItems],
  );

  return <ItemsContext value={value}>{children}</ItemsContext>;
}

export function useItems() {
  const value = use(ItemsContext);
  if (!value) throw new Error("useItems must be used inside ItemsProvider");
  return value;
}
