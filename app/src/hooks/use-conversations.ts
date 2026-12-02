import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/context/auth";
import type { ChatMessage, ConversationDetail, ConversationSummary } from "@/lib/messages-api";

/** How often an open conversation checks for new messages (ms). */
const POLL_MS = 4000;

/**
 * The inbox. Fetched again every time the screen is shown, so it's up to date
 * after reading or writing in a conversation.
 */
export function useConversations() {
  const { authRequest } = useAuth();
  const [conversations, setConversations] = useState<ConversationSummary[] | null>(null);
  const [error, setError] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let current = true;
      authRequest<ConversationSummary[]>("/conversations")
        .then((result) => {
          if (!current) return;
          setConversations(result);
          setError(false);
        })
        .catch(() => current && setError(true));
      return () => {
        current = false;
      };
    }, [authRequest]),
  );

  return { conversations, loading: conversations === null && !error, error };
}

/**
 * One conversation. Checks for new messages every few seconds while it's
 * open, and marks the other person's messages as read.
 */
export function useConversation(id: string) {
  const { authRequest } = useAuth();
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
          if (unread) authRequest(`/conversations/${id}/read`, { method: "POST" }).catch(() => {});
        })
        .catch(() => current && setError(true));

    load();
    // Simple "live" updates: ask again every few seconds.
    const timer = setInterval(load, POLL_MS);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [authRequest, id]);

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
