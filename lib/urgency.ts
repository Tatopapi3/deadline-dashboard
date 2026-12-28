import { UrgencyLevel } from "./types";

const DAY_MS = 86_400_000;

function sameLocalDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/**
 * How urgent a deadline is. "today" means the same calendar day (local time) and not yet passed, so it always
 * matches the "Due Today" summary count; later buckets are measured in whole elapsed time.
 * `now` is injectable so the boundaries can be tested.
 */
export function getUrgency(dueDate: string, isComplete: boolean, now: Date = new Date()): UrgencyLevel {
  if (isComplete) return "complete";

  const due = new Date(dueDate);
  const ms = due.getTime() - now.getTime();
  if (Number.isNaN(ms)) return "later"; // unreadable date: don't shout about it

  if (ms < 0) return "overdue";
  if (sameLocalDay(due, now)) return "today";
  const days = ms / DAY_MS;
  if (days <= 3) return "soon";
  if (days <= 7) return "week";
  return "later";
}

export function getTimeRemaining(dueDate: string, isComplete: boolean, now: Date = new Date()): string {
  if (isComplete) return "Completed";

  const due = new Date(dueDate);
  const ms = due.getTime() - now.getTime();
  if (Number.isNaN(ms)) return "No valid date";

  if (ms < 0) {
    const abs = Math.abs(ms);
    const mins = Math.floor(abs / 60000);
    const hrs = Math.floor(abs / 3600000);
    const days = Math.floor(abs / DAY_MS);
    if (mins < 60) return `${mins}m overdue`;
    if (hrs < 24) return `${hrs}h overdue`;
    return `${days}d overdue`;
  }

  const mins = Math.floor(ms / 60000);
  const hrs = Math.floor(ms / 3600000);
  const days = Math.floor(ms / DAY_MS);

  if (mins < 60) return `${mins}m left`;
  if (hrs < 24) return `${hrs}h left`;
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

export function formatDueDate(dueDate: string, now: Date = new Date()): string {
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return "No valid date";
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const time = due.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  if (sameLocalDay(due, now)) return `Today at ${time}`;
  if (sameLocalDay(due, tomorrow)) return `Tomorrow at ${time}`;

  const sameYear = due.getFullYear() === now.getFullYear();
  const date = due.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  return `${date} at ${time}`;
}

export interface CountdownParts {
  /** "left" before the deadline, "over" after it has passed. */
  direction: "left" | "over";
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Splits the distance to a deadline into days/hours/minutes/seconds for the live countdown. */
export function countdownParts(dueDate: string, now: Date = new Date()): CountdownParts | null {
  const ms = new Date(dueDate).getTime() - now.getTime();
  if (Number.isNaN(ms)) return null;
  const abs = Math.abs(ms);
  const total = Math.floor(abs / 1000);
  return {
    direction: ms < 0 ? "over" : "left",
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

/**
 * How much of the time between creating a deadline and its due date has been used, 0 to 1.
 * Overdue items are full; a deadline created after its due date (or with unreadable dates) counts as full too.
 */
export function timeUsed(createdAt: string, dueDate: string, now: Date = new Date()): number {
  const start = new Date(createdAt).getTime();
  const end = new Date(dueDate).getTime();
  const t = now.getTime();
  if ([start, end, t].some(Number.isNaN)) return 1;
  if (t >= end) return 1;
  if (end <= start) return 1;
  return Math.max(0, Math.min(1, (t - start) / (end - start)));
}
