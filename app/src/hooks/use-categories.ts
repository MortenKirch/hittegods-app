import { useEffect, useState } from "react";

import { useAuth } from "@/context/auth";

/** One category from the backend's GET /categories. */
export type Category = {
  id: number;
  name: string;
};

/** The categories to choose from when creating an item. Empty until loaded. */
export function useCategories() {
  const { authRequest } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    let current = true;
    authRequest<Category[]>("/categories")
      .then((result) => current && setCategories(result))
      .catch(() => current && setError(true));
    return () => {
      current = false;
    };
  }, [authRequest]);

  return { categories, error };
}
