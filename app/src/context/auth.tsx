import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ApiError, apiRequest } from "@/lib/api";
import {
  clearSession,
  loadSession,
  saveSession,
  type Session,
  type StoredSession,
} from "@/lib/session-storage";

type RequestOptions = Omit<NonNullable<Parameters<typeof apiRequest>[1]>, "token">;

type AuthContextValue = {
  /** False until the saved login has been read at startup. */
  isReady: boolean;
  /** Logged out users only see the welcome and login screens. */
  isSignedIn: boolean;
  user: Session["user"] | null;
  /** Throws ApiError (401 = wrong email/password) or NetworkError. */
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /**
   * Calls a backend endpoint that needs a logged in user. Sends the access
   * token, refreshes it first if it has expired, and retries once on a 401.
   */
  authRequest: <T>(path: string, options?: RequestOptions) => Promise<T>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** Refresh a minute early so a token doesn't expire on its way to the server. */
const EXPIRY_MARGIN_MS = 60_000;

const isExpired = (session: StoredSession) =>
  session.expiresAt - EXPIRY_MARGIN_MS <= Date.now();

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);

  // The latest session, readable from async code without waiting for a render.
  const sessionRef = useRef<StoredSession | null>(null);
  // The refresh in progress, if any. Supabase only accepts each refresh token
  // once, so calls that need a refresh at the same time must share one request.
  const refreshing = useRef<Promise<StoredSession | null> | null>(null);

  const applySession = useCallback((next: StoredSession | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  /**
   * Gets a new access token with the refresh token. Resolves to null (and logs
   * out) when the server rejects it. Throws NetworkError when offline, and
   * keeps the session so the user stays logged in until the server is back.
   */
  const refresh = useCallback(() => {
    if (!refreshing.current) {
      refreshing.current = (async () => {
        const current = sessionRef.current;
        if (!current) return null;
        try {
          const result = await apiRequest<Session>("/auth/refresh", {
            method: "POST",
            body: { refreshToken: current.refreshToken },
          });
          const stored = await saveSession(result);
          applySession(stored);
          return stored;
        } catch (error) {
          if (!(error instanceof ApiError)) throw error;
          await clearSession();
          applySession(null);
          return null;
        }
      })().finally(() => {
        refreshing.current = null;
      });
    }
    return refreshing.current;
  }, [applySession]);

  // Log back in with the saved session when the app starts.
  useEffect(() => {
    (async () => {
      const saved = await loadSession();
      if (saved) {
        applySession(saved);
        // Offline: keep the old session; authRequest refreshes it later.
        if (isExpired(saved)) await refresh().catch(() => {});
      }
      setIsReady(true);
    })();
  }, [applySession, refresh]);

  const authRequest = useCallback(
    async <T,>(path: string, options: RequestOptions = {}): Promise<T> => {
      let current = sessionRef.current;
      if (current && isExpired(current)) current = await refresh();
      if (!current) throw new ApiError(401, "Du er ikke logget ind.");

      try {
        return await apiRequest<T>(path, { ...options, token: current.accessToken });
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) throw error;
        // The server rejected the token early (e.g. revoked): refresh and retry once.
        const renewed = await refresh();
        if (!renewed) throw error;
        return apiRequest<T>(path, { ...options, token: renewed.accessToken });
      }
    },
    [refresh],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      isReady,
      isSignedIn: session !== null,
      user: session?.user ?? null,
      signIn: async (email, password) => {
        const result = await apiRequest<Session>("/auth/login", {
          method: "POST",
          body: { email, password },
        });
        applySession(await saveSession(result));
      },
      signOut: async () => {
        await clearSession();
        applySession(null);
      },
      authRequest,
    }),
    [isReady, session, applySession, authRequest],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
