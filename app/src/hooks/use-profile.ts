import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/context/auth";

/** What the backend's GET /me/profile answers with. */
export type UserProfile = {
  id: string;
  fullName: string | null;
  phone: string | null;
  avatarUrl: string | null;
  createdAt: string;
};

/** Loads the logged-in user's own profile from the backend. */
export function useProfile() {
  const { authRequest } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // State is only set once the request has finished, never right away.
  const fetchProfile = useCallback(
    () =>
      authRequest<UserProfile>("/me/profile")
        .then((result) => {
          setProfile(result);
          setError(false);
        })
        .catch(() => setError(true))
        .finally(() => setLoading(false)),
    [authRequest],
  );

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const reload = useCallback(() => {
    setLoading(true);
    setError(false);
    fetchProfile();
  }, [fetchProfile]);

  /**
   * Saves name, phone and e-mail. Throws ApiError (422 = e-mail rejected).
   * A new e-mail only takes effect once the user clicks the link Supabase
   * mails them.
   */
  const updateProfile = useCallback(
    async (input: UpdateProfileInput) => {
      const saved = await authRequest<UserProfile>("/me/profile", {
        method: "PATCH",
        body: input,
      });
      setProfile(saved);
    },
    [authRequest],
  );

  return { profile, loading, error, reload, updateProfile };
}

export type UpdateProfileInput = {
  fullName: string;
  phone: string | null;
  email: string;
};
