import { useEffect, useState } from "react";

import { useAuth } from "@/context/auth";

export type Category = {
  id: number;
  name: string;
};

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
