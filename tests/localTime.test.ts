import { describe, expect, it } from "vitest";
import { isRealLocalDateTime, toLocalInput } from "@/lib/localTime";
import { at, hasDst } from "./helpers";

describe("isRealLocalDateTime", () => {
  it("accepts real local date-times, including leap days and month ends", () => {
    for (const s of ["2026-03-10T09:00", "2028-02-29T00:00", "2026-12-31T23:59", "2026-01-31T12:30"]) expect(isRealLocalDateTime(s), s).toBe(true);
  });

  it("rejects dates that JavaScript would silently roll over", () => {
    for (const s of ["2026-02-31T09:00", "2026-02-29T09:00", "2026-04-31T09:00", "2026-06-31T09:00", "2025-02-29T09:00"]) expect(isRealLocalDateTime(s), s).toBe(false);
  });

  it("rejects bad times, wrong formats and non-strings", () => {
    for (const s of ["2026-03-10T24:00", "2026-03-10T09:60", "2026-13-01T09:00", "2026-00-10T09:00", "2026-03-00T09:00", "2026-03-10", "2026-03-10T09:00:00", "2026-03-10 09:00", "", "tomorrow"]) expect(isRealLocalDateTime(s), s).toBe(false);
    for (const v of [null, undefined, 5, {}, []]) expect(isRealLocalDateTime(v)).toBe(false);
  });
});

describe("toLocalInput", () => {
  it("formats local time with zero padding, and round-trips", () => {
    expect(toLocalInput(at(2026, 3, 5, 7, 4))).toBe("2026-03-05T07:04");
    expect(isRealLocalDateTime(toLocalInput(at(2026, 12, 31, 23, 59)))).toBe(true);
  });
});

describe("daylight saving gaps", () => {
  it("a wall-clock time that does not exist (spring forward) is rejected rather than shifted by an hour", () => {
    if (!hasDst) return;
    // US: 02:30 on Sun Mar 8 2026 never happens
    expect(isRealLocalDateTime("2026-03-08T02:30")).toBe(false);
    expect(isRealLocalDateTime("2026-03-08T03:30")).toBe(true);
    // the repeated hour in autumn is fine
    expect(isRealLocalDateTime("2026-11-01T01:30")).toBe(true);
  });
});
