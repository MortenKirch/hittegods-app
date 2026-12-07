import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/context/auth";
import type { ConversationSummary } from "@/lib/messages-api";

const REFRESH_MS = 30_000;

type ConversationsContextValue = {
  conversations: ConversationSummary[] | null;
  error: boolean;
  unreadConversations: ConversationSummary[];
  refresh: () => void;
};

const ConversationsContext = createContext<ConversationsContextValue | null>(
  null,
);

export function ConversationsProvider({ children }: { children: ReactNode }) {
  const { isSignedIn, authRequest } = useAuth();
  const [conversations, setConversations] = useState<
    ConversationSummary[] | null
  >(null);
  const [error, setError] = useState(false);

  const refresh = useCallback(() => {
    authRequest<ConversationSummary[]>("/conversations")
      .then((result) => {
        setConversations(result);
        setError(false);
      })
      .catch(() => setError(true));
  }, [authRequest]);

  useEffect(() => {
    if (!isSignedIn) return;
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [isSignedIn, refresh]);

  const value = useMemo(() => {
    const shown = isSignedIn ? conversations : null;
    return {
      conversations: shown,
      error,
      unreadConversations: (shown ?? []).filter((c) => c.unread > 0),
      refresh,
    };
  }, [isSignedIn, conversations, error, refresh]);

  return <ConversationsContext value={value}>{children}</ConversationsContext>;
}

export function useConversationsContext() {
  const value = use(ConversationsContext);
  if (!value)
    throw new Error(
      "useConversationsContext must be used inside ConversationsProvider",
    );
  return value;
}
