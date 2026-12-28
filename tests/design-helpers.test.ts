import { describe, expect, it } from "vitest";
import { countByUrgency, nextUp } from "@/lib/stats";
import { countdownParts, timeUsed } from "@/lib/urgency";
import { URGENCY_CONFIG, URGENCY_ORDER } from "@/lib/types";
import { dl as mk } from "./helpers";

const NOW = new Date(2026, 5, 15, 12, 0, 0);
const at = (days: number, hours = 0) => new Date(NOW.getTime() + days * 86_400_000 + hours * 3_600_000).toISOString();

describe("countdownParts", () => {
  it("splits time left into days, hours, minutes and seconds", () => {
    const p = countdownParts(new Date(NOW.getTime() + ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000).toISOString(), NOW);
    expect(p).toEqual({ direction: "left", days: 2, hours: 3, minutes: 4, seconds: 5 });
  });
  it("counts up once the deadline has passed", () => {
    const p = countdownParts(new Date(NOW.getTime() - (90 * 60 + 30) * 1000).toISOString(), NOW);
    expect(p).toEqual({ direction: "over", days: 0, hours: 1, minutes: 30, seconds: 30 });
  });
  it("returns null for an unreadable date", () => {
    expect(countdownParts("nope", NOW)).toBeNull();
  });
});

describe("timeUsed", () => {
  it("is the share of the time between creation and due date that has passed", () => {
    expect(timeUsed(at(-2), at(2), NOW)).toBeCloseTo(0.5, 5);
    expect(timeUsed(at(0), at(4), NOW)).toBe(0);
  });
  it("is full when overdue, backwards, or unreadable", () => {
    expect(timeUsed(at(-5), at(-1), NOW)).toBe(1);
    expect(timeUsed(at(2), at(1), NOW)).toBe(1);
    expect(timeUsed("x", at(1), NOW)).toBe(1);
  });
});

describe("countByUrgency and nextUp", () => {
  const list = [
    mk({ id: "a", dueDate: at(-1) }),
    mk({ id: "b", dueDate: at(0, 3) }),
    mk({ id: "c", dueDate: at(2) }),
    mk({ id: "d", dueDate: at(5) }),
    mk({ id: "e", dueDate: at(20) }),
    mk({ id: "f", dueDate: at(-3), isComplete: true }),
  ];
  it("counts open deadlines per level and ignores completed ones", () => {
    expect(countByUrgency(list, NOW)).toEqual({ overdue: 1, today: 1, soon: 1, week: 1, later: 1 });
  });
  it("picks the earliest open deadline, overdue first", () => {
    expect(nextUp(list)?.id).toBe("a");
    expect(nextUp(list.slice(1))?.id).toBe("b");
  });
  it("is null when nothing is open", () => {
    expect(nextUp([])).toBeNull();
    expect(nextUp([mk({ isComplete: true })])).toBeNull();
  });
  it("skips deadlines with unreadable dates", () => {
    expect(nextUp([mk({ id: "x", dueDate: "garbage" }), mk({ id: "y", dueDate: at(1) })])?.id).toBe("y");
  });
});

describe("urgency config", () => {
  it("every level has a label, a distinct icon and a colour class", () => {
    const icons = new Set(Object.values(URGENCY_CONFIG).map((c) => c.icon));
    expect(icons.size).toBe(Object.keys(URGENCY_CONFIG).length);
    for (const level of URGENCY_ORDER) {
      expect(URGENCY_CONFIG[level].label).toBeTruthy();
      expect(URGENCY_CONFIG[level].cls).toBe(`urg-${level}`);
    }
  });
});
