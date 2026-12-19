import type { Deadline } from "@/lib/types";

/** Local-time Date: new Date(2026, 0, 31, 9) is Jan 31 2026 09:00 wherever the tests run. */
export const at = (y: number, mo: number, d: number, h = 0, mi = 0) => new Date(y, mo - 1, d, h, mi);

export const hasDst = new Date(2026, 0, 1).getTimezoneOffset() !== new Date(2026, 6, 1).getTimezoneOffset();

export function dl(over: Partial<Deadline> = {}): Deadline {
  return {
    id: "d1",
    title: "Pay rent",
    category: "Bills",
    dueDate: at(2026, 3, 10, 9).toISOString(),
    isComplete: false,
    recurring: "none",
    reminderDaysBefore: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...over,
  };
}
