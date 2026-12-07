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
  refresh: () => void;
  markAllRead: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(
  null,
);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { isSignedIn, authRequest } = useAuth();
  const [notifications, setNotifications] = useState<SavedNotification[]>([]);

  const refresh = useCallback(() => {
    authRequest<SavedNotification[]>("/me/notifications")
      .then(setNotifications)
      .catch(() => {});
  }, [authRequest]);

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
      refresh,
      markAllRead,
    }),
    [isSignedIn, notifications, refresh, markAllRead],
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
