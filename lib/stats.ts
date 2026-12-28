import type { Deadline, UrgencyLevel } from "./types";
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

/** How many open deadlines are in each urgency level (drives the segmented summary bar). */
export function countByUrgency(deadlines: Deadline[], now: Date = new Date()): Record<Exclude<UrgencyLevel, "complete">, number> {
  const out = { overdue: 0, today: 0, soon: 0, week: 0, later: 0 };
  for (const d of deadlines) {
    if (d.isComplete) continue;
    const level = getUrgency(d.dueDate, false, now);
    if (level !== "complete") out[level]++;
  }
  return out;
}

/** The open deadline that needs you first: the earliest due date (overdue ones come first). Unreadable dates are ignored. */
export function nextUp(deadlines: Deadline[]): Deadline | null {
  let best: Deadline | null = null;
  let bestT = Infinity;
  for (const d of deadlines) {
    if (d.isComplete) continue;
    const t = Date.parse(d.dueDate);
    if (Number.isNaN(t)) continue;
    if (t < bestT || (t === bestT && best && d.createdAt < best.createdAt)) { best = d; bestT = t; }
  }
  return best;
}
