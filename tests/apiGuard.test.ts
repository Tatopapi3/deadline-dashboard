import { describe, expect, it } from "vitest";
import { clientIp, readJsonObject, rateLimit, tooManyRequests } from "@/lib/apiGuard";

const req = (headers: Record<string, string> = {}, body?: string) => new Request("http://localhost/api/x", { method: "POST", headers, body });

describe("rateLimit", () => {
  it("allows up to the limit inside a window, then blocks with a retry hint", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) expect(rateLimit("k-limit", 3, 60_000, t + i)).toEqual({ ok: true });
    const r = rateLimit("k-limit", 3, 60_000, t + 10_000);
    expect(r).toEqual({ ok: false, retryAfterSec: 50 });
  });

  it("the window resets after windowMs", () => {
    const t = 5_000_000;
    rateLimit("k-reset", 1, 1000, t);
    expect(rateLimit("k-reset", 1, 1000, t + 500).ok).toBe(false);
    expect(rateLimit("k-reset", 1, 1000, t + 1000).ok).toBe(true);
  });

  it("keys are independent, and retryAfter is at least 1 second", () => {
    const t = 9_000_000;
    rateLimit("k-a", 1, 1000, t);
    expect(rateLimit("k-b", 1, 1000, t).ok).toBe(true);
    const r = rateLimit("k-a", 1, 1000, t + 999);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.retryAfterSec).toBe(1);
  });

  it("sweeps expired buckets when the map grows large, without disturbing live ones", () => {
    const t = 20_000_000;
    rateLimit("live", 1, 10_000_000, t);
    for (let i = 0; i < 5100; i++) rateLimit(`flood-${i}`, 5, 1000, t);
    expect(rateLimit("sweep-trigger", 5, 1000, t + 2000).ok).toBe(true);
    expect(rateLimit("live", 1, 10_000_000, t + 2000).ok).toBe(false); // still counted
  });
});

describe("tooManyRequests", () => {
  it("is a 429 with Retry-After", async () => {
    const res = tooManyRequests(42);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("42");
    expect((await res.json()).error).toMatch(/wait/i);
  });
});

describe("clientIp", () => {
  it("uses the first x-forwarded-for entry, else x-real-ip, else unknown", () => {
    expect(clientIp(req({ "x-forwarded-for": " 1.2.3.4 , 10.0.0.1" }))).toBe("1.2.3.4");
    expect(clientIp(req({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
    expect(clientIp(req())).toBe("unknown");
  });
});

describe("readJsonObject", () => {
  it("returns plain objects only", async () => {
    expect(await readJsonObject(req({}, '{"a":1}'))).toEqual({ a: 1 });
    expect(await readJsonObject(req({}, "[1,2]"))).toBeNull();
    expect(await readJsonObject(req({}, "null"))).toBeNull();
    expect(await readJsonObject(req({}, '"str"'))).toBeNull();
    expect(await readJsonObject(req({}, "{oops"))).toBeNull();
    expect(await readJsonObject(req({}, ""))).toBeNull();
  });
});
