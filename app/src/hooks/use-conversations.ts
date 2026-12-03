import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/context/auth";
import { useConversationsContext } from "@/context/conversations";
import type { ChatMessage, ConversationDetail } from "@/lib/messages-api";

/** How often an open conversation checks for new messages (ms). */
const POLL_MS = 4000;

/**
 * The inbox. The list is shared with the bell in the header (see
 * context/conversations.tsx), and fetched again every time the screen is
 * shown, so it's up to date after reading or writing in a conversation.
 */
export function useConversations() {
  const { conversations, error, refresh } = useConversationsContext();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  return { conversations, loading: conversations === null && !error, error };
}

/**
 * One conversation. Checks for new messages every few seconds while it's
 * open, and marks the other person's messages as read.
 */
export function useConversation(id: string) {
  const { authRequest } = useAuth();
  // To update the inbox and the bell's dot once the messages are read.
  const { refresh: refreshInbox } = useConversationsContext();
  const [conversation, setConversation] = useState<ConversationDetail | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let current = true;

    const load = () =>
      authRequest<ConversationDetail>(`/conversations/${id}`)
        .then((result) => {
          if (!current) return;
          setConversation(result);
          setError(false);
          // Anything new from the other person is now seen.
          const unread = result.messages.some((m) => !m.fromMe && m.readAt === null);
          if (unread) {
            authRequest(`/conversations/${id}/read`, { method: "POST" })
              .then(refreshInbox)
              .catch(() => {});
          }
        })
        .catch(() => current && setError(true));

    load();
    // Simple "live" updates: ask again every few seconds.
    const timer = setInterval(load, POLL_MS);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [authRequest, id, refreshInbox]);

  /** Sends a message and shows it right away. Throws if it couldn't be sent. */
  const send = useCallback(
    async (body: string) => {
      const message = await authRequest<ChatMessage>(`/conversations/${id}/messages`, {
        method: "POST",
        body: { body },
      });
      setConversation((c) => (c ? { ...c, messages: [...c.messages, message] } : c));
    },
    [authRequest, id],
  );

  return { conversation, error, send };
}
