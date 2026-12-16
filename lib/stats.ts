import type { Deadline } from "./types";
import { getUrgency } from "./urgency";

export interface Stats {
  total: number;
  today: number;
  week: number;
  overdue: number;
}

/**
 * The numbers on the summary cards. They are derived from getUrgency() so each count always equals the
 * list you get by clicking the card (it used to count overdue items as "this week" and "today" by a different rule).
 */
export function computeStats(deadlines: Deadline[], now: Date = new Date()): Stats {
  const active = deadlines.filter((d) => !d.isComplete);
  const levels = active.map((d) => getUrgency(d.dueDate, false, now));
  return {
    total: active.length,
    today: levels.filter((l) => l === "today").length,
    week: levels.filter((l) => l === "today" || l === "soon" || l === "week").length,
    overdue: levels.filter((l) => l === "overdue").length,
  };
}
