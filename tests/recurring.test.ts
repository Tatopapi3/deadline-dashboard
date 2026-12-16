import { describe, expect, it } from "vitest";
import { addInterval, getNextOccurrence, nextRecurringInput } from "@/lib/recurring";
import { at, dl, hasDst } from "./helpers";

const next = (due: Date, interval: Parameters<typeof getNextOccurrence>[1], after?: Date) => {
  const r = getNextOccurrence(due.toISOString(), interval, after);
  return r ? new Date(r) : null;
};
const same = (a: Date | null, b: Date) => expect(a?.getTime()).toBe(b.getTime());

describe("getNextOccurrence", () => {
  it("none -> null, and an unreadable date -> null", () => {
    expect(getNextOccurrence(at(2026, 1, 1).toISOString(), "none")).toBeNull();
    expect(getNextOccurrence("garbage", "daily")).toBeNull();
  });

  it("daily and weekly, across month and year ends", () => {
    same(next(at(2026, 12, 31, 9), "daily"), at(2027, 1, 1, 9));
    same(next(at(2026, 2, 28, 9), "daily"), at(2026, 3, 1, 9));
    same(next(at(2026, 12, 29, 9), "weekly"), at(2027, 1, 5, 9));
  });

  it("monthly keeps the day: Jan 31 -> Feb 28 (it used to overflow into March 3)", () => {
    same(next(at(2026, 1, 31, 9), "monthly"), at(2026, 2, 28, 9));
    same(next(at(2026, 1, 30, 9), "monthly"), at(2026, 2, 28, 9));
  });

  it("monthly in a leap year: Jan 31 -> Feb 29", () => {
    same(next(at(2028, 1, 31, 9), "monthly"), at(2028, 2, 29, 9));
  });

  it("monthly rolls over the year: Dec 15 -> Jan 15", () => {
    same(next(at(2026, 12, 15, 9), "monthly"), at(2027, 1, 15, 9));
  });

  it("yearly: Feb 29 -> Feb 28 in a common year; Mar 5 stays Mar 5", () => {
    same(next(at(2028, 2, 29, 9), "yearly"), at(2029, 2, 28, 9));
    same(next(at(2026, 3, 5, 9), "yearly"), at(2027, 3, 5, 9));
  });

  it("keeps the wall-clock time across a DST change (9:00 stays 9:00)", () => {
    if (!hasDst) return;
    // US DST starts Sun Mar 8 2026 and ends Sun Nov 1 2026
    same(next(at(2026, 3, 7, 9), "daily"), at(2026, 3, 8, 9));
    same(next(at(2026, 10, 31, 9), "daily"), at(2026, 11, 1, 9));
    same(next(at(2026, 3, 1, 9), "weekly"), at(2026, 3, 8, 9));
    same(next(at(2026, 2, 15, 9), "monthly"), at(2026, 3, 15, 9));
  });

  it("with `after`, skips occurrences that are already in the past", () => {
    const due = at(2026, 1, 10, 9);
    same(next(due, "monthly", at(2026, 4, 20)), at(2026, 5, 10, 9));
    same(next(due, "daily", at(2026, 1, 20, 12)), at(2026, 1, 21, 9));
    same(next(due, "weekly", at(2026, 1, 10, 8)), at(2026, 1, 17, 9)); // not overdue yet: plain next
    same(next(due, "weekly", due), at(2026, 1, 17, 9)); // an occurrence exactly at `after` counts as past
  });

  it("stays anchored to the original day while skipping (Jan 31 monthly, after April)", () => {
    same(next(at(2026, 1, 31, 9), "monthly", at(2026, 4, 1)), at(2026, 4, 30, 9));
    same(next(at(2026, 1, 31, 9), "monthly", at(2026, 4, 30, 9)), at(2026, 5, 31, 9));
  });

  it("does not loop forever for a very old daily deadline", () => {
    const r = next(at(2000, 1, 1, 9), "daily", at(2026, 1, 1));
    expect(r).not.toBeNull();
    expect(r!.getTime()).toBeGreaterThan(at(2000, 1, 1).getTime());
  });
});

describe("addInterval", () => {
  it("n = 0 is the anchor, negative n goes back", () => {
    same(addInterval(at(2026, 5, 31, 9), "monthly", 0), at(2026, 5, 31, 9));
    same(addInterval(at(2026, 3, 31, 9), "monthly", -1), at(2026, 2, 28, 9));
  });
});

describe("nextRecurringInput (what completing creates)", () => {
  const now = at(2026, 3, 10, 12);
  it("is null for one-off deadlines", () => {
    expect(nextRecurringInput(dl({ recurring: "none" }), now)).toBeNull();
  });

  it("copies the deadline, resets completion and never inherits a snooze", () => {
    const d = dl({ recurring: "monthly", dueDate: at(2026, 3, 10, 9).toISOString(), notes: "bank app", snoozedUntil: at(2026, 3, 10, 15).toISOString(), reminderDaysBefore: 3 });
    const n = nextRecurringInput(d, now)!;
    expect(n).toMatchObject({ title: "Pay rent", category: "Bills", notes: "bank app", recurring: "monthly", reminderDaysBefore: 3, isComplete: false });
    expect(new Date(n.dueDate).getTime()).toBe(at(2026, 4, 10, 9).getTime());
    expect("snoozedUntil" in n).toBe(false);
  });

  it("completing a long-overdue monthly bill does not spawn another overdue one", () => {
    const d = dl({ recurring: "monthly", dueDate: at(2025, 11, 10, 9).toISOString() });
    expect(new Date(nextRecurringInput(d, now)!.dueDate).getTime()).toBe(at(2026, 4, 10, 9).getTime());
  });
});
