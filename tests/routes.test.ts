import { beforeEach, describe, expect, it, vi } from "vitest";

const callTool = vi.fn();
let configured = true;
vi.mock("@/lib/ai", () => ({ aiConfigured: () => configured, callTool: (...a: unknown[]) => callTool(...a) }));

import { POST as quickAdd } from "@/app/api/quick-add/route";
import { POST as plan } from "@/app/api/plan/route";

let ipCounter = 0;
/** Every request gets its own IP so rate-limit buckets from other tests never interfere. */
function post(url: string, body: unknown, ip = `10.0.0.${++ipCounter}`) {
  return new Request(`http://localhost${url}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  callTool.mockReset();
  configured = true;
});

describe("POST /api/quick-add", () => {
  const ok = { text: "dentist friday 3pm", now: "2026-03-10T09:00", categories: ["Bills", "Work"] };
  const model = (over: object = {}) => ({ title: "Dentist", category: "Personal", dueDate: "2026-03-13T15:00", recurring: "none", reminderDaysBefore: 1, ...over });

  it("503 when the AI key is not configured (and never calls the model)", async () => {
    configured = false;
    const res = await quickAdd(post("/api/quick-add", ok));
    expect(res.status).toBe(503);
    expect(callTool).not.toHaveBeenCalled();
  });

  it("400 for missing text, text over 400 characters, a missing or malformed 'now', or a body that is not an object", async () => {
    for (const body of [{ now: ok.now }, { text: "   ", now: ok.now }, { text: "x".repeat(401), now: ok.now }, { text: "hi" }, { text: "hi", now: "yesterday" }, { text: "hi", now: "2026-03-10 09:00" }, "[1]", "{oops"]) {
      const res = await quickAdd(post("/api/quick-add", body));
      expect(res.status, JSON.stringify(body).slice(0, 40)).toBe(400);
    }
    expect(callTool).not.toHaveBeenCalled();
  });

  it("accepts text of exactly 400 characters and trims it", async () => {
    callTool.mockResolvedValue(model());
    expect((await quickAdd(post("/api/quick-add", { ...ok, text: "  " + "x".repeat(400) + "  " }))).status).toBe(200);
  });

  it("puts the user's local time, weekday and categories in the prompt, and sends the text as the user message", async () => {
    callTool.mockResolvedValue(model());
    await quickAdd(post("/api/quick-add", ok));
    const args = callTool.mock.calls[0][0];
    expect(args.system).toContain("2026-03-10T09:00 (Tuesday)");
    expect(args.system).toContain("Bills, Work");
    expect(args.user).toBe("dentist friday 3pm");
    expect(args.name).toBe("add_deadline");
  });

  it("limits and sanitises the category list it forwards to the model", async () => {
    callTool.mockResolvedValue(model());
    const cats = ["A".repeat(100), 7, null, ...Array.from({ length: 30 }, (_, i) => `c${i}`)];
    await quickAdd(post("/api/quick-add", { ...ok, categories: cats }));
    const list = callTool.mock.calls[0][0].system.match(/closest category from: (.*?);/)[1].split(", ");
    expect(list).toHaveLength(20);
    expect(list[0]).toBe("A".repeat(40));
  });

  it("returns the parsed deadline", async () => {
    callTool.mockResolvedValue(model({ title: "Dentist", notes: "bring card", recurring: "yearly", reminderDaysBefore: 3 }));
    const res = await quickAdd(post("/api/quick-add", ok));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ title: "Dentist", category: "Personal", dueDate: "2026-03-13T15:00", notes: "bring card", recurring: "yearly", reminderDaysBefore: 3 });
  });

  it("falls back sensibly when the model returns junk: bad recurring -> none, bad lead time -> 1, blank title -> the user's text, blank category -> Personal", async () => {
    callTool.mockResolvedValue(model({ title: "   ", category: "", recurring: "hourly", reminderDaysBefore: 5 }));
    const body = await (await quickAdd(post("/api/quick-add", ok))).json();
    expect(body).toMatchObject({ title: "dentist friday 3pm", category: "Personal", recurring: "none", reminderDaysBefore: 1, notes: "" });
  });

  it("clamps lengths and drops seconds from the date", async () => {
    callTool.mockResolvedValue(model({ title: "T".repeat(500), category: "C".repeat(90), notes: "N".repeat(900), dueDate: "2026-03-13T15:00:59" }));
    const body = await (await quickAdd(post("/api/quick-add", ok))).json();
    expect(body.title).toHaveLength(120);
    expect(body.category).toHaveLength(40);
    expect(body.notes).toHaveLength(500);
    expect(body.dueDate).toBe("2026-03-13T15:00");
  });

  it("422 when the model's date is unusable (missing, wrong format, or not a real date)", async () => {
    for (const dueDate of [undefined, "", "tomorrow", "2026-03-13", "2026-13-40T15:00", 12345]) {
      callTool.mockResolvedValue(model({ dueDate }));
      const res = await quickAdd(post("/api/quick-add", ok));
      expect(res.status, String(dueDate)).toBe(422);
    }
  });

  it("422 for an impossible calendar date like Feb 31 (it must not silently become March 3)", async () => {
    callTool.mockResolvedValue(model({ dueDate: "2026-02-31T09:00" }));
    expect((await quickAdd(post("/api/quick-add", ok))).status).toBe(422);
  });

  it("502 when the model call fails (and the error text is not leaked)", async () => {
    callTool.mockRejectedValue(new Error("secret upstream detail"));
    const res = await quickAdd(post("/api/quick-add", ok));
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain("secret");
  });

  it("429 after 20 requests from one IP in an hour, with Retry-After; other IPs are unaffected", async () => {
    callTool.mockResolvedValue(model());
    const ip = "203.0.113.9";
    for (let i = 0; i < 20; i++) expect((await quickAdd(post("/api/quick-add", ok, ip))).status).toBe(200);
    const blocked = await quickAdd(post("/api/quick-add", ok, ip));
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await quickAdd(post("/api/quick-add", ok, "203.0.113.10"))).status).toBe(200);
  });
});

describe("POST /api/plan", () => {
  const now = "2026-03-10T09:00";
  const item = (over: object = {}) => ({ title: "Report", category: "Work", due: "2026-03-12T17:00", notes: "", ...over });
  const result = { headline: "Busy week", focus: [{ title: "Report", why: "Due Thursday", when: "Wed evening" }], watchOut: "" };

  it("503 when not configured", async () => {
    configured = false;
    expect((await plan(post("/api/plan", { now, deadlines: [item()] }))).status).toBe(503);
  });

  it("400 for a missing 'now', no deadlines, an empty list, or nothing usable in the list", async () => {
    for (const body of [{ deadlines: [item()] }, { now }, { now, deadlines: [] }, { now, deadlines: "x" }, { now, deadlines: [null, 5, { title: "no due" }, { title: "", due: "2026-03-12T17:00" }, { title: "bad", due: "soon" }] }, "[]"]) {
      expect((await plan(post("/api/plan", body))).status, JSON.stringify(body).slice(0, 50)).toBe(400);
    }
    expect(callTool).not.toHaveBeenCalled();
  });

  it("sends at most 40 deadlines to the model, skipping unusable ones", async () => {
    callTool.mockResolvedValue(result);
    const many = Array.from({ length: 60 }, (_, i) => item({ title: `T${i}` }));
    await plan(post("/api/plan", { now, deadlines: [{ title: "bad" }, ...many] }));
    const lines = callTool.mock.calls[0][0].user.split("\n").filter((l: string) => l.startsWith("- "));
    expect(lines.length).toBeLessThanOrEqual(40);
    expect(lines[0]).toContain("T0");
  });

  it("describes each deadline with its weekday so the model can't call Thursday 'today'", async () => {
    callTool.mockResolvedValue(result);
    await plan(post("/api/plan", { now, deadlines: [item({ notes: "n".repeat(300) })] }));
    const args = callTool.mock.calls[0][0];
    expect(args.system).toContain("2026-03-10T09:00 (Tuesday)");
    expect(args.user).toContain("- Report [Work] due 2026-03-12T17:00 (Thursday)");
    expect(args.user.match(/n{20,}/)![0]).toHaveLength(160);
  });

  it("returns a clamped plan: at most 4 focus items, bounded text", async () => {
    callTool.mockResolvedValue({
      headline: "h".repeat(400),
      focus: Array.from({ length: 7 }, (_, i) => ({ title: `T${i}`.padEnd(200, "x"), why: "w".repeat(400), when: "x".repeat(200) })),
      watchOut: "w".repeat(500),
    });
    const res = await plan(post("/api/plan", { now, deadlines: [item()] }));
    const body = await res.json();
    expect(body.headline).toHaveLength(300);
    expect(body.focus).toHaveLength(4);
    expect(body.focus[0].title).toHaveLength(140);
    expect(body.focus[0].why).toHaveLength(280);
    expect(body.focus[0].when).toHaveLength(80);
    expect(body.watchOut).toHaveLength(280);
  });

  it("tolerates a model reply with missing fields", async () => {
    callTool.mockResolvedValue({});
    expect(await (await plan(post("/api/plan", { now, deadlines: [item()] }))).json()).toEqual({ headline: "", focus: [], watchOut: "" });
  });

  it("502 on a model failure; 429 after 12 requests from one IP", async () => {
    callTool.mockRejectedValue(new Error("down"));
    expect((await plan(post("/api/plan", { now, deadlines: [item()] }))).status).toBe(502);
    callTool.mockResolvedValue(result);
    const ip = "198.51.100.7";
    for (let i = 0; i < 12; i++) expect((await plan(post("/api/plan", { now, deadlines: [item()] }, ip))).status).toBe(200);
    expect((await plan(post("/api/plan", { now, deadlines: [item()] }, ip))).status).toBe(429);
  });
});
