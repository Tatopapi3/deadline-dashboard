import { describe, expect, it } from "vitest";
import { MAX_TIMEOUT, editChanges, isSnoozed, planReminders, reminderAt, reminderKey, snoozeAvailable, snoozeTarget, timerDelay } from "@/lib/reminders";
import { at, dl, hasDst } from "./helpers";

const DAY = 86_400_000;
const NOW = at(2026, 3, 10, 9, 0);
const due = (d: Date) => d.toISOString();

describe("snoozeTarget", () => {
  it("10 minutes and 1 hour are plain offsets", () => {
    expect(snoozeTarget("10m", NOW).getTime() - NOW.getTime()).toBe(600_000);
    expect(snoozeTarget("1h", NOW).getTime() - NOW.getTime()).toBe(3_600_000);
  });

  it("tomorrow is 09:00 local on the next calendar day, from any time of day", () => {
    for (const now of [at(2026, 3, 10, 0, 1), at(2026, 3, 10, 9, 0), at(2026, 3, 10, 23, 59)]) {
      expect(snoozeTarget("tomorrow", now).getTime()).toBe(at(2026, 3, 11, 9, 0).getTime());
    }
  });

  it("tomorrow works across month/year ends", () => {
    expect(snoozeTarget("tomorrow", at(2026, 12, 31, 22)).getTime()).toBe(at(2027, 1, 1, 9).getTime());
    expect(snoozeTarget("tomorrow", at(2028, 2, 28, 22)).getTime()).toBe(at(2028, 2, 29, 9).getTime());
  });

  it("tomorrow is still 09:00 across a DST change", () => {
    if (!hasDst) return;
    const t = snoozeTarget("tomorrow", at(2026, 3, 7, 20));
    expect(t.getHours()).toBe(9);
    expect(t.getDate()).toBe(8);
  });
});

describe("reminderAt", () => {
  it("is the due time minus the lead time", () => {
    const d = dl({ dueDate: due(at(2026, 3, 20, 9)), reminderDaysBefore: 3 });
    expect(reminderAt(d)).toBe(at(2026, 3, 17, 9).getTime());
  });

  it("is null when complete, off, or the date is unreadable", () => {
    expect(reminderAt(dl({ isComplete: true }))).toBeNull();
    expect(reminderAt(dl({ reminderDaysBefore: 0 }))).toBeNull();
    expect(reminderAt(dl({ dueDate: "nope" }))).toBeNull();
  });

  it("a snooze postpones the reminder, but never fires it earlier than planned", () => {
    const d = dl({ dueDate: due(at(2026, 3, 20, 9)), reminderDaysBefore: 1 }); // reminder Mar 19 09:00
    expect(reminderAt({ ...d, snoozedUntil: due(at(2026, 3, 19, 15)) })).toBe(at(2026, 3, 19, 15).getTime());
    expect(reminderAt({ ...d, snoozedUntil: due(at(2026, 3, 12, 15)) })).toBe(at(2026, 3, 19, 9).getTime());
  });

  it("a snooze that runs to or past the due time means no more reminders", () => {
    const d = dl({ dueDate: due(at(2026, 3, 20, 9)), reminderDaysBefore: 1 });
    expect(reminderAt({ ...d, snoozedUntil: due(at(2026, 3, 20, 9)) })).toBeNull();
    expect(reminderAt({ ...d, snoozedUntil: due(at(2026, 3, 21, 9)) })).toBeNull();
  });

  it("ignores a corrupt snooze value", () => {
    const d = dl({ dueDate: due(at(2026, 3, 20, 9)), reminderDaysBefore: 1, snoozedUntil: "garbage" });
    expect(reminderAt(d)).toBe(at(2026, 3, 19, 9).getTime());
  });
});

