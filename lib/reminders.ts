import type { Deadline, DeadlineInput } from "./types";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** Largest delay setTimeout accepts (about 24.8 days); anything longer fires immediately, so long waits are chunked. */
export const MAX_TIMEOUT = 2_147_483_647;

export type SnoozeChoice = "10m" | "1h" | "tomorrow";

export const SNOOZE_OPTIONS: { id: SnoozeChoice; label: string }[] = [
  { id: "10m", label: "10 minutes" },
  { id: "1h", label: "1 hour" },
  { id: "tomorrow", label: "Tomorrow morning" },
];

/** When a snooze choice ends. "Tomorrow morning" is 09:00 local time on the next calendar day (DST-safe). */
export function snoozeTarget(choice: SnoozeChoice, now: Date = new Date()): Date {
  switch (choice) {
    case "10m":
      return new Date(now.getTime() + 10 * MIN);
    case "1h":
      return new Date(now.getTime() + HOUR);
    case "tomorrow":
      return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0, 0);
  }
}

/**
 * The moment this deadline's reminder is (next) due, in ms, or null if it has none.
 * No reminder if the deadline is complete, reminders are off, or a snooze pushes it to/after the due time.
 */
export function reminderAt(d: Deadline): number | null {
  if (d.isComplete || d.reminderDaysBefore <= 0) return null;
  const due = Date.parse(d.dueDate);
  if (Number.isNaN(due)) return null;

  let at = due - d.reminderDaysBefore * DAY;
  if (d.snoozedUntil) {
    const until = Date.parse(d.snoozedUntil);
    if (!Number.isNaN(until)) at = Math.max(at, until);
  }
  return at >= due ? null : at;
}

/** True if snoozing makes sense right now: the reminder is active (window open, not yet due) or already snoozed. */
export function snoozeAvailable(d: Deadline, now: Date = new Date()): boolean {
  if (d.isComplete || d.reminderDaysBefore <= 0) return false;
  const due = Date.parse(d.dueDate);
  if (Number.isNaN(due) || due <= now.getTime()) return false;
  if (isSnoozed(d, now)) return true;
  const windowOpens = due - d.reminderDaysBefore * DAY;
  return windowOpens <= now.getTime();
}

export function isSnoozed(d: Deadline, now: Date = new Date()): boolean {
  if (!d.snoozedUntil) return false;
  const until = Date.parse(d.snoozedUntil);
  return !Number.isNaN(until) && until > now.getTime();
}

/** Identifies one reminder so it fires once per session; a new snooze or a new due date is a new reminder. */
export function reminderKey(d: Deadline): string {
  return `${d.id}|${d.dueDate}|${d.reminderDaysBefore}|${d.snoozedUntil ?? ""}`;
}

export interface ReminderPlan {
  /** Reminders whose time has come (and whose deadline hasn't passed): fire now. */
  fire: Deadline[];
  /** Reminders still to come, with the time they should fire. */
  later: { deadline: Deadline; at: number }[];
}

export function planReminders(deadlines: Deadline[], now: number, alreadyFired: ReadonlySet<string>): ReminderPlan {
  const plan: ReminderPlan = { fire: [], later: [] };
  for (const d of deadlines) {
    const at = reminderAt(d);
    if (at === null) continue;
    if (at <= now) {
      if (Date.parse(d.dueDate) > now && !alreadyFired.has(reminderKey(d))) plan.fire.push(d);
    } else {
      plan.later.push({ deadline: d, at });
    }
  }
  return plan;
}

/** Delay to hand to setTimeout for a reminder at `at`, plus whether the timer is only a checkpoint (re-plan when it ends). */
export function timerDelay(at: number, now: number): { delay: number; checkpoint: boolean } {
  const delay = Math.max(0, at - now);
  return delay > MAX_TIMEOUT ? { delay: MAX_TIMEOUT, checkpoint: true } : { delay, checkpoint: false };
}

/**
 * Changes to store for an edit. Moving the due date or changing the reminder lead time starts the reminder
 * afresh, so any old snooze is dropped.
 */
export function editChanges(existing: Deadline, changes: Partial<DeadlineInput>): Partial<DeadlineInput> {
  const movedDue = changes.dueDate !== undefined && changes.dueDate !== existing.dueDate;
  const movedLead = changes.reminderDaysBefore !== undefined && changes.reminderDaysBefore !== existing.reminderDaysBefore;
  return movedDue || movedLead ? { ...changes, snoozedUntil: undefined } : changes;
}
