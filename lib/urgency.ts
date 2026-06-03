import { UrgencyLevel } from "./types";

export function getUrgency(dueDate: string, isComplete: boolean): UrgencyLevel {
  if (isComplete) return "complete";

  const now = new Date();
  const due = new Date(dueDate);
  const ms = due.getTime() - now.getTime();
  const hours = ms / (1000 * 60 * 60);
  const days = hours / 24;

  if (ms < 0) return "overdue";
  if (hours <= 24) return "today";
  if (days <= 3) return "soon";
  if (days <= 7) return "week";
  return "later";
}

export function getTimeRemaining(dueDate: string, isComplete: boolean): string {
  if (isComplete) return "Completed";

  const now = new Date();
  const due = new Date(dueDate);
  const ms = due.getTime() - now.getTime();

  if (ms < 0) {
    const abs = Math.abs(ms);
    const mins = Math.floor(abs / 60000);
    const hrs = Math.floor(abs / 3600000);
    const days = Math.floor(abs / 86400000);
    if (mins < 60) return `${mins}m overdue`;
    if (hrs < 24) return `${hrs}h overdue`;
    return `${days}d overdue`;
  }

  const mins = Math.floor(ms / 60000);
  const hrs = Math.floor(ms / 3600000);
  const days = Math.floor(ms / 86400000);

  if (mins < 60) return `${mins}m left`;
  if (hrs < 24) return `${hrs}h left`;
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

export function formatDueDate(dueDate: string): string {
  const due = new Date(dueDate);
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const time = due.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const dueStr = due.toDateString();

  if (dueStr === now.toDateString()) return `Today at ${time}`;
  if (dueStr === tomorrow.toDateString()) return `Tomorrow at ${time}`;

  const sameYear = due.getFullYear() === now.getFullYear();
  const date = due.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  return `${date} at ${time}`;
}
