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
import { useOrganization } from "@/context/organization";
import type { MyInvitation } from "@/lib/invitations-api";

const REFRESH_MS = 30_000;

export type SavedNotification = {
  id: string;
  type: "item_resolved" | "item_deleted";
  title: string;
  body: string;
  itemId: string | null;
  createdAt: string;
};

type NotificationsContextValue = {
  notifications: SavedNotification[];
  /** Invitations to organizations that the user hasn't answered yet. */
  invitations: MyInvitation[];
  refresh: () => void;
  markAllRead: () => void;
  /** Accepts or declines an invitation. Throws if it failed. */
  answerInvitation: (id: string, accept: boolean) => Promise<void>;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(
  null,
);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { isSignedIn, authRequest } = useAuth();
  const { reload: reloadOrganizations } = useOrganization();
  const [notifications, setNotifications] = useState<SavedNotification[]>([]);
  const [invitations, setInvitations] = useState<MyInvitation[]>([]);

  const refresh = useCallback(() => {
    authRequest<SavedNotification[]>("/me/notifications")
      .then(setNotifications)
      .catch(() => {});
    authRequest<MyInvitation[]>("/me/invitations")
      .then(setInvitations)
      .catch(() => {});
  }, [authRequest]);

  const answerInvitation = useCallback(
    async (id: string, accept: boolean) => {
      await authRequest(`/me/invitations/${id}/${accept ? "accept" : "decline"}`, {
        method: "POST",
      });
      setInvitations((list) => list.filter((i) => i.id !== id));
      // A new membership: show the organization right away.
      if (accept) reloadOrganizations();
    },
    [authRequest, reloadOrganizations],
  );

  const markAllRead = useCallback(() => {
    setNotifications([]);
    authRequest("/me/notifications/read", { method: "POST" }).catch(() => {});
  }, [authRequest]);

  useEffect(() => {
    if (!isSignedIn) return;
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [isSignedIn, refresh]);

  const value = useMemo(
    () => ({
      notifications: isSignedIn ? notifications : [],
      invitations: isSignedIn ? invitations : [],
      refresh,
      markAllRead,
      answerInvitation,
    }),
    [isSignedIn, notifications, invitations, refresh, markAllRead, answerInvitation],
  );

  return <NotificationsContext value={value}>{children}</NotificationsContext>;
}

export function useNotifications() {
  const value = use(NotificationsContext);
  if (!value)
    throw new Error(
      "useNotifications must be used inside NotificationsProvider",
    );
  return value;
}
