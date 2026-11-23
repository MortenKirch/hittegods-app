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
  /** An item that has been shown in a list (or created) since the app started. */
  getItem: (id: string) => Item | undefined;
  /** Remembers items fetched from (or created in) the backend, for the detail screen. */
  rememberItems: (items: Item[]) => void;
};

const ItemsContext = createContext<ItemsContextValue | null>(null);

/** Items seen in the app, by id. Resets on app restart. */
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
