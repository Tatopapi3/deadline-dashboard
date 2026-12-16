import { Deadline, DeadlineInput, RecurringInterval } from "./types";

export const RECURRING_LABELS: Record<RecurringInterval, string> = {
  none: "No repeat",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};

const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

/**
 * The n-th occurrence after `anchor`, keeping the wall-clock time (so a 9:00 deadline stays at 9:00 across DST).
 * Monthly/yearly occurrences are anchored to the ORIGINAL day: Jan 31 -> Feb 28 -> Mar 31 (not Mar 3, and not
 * stuck on the 28th forever); Feb 29 -> Feb 28 in common years and Feb 29 again in the next leap year.
 */
export function addInterval(anchor: Date, interval: Exclude<RecurringInterval, "none">, n: number): Date {
  const y = anchor.getFullYear();
  const m = anchor.getMonth();
  const d = anchor.getDate();
  const h = anchor.getHours();
  const mi = anchor.getMinutes();
  const s = anchor.getSeconds();
  const ms = anchor.getMilliseconds();

  switch (interval) {
    case "daily":
      return new Date(y, m, d + n, h, mi, s, ms);
    case "weekly":
      return new Date(y, m, d + 7 * n, h, mi, s, ms);
    case "monthly": {
      const total = m + n;
      const ty = y + Math.floor(total / 12);
      const tm = ((total % 12) + 12) % 12;
      return new Date(ty, tm, Math.min(d, daysInMonth(ty, tm)), h, mi, s, ms);
    }
    case "yearly": {
      const ty = y + n;
      return new Date(ty, m, Math.min(d, daysInMonth(ty, m)), h, mi, s, ms);
    }
  }
}

/**
 * The next occurrence after `dueDate`. When `after` is given (completing a long-overdue deadline), occurrences
 * that are already in the past are skipped so you don't get a new item that is instantly overdue.
 */
export function getNextOccurrence(dueDate: string, interval: RecurringInterval, after?: Date): string | null {
  if (interval === "none") return null;
  const anchor = new Date(dueDate);
  if (Number.isNaN(anchor.getTime())) return null;

  let n = 1;
  let next = addInterval(anchor, interval, n);
  while (after && next.getTime() <= after.getTime() && n < 20000) {
    n++;
    next = addInterval(anchor, interval, n);
  }
  return next.toISOString();
}

/** What completing a recurring deadline should create next (or null for one-off deadlines). */
export function nextRecurringInput(d: Deadline, now: Date = new Date()): DeadlineInput | null {
  const dueDate = getNextOccurrence(d.dueDate, d.recurring, now);
  if (!dueDate) return null;
  return {
    title: d.title,
    category: d.category,
    dueDate,
    notes: d.notes,
    isComplete: false,
    recurring: d.recurring,
    reminderDaysBefore: d.reminderDaysBefore,
  };
}
