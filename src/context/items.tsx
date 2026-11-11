import {
  createContext,
  use,
  useCallback,
  useState,
  type ReactNode,
} from "react";

import { MOCK_ITEMS, type Item } from "@/data/mock-items";

type ItemsContextValue = {
  /** Newest first. */
  items: Item[];
  getItem: (id: string) => Item | undefined;
  /** Adds a new item at the top and returns its generated id. */
  addItem: (item: Omit<Item, "id">) => string;
};

const ItemsContext = createContext<ItemsContextValue | null>(null);

/** In-memory item list until there's a backend; resets on app restart. */
export function ItemsProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState(MOCK_ITEMS);
  const addItem = useCallback((item: Omit<Item, "id">) => {
    const id = String(Date.now());
    setItems((list) => [{ ...item, id }, ...list]);
    return id;
  }, []);
  const getItem = (id: string) => items.find((item) => item.id === id);

  return (
    <ItemsContext value={{ items, getItem, addItem }}>{children}</ItemsContext>
  );
}

export function useItems() {
  const value = use(ItemsContext);
  if (!value) throw new Error("useItems must be used inside ItemsProvider");
  return value;
}
