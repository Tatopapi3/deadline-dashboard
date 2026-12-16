import { describe, expect, it } from "vitest";
import ICAL from "ical.js";
import { buildIcs, escapeText, foldLine, icsFileName, isAllDay, recurrenceRule } from "@/lib/ics";
import { at, dl } from "./helpers";

const NOW = new Date(Date.UTC(2026, 2, 10, 14, 5, 9)); // 2026-03-10T14:05:09Z

/** Unfold (RFC 5545 3.1): CRLF followed by one space/tab is removed. */
const unfold = (s: string) => s.replace(/\r\n[ \t]/g, "");

const BACKSLASH = String.fromCharCode(92);

/** Returns a description of the first TEXT-escaping mistake (RFC 5545 3.3.11), or null if the value is escaped correctly. */
function unescapedProblem(value: string): string | null {
  const allowedAfterBackslash = [BACKSLASH, ";", ",", "n", "N"];
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (c === BACKSLASH) {
      if (!allowedAfterBackslash.includes(value[i + 1] ?? "")) return `bad escape at ${i}`;
      i++;
    } else if (c === ";" || c === ",") {
      return `unescaped ${c} at ${i}`;
    }
  }
  return null;
}

/** Structural checks for everything RFC 5545 says about the shape of the file that we can verify without a calendar app. */
function validate(ics: string) {
  expect(ics.endsWith("\r\n")).toBe(true);
  expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/); // no bare CR or LF anywhere
  const physical = ics.split("\r\n").slice(0, -1);
  for (const line of physical) {
    expect(new TextEncoder().encode(line).length, `line too long: ${line}`).toBeLessThanOrEqual(75);
    expect(line.length).toBeGreaterThan(0);
  }
  const lines = unfold(ics).split("\r\n").slice(0, -1);
  expect(lines[0]).toBe("BEGIN:VCALENDAR");
  expect(lines[lines.length - 1]).toBe("END:VCALENDAR");
  expect(lines).toContain("VERSION:2.0");
  expect(lines.some((l) => l.startsWith("PRODID:"))).toBe(true);

  const stack: string[] = [];
  for (const l of lines) {
    if (l.startsWith("BEGIN:")) stack.push(l.slice(6));
    else if (l.startsWith("END:")) expect(stack.pop()).toBe(l.slice(4));
  }
  expect(stack).toEqual([]);

  const events: string[][] = [];
  let cur: string[] | null = null;
  for (const l of lines) {
    if (l === "BEGIN:VEVENT") cur = [];
    else if (l === "END:VEVENT") { events.push(cur!); cur = null; }
    else if (cur) cur.push(l);
  }
  const uids = new Set<string>();
  for (const ev of events) {
    const get = (name: string) => ev.find((l) => l.startsWith(name + ":") || l.startsWith(name + ";"));
    const uid = get("UID")!;
    expect(uid, "UID").toMatch(/^UID:.+@.+/);
    expect(uids.has(uid)).toBe(false);
    uids.add(uid);
    expect(get("DTSTAMP")).toMatch(/^DTSTAMP:\d{8}T\d{6}Z$/);
    const start = get("DTSTART")!;
    expect(start).toMatch(/^DTSTART(;VALUE=DATE:\d{8}|:\d{8}T\d{6}Z?)$/);
    expect(get("SUMMARY")).toBeTruthy();
    // DTEND must come after DTSTART and be the same value type
    const end = get("DTEND")!;
    const sv = start.split(":")[1];
    const evv = end.split(":")[1];
    expect(start.includes("VALUE=DATE")).toBe(end.includes("VALUE=DATE"));
    expect(evv > sv).toBe(true);
    // TEXT values must not contain an unescaped comma/semicolon/newline
    for (const name of ["SUMMARY", "DESCRIPTION", "CATEGORIES"]) {
      const l = ev.find((x) => x.startsWith(name + ":"));
      if (l) expect(unescapedProblem(l.slice(name.length + 1)), `${name}: ${l}`).toBeNull();
    }
  }
  return events;
}

describe("escapeText", () => {
  it("escapes backslash, semicolon, comma and newlines", () => {
    expect(escapeText("a\\b;c,d")).toBe("a\\\\b\\;c\\,d");
    expect(escapeText("line1\nline2\r\nline3\rend")).toBe("line1\\nline2\\nline3\\nend");
  });
  it("leaves plain text and non-ASCII alone", () => {
    expect(escapeText("Renew domain ünï 😀")).toBe("Renew domain ünï 😀");
  });
});

