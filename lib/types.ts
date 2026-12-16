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

export interface UrgencyConfig {
  label: string;
  emoji: string;
  cardClass: string;
  badgeClass: string;
  dotClass: string;
  textClass: string;
}

export const URGENCY_CONFIG: Record<UrgencyLevel, UrgencyConfig> = {
  overdue: {
    label: "Overdue",
    emoji: "🔴",
    cardClass:
      "border-red-200 dark:border-red-800/60 bg-red-50/80 dark:bg-red-950/20",
    badgeClass:
      "bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300",
    dotClass: "bg-red-500",
    textClass: "text-red-600 dark:text-red-400",
  },
  today: {
    label: "Due Today",
    emoji: "🟠",
    cardClass:
      "border-orange-200 dark:border-orange-800/60 bg-orange-50/80 dark:bg-orange-950/20",
    badgeClass:
      "bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300",
    dotClass: "bg-orange-500",
    textClass: "text-orange-600 dark:text-orange-400",
  },
  soon: {
    label: "Due Soon",
    emoji: "🟡",
    cardClass:
      "border-yellow-200 dark:border-yellow-800/60 bg-yellow-50/80 dark:bg-yellow-950/20",
    badgeClass:
      "bg-yellow-100 dark:bg-yellow-900/50 text-yellow-700 dark:text-yellow-300",
    dotClass: "bg-yellow-500",
    textClass: "text-yellow-600 dark:text-yellow-400",
  },
  week: {
    label: "This Week",
    emoji: "🔵",
    cardClass:
      "border-blue-200 dark:border-blue-800/60 bg-blue-50/80 dark:bg-blue-950/20",
    badgeClass:
      "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300",
    dotClass: "bg-blue-500",
    textClass: "text-blue-600 dark:text-blue-400",
  },
  later: {
    label: "Upcoming",
    emoji: "🟢",
    cardClass:
      "border-green-200 dark:border-green-800/60 bg-green-50/80 dark:bg-green-950/20",
    badgeClass:
      "bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300",
    dotClass: "bg-green-500",
    textClass: "text-green-600 dark:text-green-400",
  },
  complete: {
    label: "Completed",
    emoji: "✅",
    cardClass:
      "border-slate-100 dark:border-slate-700/50 bg-slate-50/60 dark:bg-slate-800/20 opacity-60",
    badgeClass: "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400",
    dotClass: "bg-slate-400",
    textClass: "text-slate-400 dark:text-slate-500",
  },
};
