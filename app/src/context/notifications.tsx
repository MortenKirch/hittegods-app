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

/** How often saved notifications are fetched in the background (ms). */
const REFRESH_MS = 30_000;

/**
 * A saved notification from GET /me/notifications, e.g. "Din genstand er
 * markeret som løst". (Message notifications come from the conversations.)
 */
export type SavedNotification = {
  id: string;
  type: "item_resolved" | "item_deleted";
  title: string;
  body: string;
  itemId: string | null;
  createdAt: string;
};

type NotificationsContextValue = {
  /** Unread saved notifications, newest first. */
  notifications: SavedNotification[];
  refresh: () => void;
  /** Marks them all as seen, e.g. after the user has looked at the list. */
  markAllRead: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { isSignedIn, authRequest } = useAuth();
  const [notifications, setNotifications] = useState<SavedNotification[]>([]);

  const refresh = useCallback(() => {
    authRequest<SavedNotification[]>("/me/notifications")
      .then(setNotifications)
      .catch(() => {
        // Keep what is shown; the next refresh tries again.
      });
  }, [authRequest]);

  const markAllRead = useCallback(() => {
    // Gone from the list right away; the backend is told in the background.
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
      // After logging out, the previous user's notifications are not shown.
      notifications: isSignedIn ? notifications : [],
      refresh,
      markAllRead,
    }),
    [isSignedIn, notifications, refresh, markAllRead],
  );

  return <NotificationsContext value={value}>{children}</NotificationsContext>;
}

export function useNotifications() {
  const value = use(NotificationsContext);
  if (!value) throw new Error("useNotifications must be used inside NotificationsProvider");
  return value;
}