describe("foldLine", () => {
  it("leaves short lines alone", () => {
    expect(foldLine("SUMMARY:short")).toBe("SUMMARY:short");
    expect(foldLine("x".repeat(75))).toBe("x".repeat(75));
  });

  it("folds at 75 octets with CRLF + space, and unfolding restores the original", () => {
    const line = "DESCRIPTION:" + "word ".repeat(60);
    const folded = foldLine(line);
    for (const part of folded.split("\r\n")) expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.split("\r\n").slice(1).every((p) => p.startsWith(" "))).toBe(true);
    expect(unfold(folded)).toBe(line);
  });

  it("counts octets, not characters, and never splits a multi-byte character", () => {
    const line = "SUMMARY:" + "é😀日".repeat(40);
    const folded = foldLine(line);
    for (const part of folded.split("\r\n")) expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    expect(unfold(folded)).toBe(line);
    expect(folded).not.toContain("�");
  });

  it("handles a line of exactly 76 octets", () => {
    const folded = foldLine("x".repeat(76));
    expect(folded).toBe("x".repeat(75) + "\r\n x");
  });
});

describe("recurrenceRule / all-day", () => {
  it("maps each interval; the 31st repeats on the last day of the month", () => {
    expect(recurrenceRule("none", at(2026, 3, 10))).toBeNull();
    expect(recurrenceRule("daily", at(2026, 3, 10))).toBe("FREQ=DAILY");
    expect(recurrenceRule("weekly", at(2026, 3, 10))).toBe("FREQ=WEEKLY");
    expect(recurrenceRule("yearly", at(2026, 3, 10))).toBe("FREQ=YEARLY");
    expect(recurrenceRule("monthly", at(2026, 3, 10))).toBe("FREQ=MONTHLY");
    expect(recurrenceRule("monthly", at(2026, 3, 31))).toBe("FREQ=MONTHLY;BYMONTHDAY=-1");
  });

  it("midnight local = all-day; anything else is timed", () => {
    expect(isAllDay(at(2026, 3, 10, 0, 0))).toBe(true);
    expect(isAllDay(at(2026, 3, 10, 0, 1))).toBe(false);
    expect(isAllDay(at(2026, 3, 10, 9, 0))).toBe(false);
  });
});

