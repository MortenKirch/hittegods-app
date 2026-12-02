import type { ItemStatus } from "@/lib/items-api";

/** One conversation in the inbox, as GET /conversations sends it. */
export type ConversationSummary = {
  id: string;
  itemId: string;
  itemTitle: string;
  itemType: "lost" | "found" | "";
  /** True: the item is mine, the other person wrote to me. */
  iOwnItem: boolean;
  otherName: string;
  /** The newest message, or null if none has been sent yet. */
  lastBody: string | null;
  lastFromMe: boolean;
  lastMessageAt: string | null;
  /** Messages to me that I haven't read. */
  unread: number;
};

/** One message in a conversation. */
export type ChatMessage = {
  id: string;
  body: string;
  fromMe: boolean;
  createdAt: string;
  /** When the other person read it, or null. */
  readAt: string | null;
};

/** One conversation with its messages, as GET /conversations/{id} sends it. */
export type ConversationDetail = {
  id: string;
  itemId: string;
  itemTitle: string;
  itemType: "lost" | "found" | "";
  otherName: string;
  messages: ChatMessage[];
};

/** The backend's "lost"/"found" as the app's "tabt"/"fundet". */
export const toStatus = (type: string): ItemStatus => (type === "found" ? "fundet" : "tabt");

const time = new Intl.DateTimeFormat("da-DK", { hour: "2-digit", minute: "2-digit" });
const dayMonth = new Intl.DateTimeFormat("da-DK", { day: "numeric", month: "short" });
const dayMonthLong = new Intl.DateTimeFormat("da-DK", { day: "numeric", month: "long" });

const isToday = (date: Date) => date.toDateString() === new Date().toDateString();

/** "12.13" today, otherwise "2. okt." (the inbox). */
export function listDate(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  return isToday(date) ? time.format(date) : dayMonth.format(date);
}

/** "12.13" (under each message). */
export const messageTime = (iso: string) => time.format(new Date(iso));

/** "I dag" or "2. oktober" (the date chip above a day's messages). */
export function dayLabel(iso: string) {
  const date = new Date(iso);
  return isToday(date) ? "I dag" : dayMonthLong.format(date);
}

/** Same calendar day? Used to show a date chip when the day changes. */
export const sameDay = (a: string, b: string) =>
  new Date(a).toDateString() === new Date(b).toDateString();

// Avatar colors, picked from the name so the same person always gets the same color.
const AVATAR_COLORS = ["#5B8F4E", "#4E3123", "#2B5F82", "#B4552F", "#8A5A9E", "#3E7C7B"];

export function avatarColor(name: string) {
  let sum = 0;
  for (const char of name) sum += char.charCodeAt(0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}
