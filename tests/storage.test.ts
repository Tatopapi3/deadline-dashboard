// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { localStorageService, normalizeDeadline, parseStored, seedIfEmpty } from "@/lib/storage";
import { at, dl } from "./helpers";

const KEY = "pdd-deadlines-v1";

describe("parseStored", () => {
  it("returns [] for nothing, corrupt JSON, or JSON that is not a list", () => {
    expect(parseStored(null)).toEqual([]);
    expect(parseStored("")).toEqual([]);
    expect(parseStored("{not json")).toEqual([]);
    expect(parseStored('{"a":1}')).toEqual([]);
    expect(parseStored('"text"')).toEqual([]);
    expect(parseStored("null")).toEqual([]);
  });

  it("round-trips a valid deadline unchanged", () => {
    const d = dl({ notes: "x", recurring: "weekly", snoozedUntil: at(2026, 3, 10, 15).toISOString() });
    expect(parseStored(JSON.stringify([d]))).toEqual([d]);
  });

  it("drops items it cannot use (no id, no title, bad date, not an object) and duplicate ids, keeps the rest", () => {
    const good = dl({ id: "good" });
    const raw = JSON.stringify([good, null, 5, "x", { title: "no id", dueDate: good.dueDate }, { id: "t", title: "  ", dueDate: good.dueDate }, { id: "b", title: "bad date", dueDate: "nope" }, { ...good, title: "dupe" }]);
    expect(parseStored(raw)).toEqual([good]);
  });

  it("migrates older/partial records: fills defaults for fields added later", () => {
    const [d] = parseStored(JSON.stringify([{ id: "old", title: "Old record", dueDate: "2026-03-10T14:00:00.000Z" }]));
    expect(d).toMatchObject({ id: "old", category: "Personal", isComplete: false, recurring: "none", reminderDaysBefore: 0 });
    expect(Number.isNaN(Date.parse(d.createdAt))).toBe(false);
    expect(d.snoozedUntil).toBeUndefined();
  });

  it("coerces bad field values instead of crashing later", () => {
    const base = { id: "a", title: "T", dueDate: "2026-03-10T14:00:00.000Z" };
    const n = (extra: object) => normalizeDeadline({ ...base, ...extra })!;
    expect(n({ recurring: "hourly" }).recurring).toBe("none");
    expect(n({ reminderDaysBefore: "3" }).reminderDaysBefore).toBe(0);
    expect(n({ reminderDaysBefore: -4 }).reminderDaysBefore).toBe(0);
    expect(n({ reminderDaysBefore: 99999 }).reminderDaysBefore).toBe(365);
    expect(n({ isComplete: "yes" }).isComplete).toBe(false);
    expect(n({ snoozedUntil: "junk" }).snoozedUntil).toBeUndefined();
    expect(n({ category: "  " }).category).toBe("Personal");
  });
});

describe("localStorageService", () => {
  beforeEach(() => localStorage.clear());

  it("creates, updates and removes", async () => {
    const a = await localStorageService.create({ title: "A", category: "Work", dueDate: at(2026, 3, 10, 9).toISOString(), isComplete: false, recurring: "none", reminderDaysBefore: 1 });
    expect(a.id).toBeTruthy();
    const b = await localStorageService.update(a.id, { title: "A2" });
    expect(b.title).toBe("A2");
    expect(Date.parse(b.updatedAt)).toBeGreaterThanOrEqual(Date.parse(a.updatedAt));
    expect((await localStorageService.getAll()).map((d) => d.title)).toEqual(["A2"]);
    await localStorageService.remove(a.id);
    expect(await localStorageService.getAll()).toEqual([]);
  });

  it("update of a missing id throws", async () => {
    await expect(localStorageService.update("nope", { title: "x" })).rejects.toThrow(/not found/);
  });

  it("persists a snooze and clears it with undefined", async () => {
    const a = await localStorageService.create({ title: "A", category: "Work", dueDate: at(2026, 3, 10, 9).toISOString(), isComplete: false, recurring: "none", reminderDaysBefore: 1 });
    const until = at(2026, 3, 9, 15).toISOString();
    await localStorageService.update(a.id, { snoozedUntil: until });
    expect((await localStorageService.getAll())[0].snoozedUntil).toBe(until);
    await localStorageService.update(a.id, { snoozedUntil: undefined });
    expect((await localStorageService.getAll())[0].snoozedUntil).toBeUndefined();
  });

  it("survives corrupt storage: reading gives [] and the next write starts clean", async () => {
    localStorage.setItem(KEY, "{broken");
    expect(await localStorageService.getAll()).toEqual([]);
    await localStorageService.create({ title: "Fresh", category: "Work", dueDate: at(2026, 3, 10, 9).toISOString(), isComplete: false, recurring: "none", reminderDaysBefore: 0 });
    expect(await localStorageService.getAll()).toHaveLength(1);
  });
});

describe("seedIfEmpty", () => {
  beforeEach(() => localStorage.clear());

  it("adds the sample deadlines on the very first visit", async () => {
    await seedIfEmpty();
    expect((await localStorageService.getAll()).length).toBeGreaterThan(3);
  });

  it("runs once: deleting everything does not bring the samples back", async () => {
    await seedIfEmpty();
    for (const d of await localStorageService.getAll()) await localStorageService.remove(d.id);
    await seedIfEmpty();
    expect(await localStorageService.getAll()).toEqual([]);
  });

  it("never adds samples on top of existing user data", async () => {
    await localStorageService.create({ title: "Mine", category: "Work", dueDate: at(2026, 3, 10, 9).toISOString(), isComplete: false, recurring: "none", reminderDaysBefore: 0 });
    await seedIfEmpty();
    expect((await localStorageService.getAll()).map((d) => d.title)).toEqual(["Mine"]);
  });
});
