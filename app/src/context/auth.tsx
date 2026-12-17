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

type RequestOptions = Omit<
  NonNullable<Parameters<typeof apiRequest>[1]>,
  "token"
>;

type AuthContextValue = {
  isReady: boolean;

  isSignedIn: boolean;
  user: Session["user"] | null;

  signIn: (email: string, password: string) => Promise<void>;

  /** Creates the account. The backend mails a confirmation link; log in after confirming. */
  signUp: (fullName: string, email: string, password: string) => Promise<void>;
  /** Mails a reset link. Answers the same whether or not the e-mail has an account. */
  requestPasswordReset: (email: string) => Promise<void>;
  signOut: () => Promise<void>;

  authRequest: <T>(path: string, options?: RequestOptions) => Promise<T>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const EXPIRY_MARGIN_MS = 60_000;

const isExpired = (session: StoredSession) =>
  session.expiresAt - EXPIRY_MARGIN_MS <= Date.now();

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);

  const sessionRef = useRef<StoredSession | null>(null);
  const refreshing = useRef<Promise<StoredSession | null> | null>(null);

  const applySession = useCallback((next: StoredSession | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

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

  useEffect(() => {
    (async () => {
      const saved = await loadSession();
      if (saved) {
        applySession(saved);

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
        return await apiRequest<T>(path, {
          ...options,
          token: current.accessToken,
        });
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) throw error;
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
      signUp: async (fullName, email, password) => {
        await apiRequest("/auth/signup", {
          method: "POST",
          body: { fullName, email, password, source: "app" },
        });
      },
      requestPasswordReset: async (email) => {
        await apiRequest("/auth/password-reset", {
          method: "POST",
          body: { email, source: "app" },
        });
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
