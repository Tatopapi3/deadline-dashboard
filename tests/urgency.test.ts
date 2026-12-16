import { describe, expect, it } from "vitest";
import { formatDueDate, getTimeRemaining, getUrgency } from "@/lib/urgency";
import { computeStats } from "@/lib/stats";
import { at, dl } from "./helpers";

const NOW = at(2026, 3, 10, 9, 0); // Tue Mar 10 2026, 09:00 local
const iso = (d: Date) => d.toISOString();
const plus = (ms: number) => iso(new Date(NOW.getTime() + ms));
const H = 3_600_000;
const D = 24 * H;

describe("getUrgency", () => {
  it("completed wins over everything, even a past date", () => {
    expect(getUrgency(plus(-5 * D), true, NOW)).toBe("complete");
  });

  it("overdue is strictly before now; due this very moment is still today", () => {
    expect(getUrgency(plus(-1), false, NOW)).toBe("overdue");
    expect(getUrgency(plus(0), false, NOW)).toBe("today");
  });

  it("today means the same calendar day, until midnight", () => {
    expect(getUrgency(iso(at(2026, 3, 10, 23, 59)), false, NOW)).toBe("today");
    expect(getUrgency(iso(at(2026, 3, 11, 0, 0)), false, NOW)).toBe("soon");
  });

  it("tomorrow morning is NOT 'today' even though it is under 24 hours away (matches the Due Today count)", () => {
    const lateNow = at(2026, 3, 10, 20, 0);
    expect(getUrgency(iso(at(2026, 3, 11, 8, 0)), false, lateNow)).toBe("soon");
  });

  it("soon <= 3 days, week <= 7 days, later beyond", () => {
    expect(getUrgency(plus(3 * D), false, NOW)).toBe("soon");
    expect(getUrgency(plus(3 * D + 1), false, NOW)).toBe("week");
    expect(getUrgency(plus(7 * D), false, NOW)).toBe("week");
    expect(getUrgency(plus(7 * D + 1), false, NOW)).toBe("later");
  });

  it("an unreadable date does not crash or shout", () => {
    expect(getUrgency("not a date", false, NOW)).toBe("later");
    expect(getTimeRemaining("not a date", false, NOW)).toBe("No valid date");
    expect(formatDueDate("not a date", NOW)).toBe("No valid date");
  });
});

describe("getTimeRemaining", () => {
  it("formats minutes, hours, days remaining", () => {
    expect(getTimeRemaining(plus(59 * 60_000), false, NOW)).toBe("59m left");
    expect(getTimeRemaining(plus(H), false, NOW)).toBe("1h left");
    expect(getTimeRemaining(plus(23 * H + 59 * 60_000), false, NOW)).toBe("23h left");
    expect(getTimeRemaining(plus(D), false, NOW)).toBe("1 day left");
    expect(getTimeRemaining(plus(2 * D + H), false, NOW)).toBe("2 days left");
  });

  it("formats how overdue", () => {
    expect(getTimeRemaining(plus(-30 * 60_000), false, NOW)).toBe("30m overdue");
    expect(getTimeRemaining(plus(-5 * H), false, NOW)).toBe("5h overdue");
    expect(getTimeRemaining(plus(-3 * D), false, NOW)).toBe("3d overdue");
  });

  it("says Completed for completed items", () => {
    expect(getTimeRemaining(plus(-D), true, NOW)).toBe("Completed");
  });
});

describe("formatDueDate", () => {
  it("says Today / Tomorrow, else the date (with the year only when it differs)", () => {
    expect(formatDueDate(iso(at(2026, 3, 10, 17, 0)), NOW)).toMatch(/^Today at /);
    expect(formatDueDate(iso(at(2026, 3, 11, 9, 0)), NOW)).toMatch(/^Tomorrow at /);
    expect(formatDueDate(iso(at(2026, 5, 2, 9, 0)), NOW)).toMatch(/^May 2 at /);
    expect(formatDueDate(iso(at(2027, 5, 2, 9, 0)), NOW)).toMatch(/^May 2, 2027 at /);
  });

  it("'Tomorrow' works across month and year ends", () => {
    expect(formatDueDate(iso(at(2026, 4, 1, 9, 0)), at(2026, 3, 31, 12))).toMatch(/^Tomorrow at /);
    expect(formatDueDate(iso(at(2027, 1, 1, 9, 0)), at(2026, 12, 31, 12))).toMatch(/^Tomorrow at /);
  });
});

describe("computeStats (summary cards)", () => {
  const list = [
    dl({ id: "a", dueDate: plus(-2 * D) }), // overdue
    dl({ id: "b", dueDate: iso(at(2026, 3, 10, 17)) }), // today
    dl({ id: "c", dueDate: plus(2 * D) }), // soon
    dl({ id: "d", dueDate: plus(6 * D) }), // week
    dl({ id: "e", dueDate: plus(30 * D) }), // later
    dl({ id: "f", dueDate: plus(-9 * D), isComplete: true }), // completed: ignored
  ];

  it("counts what the cards promise", () => {
    expect(computeStats(list, NOW)).toEqual({ total: 5, today: 1, week: 3, overdue: 1 });
  });

  it("every card count equals the number of items its filter shows (overdue is not 'this week')", () => {
    const urg = list.filter((d) => !d.isComplete).map((d) => getUrgency(d.dueDate, false, NOW));
    const s = computeStats(list, NOW);
    expect(s.today).toBe(urg.filter((u) => u === "today").length);
    expect(s.week).toBe(urg.filter((u) => ["today", "soon", "week"].includes(u)).length);
    expect(s.overdue).toBe(urg.filter((u) => u === "overdue").length);
  });

  it("handles an empty list", () => {
    expect(computeStats([], NOW)).toEqual({ total: 0, today: 0, week: 0, overdue: 0 });
  });
});
