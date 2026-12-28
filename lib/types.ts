export type RecurringInterval = "none" | "daily" | "weekly" | "monthly" | "yearly";
export type UrgencyLevel = "overdue" | "today" | "soon" | "week" | "later" | "complete";

export interface Deadline {
  id: string;
  title: string;
  category: string;
  dueDate: string;       // ISO 8601
  notes?: string;
  isComplete: boolean;
  recurring: RecurringInterval;
  reminderDaysBefore: number; // 0 = off, 1/3/7 = days before
  /** ISO 8601. While in the future the reminder is postponed to this moment (see lib/reminders.ts). */
  snoozedUntil?: string;
  createdAt: string;    // ISO 8601
  updatedAt: string;    // ISO 8601
}

export type DeadlineInput = Omit<Deadline, "id" | "createdAt" | "updatedAt">;

export const DEFAULT_CATEGORIES = [
  "Bills",
  "Subscriptions",
  "School",
  "Work",
  "Personal",
  "Renewal",
] as const;
export type DefaultCategory = (typeof DEFAULT_CATEGORIES)[number];

export type UrgencyIconKey = "overdue" | "today" | "soon" | "week" | "later" | "complete";

/** Colour comes from the .urg-* classes in globals.css (a colour-blind-safe scale); the icon and label repeat the meaning. */
export interface UrgencyConfig {
  label: string;
  /** Short word used in dense places (pills, legend). */
  short: string;
  icon: UrgencyIconKey;
  /** Sets --u, --u-soft and --u-ink for everything inside. */
  cls: string;
}

export const URGENCY_CONFIG: Record<UrgencyLevel, UrgencyConfig> = {
  overdue: { label: "Overdue", short: "Overdue", icon: "overdue", cls: "urg-overdue" },
  today: { label: "Due today", short: "Today", icon: "today", cls: "urg-today" },
  soon: { label: "Due soon", short: "Soon", icon: "soon", cls: "urg-soon" },
  week: { label: "This week", short: "This week", icon: "week", cls: "urg-week" },
  later: { label: "Upcoming", short: "Later", icon: "later", cls: "urg-later" },
  complete: { label: "Completed", short: "Done", icon: "complete", cls: "urg-complete" },
};

export const URGENCY_ORDER: Exclude<UrgencyLevel, "complete">[] = ["overdue", "today", "soon", "week", "later"];
