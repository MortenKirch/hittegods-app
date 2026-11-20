import {
  createContext,
  use,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { Item } from "@/data/item";

type ItemsContextValue = {
  /** An item that has been shown in a list (or created) since the app started. */
  getItem: (id: string) => Item | undefined;
  /** Remembers items fetched from the backend, so the detail screen can show them. */
  rememberItems: (items: Item[]) => void;
  /**
   * Adds an item created in the app and returns its generated id.
   * TODO: send it to the backend (POST /items) instead of only keeping it here.
   */
  addItem: (item: Omit<Item, "id">) => string;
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

  const addItem = useCallback((item: Omit<Item, "id">) => {
    const id = String(Date.now());
    setById((current) => ({ ...current, [id]: { ...item, id } }));
    return id;
  }, []);

  const value = useMemo(
    () => ({ getItem: (id: string) => byId[id], rememberItems, addItem }),
    [byId, rememberItems, addItem],
  );

  return <ItemsContext value={value}>{children}</ItemsContext>;
}

export function useItems() {
  const value = use(ItemsContext);
  if (!value) throw new Error("useItems must be used inside ItemsProvider");
  return value;
}
