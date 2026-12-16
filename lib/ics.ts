// Calendar export (RFC 5545). Pure functions: the download itself lives in lib/download.ts.
import type { Deadline } from "./types";

export const PRODID = "-//Deadline Dashboard//Calendar export//EN";
const EVENT_MINUTES = 30;

/** Escape a TEXT value (RFC 5545 3.3.11): backslash, semicolon, comma and newlines. */
export function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");
}

const encoder = new TextEncoder();

/** Fold a content line to at most 75 octets (RFC 5545 3.1), never splitting a UTF-8 character. Continuations start with one space. */
export function foldLine(line: string): string {
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = "";
  let bytes = 0;
  let limit = 75; // continuation lines carry a leading space, so they hold 74 octets of content
  for (const ch of line) {
    const n = encoder.encode(ch).length;
    if (bytes + n > limit) {
      parts.push(current);
      current = "";
      bytes = 0;
      limit = 74;
    }
    current += ch;
    bytes += n;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

const p2 = (n: number) => String(n).padStart(2, "0");

/** DATE value: YYYYMMDD in local time. */
const dateValue = (d: Date) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
/** Floating DATE-TIME (no zone, no Z): "9:00 wherever you are", which is what a deadline means and is DST-proof for repeats. */
const floatingValue = (d: Date) => `${dateValue(d)}T${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
/** UTC DATE-TIME, for DTSTAMP. */
const utcValue = (d: Date) =>
  `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}T${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}${p2(d.getUTCSeconds())}Z`;

/** A deadline due at exactly 00:00 local time is exported as an all-day event; anything else is a timed event. */
export function isAllDay(due: Date): boolean {
  return due.getHours() === 0 && due.getMinutes() === 0 && due.getSeconds() === 0;
}

/**
 * RRULE for the app's repeat intervals. Monthly deadlines on the 31st repeat on the last day of the month (the app
 * clamps the same way). Days 29-30 and Feb 29 follow the RFC: months without that day are skipped.
 */
export function recurrenceRule(interval: Deadline["recurring"], due: Date): string | null {
  switch (interval) {
    case "daily":
      return "FREQ=DAILY";
    case "weekly":
      return "FREQ=WEEKLY";
    case "monthly":
      return due.getDate() === 31 ? "FREQ=MONTHLY;BYMONTHDAY=-1" : "FREQ=MONTHLY";
    case "yearly":
      return "FREQ=YEARLY";
    default:
      return null;
  }
}

function eventLines(d: Deadline, stamp: string): string[] {
  const due = new Date(d.dueDate);
  const lines = ["BEGIN:VEVENT", `UID:${d.id}@deadline-dashboard`, `DTSTAMP:${stamp}`];

  if (isAllDay(due)) {
    const next = new Date(due.getFullYear(), due.getMonth(), due.getDate() + 1);
    lines.push(`DTSTART;VALUE=DATE:${dateValue(due)}`, `DTEND;VALUE=DATE:${dateValue(next)}`);
  } else {
    const end = new Date(due.getTime() + EVENT_MINUTES * 60_000);
    lines.push(`DTSTART:${floatingValue(due)}`, `DTEND:${floatingValue(end)}`);
  }

  const rule = recurrenceRule(d.recurring, due);
  if (rule) lines.push(`RRULE:${rule}`);

  lines.push(`SUMMARY:${escapeText(d.title)}`);
  if (d.notes) lines.push(`DESCRIPTION:${escapeText(d.notes)}`);
  if (d.category) lines.push(`CATEGORIES:${escapeText(d.category)}`);
  lines.push("TRANSP:TRANSPARENT");

  if (d.reminderDaysBefore > 0) {
    lines.push(
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(`Due soon: ${d.title}`)}`,
      `TRIGGER:-P${d.reminderDaysBefore}D`,
      "END:VALARM"
    );
  }
  lines.push("END:VEVENT");
  return lines;
}

/** An iCalendar document (CRLF line endings, folded lines) for all open deadlines with a readable date. */
export function buildIcs(deadlines: Deadline[], now: Date = new Date(), calendarName = "Deadlines"): string {
  const stamp = utcValue(now);
  const open = deadlines.filter((d) => !d.isComplete && !Number.isNaN(Date.parse(d.dueDate)));
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${PRODID}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(calendarName)}`,
    ...open.flatMap((d) => eventLines(d, stamp)),
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

export function icsFileName(now: Date = new Date()): string {
  return `deadlines-${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}.ics`;
}
