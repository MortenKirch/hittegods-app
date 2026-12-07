import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/context/auth";
import { useConversationsContext } from "@/context/conversations";
import type { ChatMessage, ConversationDetail } from "@/lib/messages-api";

const POLL_MS = 4000;

export function useConversations() {
  const { conversations, error, refresh } = useConversationsContext();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  return { conversations, loading: conversations === null && !error, error };
}

export function useConversation(id: string) {
  const { authRequest } = useAuth();

  const { refresh: refreshInbox } = useConversationsContext();
  const [conversation, setConversation] = useState<ConversationDetail | null>(
    null,
  );
  const [error, setError] = useState(false);

  useEffect(() => {
    let current = true;

    const load = () =>
      authRequest<ConversationDetail>(`/conversations/${id}`)
        .then((result) => {
          if (!current) return;
          setConversation(result);
          setError(false);
          const unread = result.messages.some(
            (m) => !m.fromMe && m.readAt === null,
          );
          if (unread) {
            authRequest(`/conversations/${id}/read`, { method: "POST" })
              .then(refreshInbox)
              .catch(() => {});
          }
        })
        .catch(() => current && setError(true));

    load();

    const timer = setInterval(load, POLL_MS);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [authRequest, id, refreshInbox]);

  const send = useCallback(
    async (body: string) => {
      const message = await authRequest<ChatMessage>(
        `/conversations/${id}/messages`,
        {
          method: "POST",
          body: { body },
        },
      );
      setConversation((c) =>
        c ? { ...c, messages: [...c.messages, message] } : c,
      );
    },
    [authRequest, id],
  );

  return { conversation, error, send };
}