describe("planReminders", () => {
  const base = dl({ id: "x", dueDate: due(at(2026, 3, 11, 9)), reminderDaysBefore: 1 }); // reminder was Mar 10 09:00 = now
  const none = new Set<string>();

  it("fires reminders whose time has come while the deadline is still ahead", () => {
    const plan = planReminders([base], NOW.getTime(), none);
    expect(plan.fire.map((d) => d.id)).toEqual(["x"]);
    expect(plan.later).toEqual([]);
  });

  it("does not fire twice, and does not fire for deadlines already past", () => {
    expect(planReminders([base], NOW.getTime(), new Set([reminderKey(base)])).fire).toEqual([]);
    expect(planReminders([base], at(2026, 3, 12).getTime(), none).fire).toEqual([]);
  });

  it("schedules future reminders", () => {
    const later = dl({ id: "y", dueDate: due(at(2026, 3, 30, 9)), reminderDaysBefore: 7 });
    const plan = planReminders([later], NOW.getTime(), none);
    expect(plan.fire).toEqual([]);
    expect(plan.later).toEqual([{ deadline: later, at: at(2026, 3, 23, 9).getTime() }]);
  });

  it("a snoozed reminder waits for the snooze, then fires once (new key per snooze)", () => {
    const snoozed = { ...base, snoozedUntil: due(at(2026, 3, 10, 9, 10)) };
    expect(planReminders([snoozed], NOW.getTime(), new Set([reminderKey(base)])).fire).toEqual([]);
    expect(planReminders([snoozed], NOW.getTime(), new Set([reminderKey(base)])).later[0].at).toBe(at(2026, 3, 10, 9, 10).getTime());
    const after = planReminders([snoozed], at(2026, 3, 10, 9, 11).getTime(), new Set([reminderKey(base)]));
    expect(after.fire.map((d) => d.id)).toEqual(["x"]);
    expect(reminderKey(snoozed)).not.toBe(reminderKey(base));
  });

  it("skips completed deadlines and ones with reminders off", () => {
    const plan = planReminders([{ ...base, isComplete: true }, { ...base, id: "z", reminderDaysBefore: 0 }], NOW.getTime(), none);
    expect(plan).toEqual({ fire: [], later: [] });
  });
});

describe("timerDelay (setTimeout overflow)", () => {
  it("passes normal delays through", () => {
    expect(timerDelay(NOW.getTime() + 5000, NOW.getTime())).toEqual({ delay: 5000, checkpoint: false });
  });

  it("a reminder 53 days away would overflow setTimeout (fires instantly): wait in chunks instead", () => {
    const r = timerDelay(NOW.getTime() + 53 * DAY, NOW.getTime());
    expect(r).toEqual({ delay: MAX_TIMEOUT, checkpoint: true });
    expect(MAX_TIMEOUT).toBe(2 ** 31 - 1);
  });

  it("never returns a negative delay", () => {
    expect(timerDelay(NOW.getTime() - 5, NOW.getTime()).delay).toBe(0);
  });
});

describe("snooze availability and edits", () => {
  const d = dl({ dueDate: due(at(2026, 3, 11, 9)), reminderDaysBefore: 1 });

  it("available once the reminder window is open and the deadline is still ahead", () => {
    expect(snoozeAvailable(d, NOW)).toBe(true);
  });

  it("not available before the window opens, after the due time, when done or with reminders off", () => {
    expect(snoozeAvailable({ ...d, dueDate: due(at(2026, 4, 30, 9)) }, NOW)).toBe(false);
    expect(snoozeAvailable(d, at(2026, 3, 11, 9, 1))).toBe(false);
    expect(snoozeAvailable({ ...d, isComplete: true }, NOW)).toBe(false);
    expect(snoozeAvailable({ ...d, reminderDaysBefore: 0 }, NOW)).toBe(false);
  });

  it("an active snooze keeps the menu available so it can be cleared", () => {
    const early = dl({ dueDate: due(at(2026, 4, 30, 9)), reminderDaysBefore: 1, snoozedUntil: due(at(2026, 3, 10, 12)) });
    expect(isSnoozed(early, NOW)).toBe(true);
    expect(snoozeAvailable(early, NOW)).toBe(true);
    expect(isSnoozed(early, at(2026, 3, 10, 12, 1))).toBe(false);
  });

  it("editing the due date or the lead time drops an old snooze; other edits keep it", () => {
    const s = { ...d, snoozedUntil: due(at(2026, 3, 10, 12)) };
    expect(editChanges(s, { title: "New title" })).toEqual({ title: "New title" });
    expect(editChanges(s, { dueDate: s.dueDate })).toEqual({ dueDate: s.dueDate });
    expect("snoozedUntil" in editChanges(s, { dueDate: due(at(2026, 3, 15, 9)) })).toBe(true);
    expect(editChanges(s, { dueDate: due(at(2026, 3, 15, 9)) }).snoozedUntil).toBeUndefined();
    expect("snoozedUntil" in editChanges(s, { reminderDaysBefore: 3 })).toBe(true);
  });
});
