import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/context/auth";

export type UserProfile = {
  id: string;
  fullName: string | null;
  phone: string | null;
  avatarUrl: string | null;
  createdAt: string;
};

export function useProfile() {
  const { authRequest } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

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
