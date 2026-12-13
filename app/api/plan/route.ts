import { aiConfigured, callTool } from "@/lib/ai";
import { clientIp, rateLimit, readJsonObject, tooManyRequests } from "@/lib/apiGuard";

export const maxDuration = 25;

const LOCAL_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const MAX_ITEMS = 40;

const day = (local: string) => new Date(`${local}:00`).toLocaleDateString("en-US", { weekday: "long" });

interface Plan {
  headline: string;
  focus: { title: string; why: string; when: string }[];
  watchOut?: string;
}

export async function POST(req: Request) {
  if (!aiConfigured()) return Response.json({ error: "AI isn't configured on this deployment." }, { status: 503 });

  const limited = rateLimit(`plan:${clientIp(req)}`, 12, 60 * 60 * 1000);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

  const body = await readJsonObject(req);
  const now = typeof body?.now === "string" && LOCAL_DATETIME.test(body.now) ? body.now : null;
  const raw = Array.isArray(body?.deadlines) ? body.deadlines : null;
  if (!now || !raw || raw.length === 0) {
    return Response.json({ error: "Add a deadline first, then ask for a plan." }, { status: 400 });
  }

  const lines = raw
    .slice(0, MAX_ITEMS)
    .map((d: unknown) => {
      const o = (d ?? {}) as Record<string, unknown>;
      const title = typeof o.title === "string" ? o.title.slice(0, 120) : "";
      const due = typeof o.due === "string" && LOCAL_DATETIME.test(o.due) ? o.due : "";
      if (!title || !due) return null;
      const cat = typeof o.category === "string" ? o.category.slice(0, 40) : "";
      const notes = typeof o.notes === "string" && o.notes ? ` — ${o.notes.slice(0, 160)}` : "";
      return `- ${title} [${cat}] due ${due} (${day(due)})${notes}`;
    })
    .filter((l): l is string => l !== null);
  if (lines.length === 0) return Response.json({ error: "No usable deadlines to plan around." }, { status: 400 });

  try {
    const plan = await callTool<Plan>({
      system: `You are a calm, practical planner. The user's local time is ${now} (${day(now)}). Each deadline lists its weekday; only call something "today" if its date equals today's date. Given their open deadlines, say what to do first. Weigh how soon each is due, how overdue it is, and how heavy it sounds. Be specific and short: at most 4 focus items, each with a one-sentence reason and a concrete "when" (for example "today before 5pm" or "Thursday evening"). Do not invent deadlines that aren't listed.`,
      user: `Open deadlines:\n${lines.join("\n")}`,
      name: "plan_week",
      description: "A short prioritised plan.",
      schema: {
        type: "object",
        properties: {
          headline: { type: "string", description: "One sentence on the shape of the next week." },
          focus: {
            type: "array",
            maxItems: 4,
            items: {
              type: "object",
              properties: { title: { type: "string" }, why: { type: "string" }, when: { type: "string" } },
              required: ["title", "why", "when"],
            },
          },
          watchOut: { type: "string", description: "Optional: one thing likely to slip." },
        },
        required: ["headline", "focus"],
      },
      maxTokens: 900,
    });
    return Response.json({
      headline: String(plan.headline ?? "").slice(0, 300),
      focus: (plan.focus ?? []).slice(0, 4).map((f) => ({
        title: String(f.title ?? "").slice(0, 140),
        why: String(f.why ?? "").slice(0, 280),
        when: String(f.when ?? "").slice(0, 80),
      })),
      watchOut: plan.watchOut ? String(plan.watchOut).slice(0, 280) : "",
    });
  } catch (err) {
    console.error("plan failed:", err instanceof Error ? err.message : err);
    return Response.json({ error: "The AI service is unavailable. Try again shortly." }, { status: 502 });
  }
}