describe("buildIcs", () => {
  it("produces a valid, empty calendar when there is nothing open", () => {
    const ics = buildIcs([], NOW);
    validate(ics);
    expect(ics).not.toContain("BEGIN:VEVENT");
  });

  it("exports only open deadlines with a readable date", () => {
    const ics = buildIcs([dl({ id: "open" }), dl({ id: "done", isComplete: true }), dl({ id: "bad", dueDate: "nope" })], NOW);
    const events = validate(ics);
    expect(events).toHaveLength(1);
    expect(ics).toContain("UID:open@deadline-dashboard");
    expect(ics).not.toContain("done@");
  });

  it("a timed event is floating local time with a 30 minute length and an alarm for the reminder lead", () => {
    const ics = buildIcs([dl({ dueDate: at(2026, 3, 10, 9, 0).toISOString(), reminderDaysBefore: 3, category: "Bills", notes: "Bank app" })], NOW);
    validate(ics);
    expect(ics).toContain("DTSTART:20260310T090000\r\n");
    expect(ics).toContain("DTEND:20260310T093000\r\n");
    expect(ics).toContain("DTSTAMP:20260310T140509Z\r\n");
    expect(ics).toContain("SUMMARY:Pay rent\r\n");
    expect(ics).toContain("DESCRIPTION:Bank app\r\n");
    expect(ics).toContain("CATEGORIES:Bills\r\n");
    expect(ics).toContain("BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Due soon: Pay rent\r\nTRIGGER:-P3D\r\nEND:VALARM");
    expect(ics).not.toContain("RRULE");
  });

  it("an all-day event uses DATE values and ends the next day (also at month ends)", () => {
    const ics = buildIcs([dl({ dueDate: at(2026, 3, 31, 0, 0).toISOString() })], NOW);
    validate(ics);
    expect(ics).toContain("DTSTART;VALUE=DATE:20260331\r\n");
    expect(ics).toContain("DTEND;VALUE=DATE:20260401\r\n");
  });

  it("a timed event that crosses midnight ends on the next day", () => {
    const ics = buildIcs([dl({ dueDate: at(2026, 12, 31, 23, 45).toISOString() })], NOW);
    expect(ics).toContain("DTSTART:20261231T234500\r\n");
    expect(ics).toContain("DTEND:20270101T001500\r\n");
  });

  it("no alarm when reminders are off", () => {
    expect(buildIcs([dl({ reminderDaysBefore: 0 })], NOW)).not.toContain("VALARM");
  });

  it("recurring deadlines get an RRULE", () => {
    const ics = buildIcs([dl({ recurring: "monthly", dueDate: at(2026, 1, 31, 9).toISOString() })], NOW);
    validate(ics);
    expect(ics).toContain("RRULE:FREQ=MONTHLY;BYMONTHDAY=-1\r\n");
  });

  it("escapes and folds hostile titles and notes (commas, semicolons, backslashes, newlines, emoji, very long text)", () => {
    const title = "Pay rent, utilities; and \\ more ✓ 😀 " + "long ".repeat(30);
    const notes = "Line one\nLine two, with; punctuation\\ and a very long sentence that keeps going " + "x".repeat(200);
    const ics = buildIcs([dl({ title, notes })], NOW);
    validate(ics);
    const parsed = new ICAL.Component(ICAL.parse(ics)).getFirstSubcomponent("vevent")!;
    expect(parsed.getFirstPropertyValue("summary")).toBe(title);
    expect(parsed.getFirstPropertyValue("description")).toBe(notes);
  });

  it("a title that tries to inject extra calendar lines is neutralised", () => {
    const ics = buildIcs([dl({ title: "x\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nSUMMARY:injected" })], NOW);
    const events = validate(ics);
    expect(events).toHaveLength(1);
    const parsed = new ICAL.Component(ICAL.parse(ics));
    expect(parsed.getAllSubcomponents("vevent")).toHaveLength(1);
  });

  it("a real iCalendar parser reads everything back: times, recurrence, alarm, category", () => {
    const ics = buildIcs(
      [
        dl({ id: "a", title: "Rent", dueDate: at(2026, 3, 10, 9, 0).toISOString(), recurring: "weekly", reminderDaysBefore: 1 }),
        dl({ id: "b", title: "Passport", dueDate: at(2026, 7, 4, 0, 0).toISOString(), category: "Renewal", reminderDaysBefore: 7 }),
      ],
      NOW
    );
    validate(ics);
    const cal = new ICAL.Component(ICAL.parse(ics));
    expect(cal.getFirstPropertyValue("version")).toBe("2.0");
    const [a, b] = cal.getAllSubcomponents("vevent");

    const ea = new ICAL.Event(a);
    expect(ea.summary).toBe("Rent");
    expect(ea.startDate.isDate).toBe(false);
    expect([ea.startDate.year, ea.startDate.month, ea.startDate.day, ea.startDate.hour, ea.startDate.minute]).toEqual([2026, 3, 10, 9, 0]);
    expect(ea.endDate.toJSDate().getTime() - ea.startDate.toJSDate().getTime()).toBe(30 * 60_000);
    expect(a.getFirstPropertyValue("rrule")?.toString()).toBe("FREQ=WEEKLY");
    expect(a.getFirstSubcomponent("valarm")!.getFirstPropertyValue("trigger")?.toString()).toBe("-P1D");

    const eb = new ICAL.Event(b);
    expect(eb.startDate.isDate).toBe(true);
    expect([eb.startDate.year, eb.startDate.month, eb.startDate.day]).toEqual([2026, 7, 4]);
    expect([eb.endDate.year, eb.endDate.month, eb.endDate.day]).toEqual([2026, 7, 5]);
    expect(b.getFirstPropertyValue("categories")).toBe("Renewal");
  });

  it("the monthly 31st rule expands to the last day of every month", () => {
    const ics = buildIcs([dl({ recurring: "monthly", dueDate: at(2026, 1, 31, 9).toISOString() })], NOW);
    const ev = new ICAL.Event(new ICAL.Component(ICAL.parse(ics)).getFirstSubcomponent("vevent")!);
    const it = ev.iterator();
    const days: string[] = [];
    for (let i = 0; i < 4; i++) { const t = it.next(); days.push(`${t.month}/${t.day}`); }
    expect(days).toEqual(["1/31", "2/28", "3/31", "4/30"]);
  });

  it("the file name carries the local date", () => {
    expect(icsFileName(at(2026, 3, 5, 23, 59))).toBe("deadlines-2026-03-05.ics");
  });
});
