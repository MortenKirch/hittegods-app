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
  /** Adds a new item at the top; the id is generated here. */
  addItem: (item: Omit<Item, "id">) => void;
};

const ItemsContext = createContext<ItemsContextValue | null>(null);

/** In-memory item list until there's a backend; resets on app restart. */
export function ItemsProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState(MOCK_ITEMS);
  const addItem = useCallback(
    (item: Omit<Item, "id">) =>
      setItems((list) => [{ ...item, id: String(Date.now()) }, ...list]),
    [],
  );

  return <ItemsContext value={{ items, addItem }}>{children}</ItemsContext>;
}

export function useItems() {
  const value = use(ItemsContext);
  if (!value) throw new Error("useItems must be used inside ItemsProvider");
  return value;
}
