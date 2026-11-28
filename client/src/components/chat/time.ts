export type ThreadGroup = "today" | "yesterday" | "week" | "older";

export const GROUP_LABELS: Record<ThreadGroup, string> = {
  today: "Today",
  yesterday: "Yesterday",
  week: "Previous 7 days",
  older: "Older",
};

export const GROUP_ORDER: ThreadGroup[] = ["today", "yesterday", "week", "older"];

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function groupFor(timestamp: number, now = Date.now()): ThreadGroup {
  const today = startOfDay(now);
  if (timestamp >= today) return "today";
  if (timestamp >= today - DAY) return "yesterday";
  if (timestamp >= today - 7 * DAY) return "week";
  return "older";
}

export function relativeLabel(timestamp: number, now = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}
