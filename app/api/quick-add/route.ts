import { aiConfigured, callTool } from "@/lib/ai";
import { clientIp, rateLimit, readJsonObject, tooManyRequests } from "@/lib/apiGuard";

export const maxDuration = 20;

const MAX_TEXT = 400;
const RECURRING = ["none", "daily", "weekly", "monthly", "yearly"] as const;
const REMINDERS = [0, 1, 3, 7];
const LOCAL_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

interface Parsed {
  title: string;
  category: string;
  dueDate: string; // local "YYYY-MM-DDTHH:mm"
  notes?: string;
  recurring: (typeof RECURRING)[number];
  reminderDaysBefore: number;
}

export async function POST(req: Request) {
  if (!aiConfigured()) return Response.json({ error: "AI isn't configured on this deployment." }, { status: 503 });

  const limited = rateLimit(`quick-add:${clientIp(req)}`, 20, 60 * 60 * 1000);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

  const body = await readJsonObject(req);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const now = typeof body?.now === "string" && LOCAL_DATETIME.test(body.now) ? body.now : null;
  if (!text || text.length > MAX_TEXT || !now) {
    return Response.json({ error: `Describe the deadline in up to ${MAX_TEXT} characters.` }, { status: 400 });
  }
  const categories = Array.isArray(body?.categories)
    ? body.categories.filter((c): c is string => typeof c === "string").slice(0, 20).map((c) => c.slice(0, 40))
    : [];

  const weekday = new Date(`${now}:00`).toLocaleDateString("en-US", { weekday: "long" });

  try {
    const out = await callTool<Parsed>({
      system: `You turn a sentence into one deadline for a personal deadline tracker. The user's local time is ${now} (${weekday}). Resolve relative dates ("friday", "next month", "in 2 weeks") from that moment. If no time is given use 09:00; if only a time is given and it already passed today, use tomorrow. Never return a date in the past unless the user clearly meant one. Pick the closest category from: ${categories.join(", ") || "Bills, Subscriptions, School, Work, Personal, Renewal"}; invent a short new one only if none fit. reminderDaysBefore is 1 unless the user asks for another lead time (allowed: 0, 1, 3, 7). Keep the title short. The notes field is only for extra details the user actually stated (a location, a confirmation number); leave it empty otherwise, and never write questions, assumptions or messages to the user in it. When a date is ambiguous, pick the nearest sensible one silently.`,
      user: text,
      name: "add_deadline",
      description: "The deadline to add.",
      schema: {
        type: "object",
        properties: {
          title: { type: "string" },
          category: { type: "string" },
          dueDate: { type: "string", description: 'Local date-time, exactly "YYYY-MM-DDTHH:mm"' },
          notes: { type: "string" },
          recurring: { type: "string", enum: [...RECURRING] },
          reminderDaysBefore: { type: "integer", enum: REMINDERS },
        },
        required: ["title", "category", "dueDate", "recurring", "reminderDaysBefore"],
      },
    });

    const due = typeof out.dueDate === "string" ? out.dueDate.slice(0, 16) : "";
    if (!LOCAL_DATETIME.test(due) || Number.isNaN(new Date(due).getTime())) {
      return Response.json({ error: "Couldn't work out a date from that. Try including one." }, { status: 422 });
    }
    return Response.json({
      title: String(out.title ?? "").trim().slice(0, 120) || text.slice(0, 120),
      category: String(out.category ?? "Personal").trim().slice(0, 40) || "Personal",
      dueDate: due,
      notes: out.notes ? String(out.notes).slice(0, 500) : "",
      recurring: RECURRING.includes(out.recurring) ? out.recurring : "none",
      reminderDaysBefore: REMINDERS.includes(out.reminderDaysBefore) ? out.reminderDaysBefore : 1,
    });
  } catch (err) {
    console.error("quick-add failed:", err instanceof Error ? err.message : err);
    return Response.json({ error: "The AI service is unavailable. Try again shortly." }, { status: 502 });
  }
}
