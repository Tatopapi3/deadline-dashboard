import { RecurringInterval } from "./types";

export const RECURRING_LABELS: Record<RecurringInterval, string> = {
  none: "No repeat",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};

export function getNextOccurrence(
  dueDate: string,
  interval: RecurringInterval
): string | null {
  if (interval === "none") return null;

  const d = new Date(dueDate);

  switch (interval) {
    case "daily":
      d.setDate(d.getDate() + 1);
      break;
    case "weekly":
      d.setDate(d.getDate() + 7);
      break;
    case "monthly":
      d.setMonth(d.getMonth() + 1);
      break;
    case "yearly":
      d.setFullYear(d.getFullYear() + 1);
      break;
  }

  return d.toISOString();
}
