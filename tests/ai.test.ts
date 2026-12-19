import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const create = vi.fn();
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create };
    constructor(public opts: unknown) {}
  },
}));

beforeEach(() => {
  create.mockReset();
  vi.resetModules();
});
afterEach(() => vi.unstubAllEnvs());

async function load() {
  return await import("@/lib/ai");
}

describe("aiConfigured", () => {
  it("depends on ANTHROPIC_API_KEY", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect((await load()).aiConfigured()).toBe(false);
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
    expect((await load()).aiConfigured()).toBe(true);
  });
});

describe("callTool", () => {
  const opts = { system: "You plan.", user: "hello", name: "do_it", description: "d", schema: { type: "object", properties: {} } };

  it("returns the tool input and tells the model to answer by calling the tool", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
    create.mockResolvedValue({ content: [{ type: "text", text: "thinking" }, { type: "tool_use", name: "do_it", input: { a: 1 } }] });
    const { callTool } = await load();
    expect(await callTool(opts)).toEqual({ a: 1 });
    const args = create.mock.calls[0][0];
    expect(args.system).toContain("You plan.");
    expect(args.system).toContain("calling the do_it tool");
    expect(args.messages).toEqual([{ role: "user", content: "hello" }]);
    expect(args.tools).toHaveLength(1);
    expect(args.tool_choice).toEqual({ type: "auto" });
    expect(args.max_tokens).toBe(1024);
  });

  it("throws when the model returns no tool call", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
    create.mockResolvedValue({ content: [{ type: "text", text: "no tool" }] });
    const { callTool } = await load();
    await expect(callTool(opts)).rejects.toThrow(/did not return a result/);
  });

  it("passes through SDK errors", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
    create.mockRejectedValue(new Error("boom"));
    const { callTool } = await load();
    await expect(callTool(opts)).rejects.toThrow("boom");
  });
});
