import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/** What the backend's POST /auth/login answers with. */
export type Session = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: { id: string; email: string };
};

/** A session plus when its access token stops working (ms since 1970). */
export type StoredSession = Session & { expiresAt: number };

const KEY = "hittegods.session";

// SecureStore (Keychain / Keystore) doesn't exist on web, so use localStorage there.
const storage = {
  get: async (): Promise<string | null> => {
    if (Platform.OS !== "web") return SecureStore.getItemAsync(KEY);
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  },
  set: async (value: string) => {
    if (Platform.OS !== "web") return SecureStore.setItemAsync(KEY, value);
    try {
      localStorage.setItem(KEY, value);
    } catch {}
  },
  remove: async () => {
    if (Platform.OS !== "web") return SecureStore.deleteItemAsync(KEY);
    try {
      localStorage.removeItem(KEY);
    } catch {}
  },
};

export async function saveSession(session: Session): Promise<StoredSession> {
  const stored: StoredSession = {
    ...session,
    expiresAt: Date.now() + session.expiresIn * 1000,
  };
  await storage.set(JSON.stringify(stored));
  return stored;
}

export async function loadSession(): Promise<StoredSession | null> {
  try {
    const raw = await storage.get();
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  try {
    await storage.remove();
  } catch {}
}
