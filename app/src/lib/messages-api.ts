import type { ItemStatus } from "@/lib/items-api";

export type ItemLifecycle = "active" | "resolved" | "archived";

export function endedText(status: ItemLifecycle) {
  if (status === "resolved") return "Opslaget er markeret som løst";
  if (status === "archived") return "Opslaget er fjernet";
  return null;
}

export type ConversationSummary = {
  id: string;
  itemId: string;
  itemTitle: string;
  itemType: "lost" | "found" | "";
  itemStatus: ItemLifecycle;
  iOwnItem: boolean;
  otherName: string;
  lastBody: string | null;
  lastFromMe: boolean;
  lastMessageAt: string | null;
  unread: number;
};

export type ChatMessage = {
  id: string;
  body: string;
  fromMe: boolean;
  createdAt: string;
  readAt: string | null;
};

export type ConversationDetail = {
  id: string;
  itemId: string;
  itemTitle: string;
  itemType: "lost" | "found" | "";
  itemStatus: ItemLifecycle;
  otherName: string;
  messages: ChatMessage[];
};

export const toStatus = (type: string): ItemStatus =>
  type === "found" ? "fundet" : "tabt";

const time = new Intl.DateTimeFormat("da-DK", {
  hour: "2-digit",
  minute: "2-digit",
});
const dayMonth = new Intl.DateTimeFormat("da-DK", {
  day: "numeric",
  month: "short",
});
const dayMonthLong = new Intl.DateTimeFormat("da-DK", {
  day: "numeric",
  month: "long",
});

const isToday = (date: Date) =>
  date.toDateString() === new Date().toDateString();

export function listDate(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  return isToday(date) ? time.format(date) : dayMonth.format(date);
}

export const messageTime = (iso: string) => time.format(new Date(iso));

export function dayLabel(iso: string) {
  const date = new Date(iso);
  return isToday(date) ? "I dag" : dayMonthLong.format(date);
}

export const sameDay = (a: string, b: string) =>
  new Date(a).toDateString() === new Date(b).toDateString();

const AVATAR_COLORS = [
  "#5B8F4E",
  "#4E3123",
  "#2B5F82",
  "#B4552F",
  "#8A5A9E",
  "#3E7C7B",
];

export function avatarColor(name: string) {
  let sum = 0;
  for (const char of name) sum += char.charCodeAt(0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

export function timeAgo(iso: string | null) {
  if (!iso) return "";
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "Lige nu";
  if (minutes < 60) return `${minutes} min. siden`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "time" : "timer"} siden`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "dag" : "dage"} siden`;
}
