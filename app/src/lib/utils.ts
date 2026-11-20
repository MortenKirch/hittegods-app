export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

const MONTHS = [
  "jan.",
  "feb.",
  "mar.",
  "apr.",
  "maj",
  "jun.",
  "jul.",
  "aug.",
  "sep.",
  "okt.",
  "nov.",
  "dec.",
];

/** "I dag, 10.42", "I går, 17.20", "24. okt." or "24. okt. 2025" (another year). */
export function formatDate(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  const time = `${date.getHours()}.${String(date.getMinutes()).padStart(2, "0")}`;

  const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);

  if (daysAgo === 0) return `I dag, ${time}`;
  if (daysAgo === 1) return `I går, ${time}`;
  const dayMonth = `${date.getDate()}. ${MONTHS[date.getMonth()]}`;
  return date.getFullYear() === now.getFullYear()
    ? dayMonth
    : `${dayMonth} ${date.getFullYear()}`;
}
