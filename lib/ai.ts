import Anthropic from "@anthropic-ai/sdk";

// Small, fast model: both features return a few fields and must feel instant.
export const AI_MODEL = process.env.ANTHROPIC_MODEL ?? "claude-haiku-5-5";

let client: Anthropic | null = null;

export function aiConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/**
 * Ask the model to answer by calling one tool, and return that tool's input.
 * Tool choice is "auto" with a single tool plus an explicit instruction, because
 * forcing a specific tool is rejected by some current models.
 */
export async function callTool<T>(opts: {
  system: string;
  user: string;
  name: string;
  description: string;
  schema: Record<string, unknown>;
  maxTokens?: number;
}): Promise<T> {
  client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const response = await client.messages.create({
    model: AI_MODEL,
    max_tokens: opts.maxTokens ?? 1024,
    system: `${opts.system}\n\nRespond only by calling the ${opts.name} tool.`,
    messages: [{ role: "user", content: opts.user }],
    tools: [{ name: opts.name, description: opts.description, input_schema: opts.schema as Anthropic.Tool.InputSchema }],
    tool_choice: { type: "auto" },
  });
  const block = response.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") throw new Error("The model did not return a result.");
  return block.input as T;
}
