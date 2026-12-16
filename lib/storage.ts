import { Deadline, DeadlineInput } from "./types";

const KEY = "pdd-deadlines-v1";

function ts() {
  return new Date().toISOString();
}

function genId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// ─── Service interface (swap this for Supabase in v2) ───────────────────────

export interface DeadlineService {
  getAll(): Promise<Deadline[]>;
  create(input: DeadlineInput): Promise<Deadline>;
  update(id: string, changes: Partial<DeadlineInput>): Promise<Deadline>;
  remove(id: string): Promise<void>;
}

// ─── localStorage implementation ────────────────────────────────────────────

const RECURRING = ["none", "daily", "weekly", "monthly", "yearly"] as const;
const isIso = (v: unknown): v is string => typeof v === "string" && !Number.isNaN(Date.parse(v));

/** Coerce one stored item into a valid Deadline, or null if it can't be salvaged (no id, title or readable date). */
export function normalizeDeadline(raw: unknown): Deadline | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== "string" || !o.id || typeof o.title !== "string" || !o.title.trim() || !isIso(o.dueDate)) return null;
  const now = ts();
  const lead = typeof o.reminderDaysBefore === "number" && Number.isFinite(o.reminderDaysBefore) ? Math.max(0, Math.min(365, Math.round(o.reminderDaysBefore))) : 0;
  const item: Deadline = {
    id: o.id,
    title: o.title,
    category: typeof o.category === "string" && o.category.trim() ? o.category : "Personal",
    dueDate: o.dueDate,
    isComplete: o.isComplete === true,
    recurring: (RECURRING as readonly unknown[]).includes(o.recurring) ? (o.recurring as Deadline["recurring"]) : "none",
    reminderDaysBefore: lead,
    createdAt: isIso(o.createdAt) ? o.createdAt : now,
    updatedAt: isIso(o.updatedAt) ? o.updatedAt : now,
  };
  if (typeof o.notes === "string" && o.notes) item.notes = o.notes;
  if (isIso(o.snoozedUntil)) item.snoozedUntil = o.snoozedUntil;
  return item;
}

/** Parse what is in localStorage. Corrupt JSON, a non-array value or bad items never crash the app: they are skipped. */
export function parseStored(raw: string | null): Deadline[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const seen = new Set<string>();
    const out: Deadline[] = [];
    for (const item of data) {
      const d = normalizeDeadline(item);
      if (d && !seen.has(d.id)) {
        seen.add(d.id);
        out.push(d);
      }
    }
    return out;
  } catch {
    return [];
  }
}

function read(): Deadline[] {
  if (typeof window === "undefined") return [];
  return parseStored(localStorage.getItem(KEY));
}

function write(items: Deadline[]): void {
  localStorage.setItem(KEY, JSON.stringify(items));
}

export const localStorageService: DeadlineService = {
  async getAll() {
    return read();
  },
  async create(input) {
    const item: Deadline = { ...input, id: genId(), createdAt: ts(), updatedAt: ts() };
    write([...read(), item]);
    return item;
  },
  async update(id, changes) {
    const all = read();
    const i = all.findIndex((d) => d.id === id);
    if (i === -1) throw new Error(`Deadline ${id} not found`);
    all[i] = { ...all[i], ...changes, updatedAt: ts() };
    write(all);
    return all[i];
  },
  async remove(id) {
    write(read().filter((d) => d.id !== id));
  },
};

// Active backend — change this single line when migrating to Supabase
export const deadlineService: DeadlineService = localStorageService;

// ─── Sample data seed (runs once on empty store) ──────────────────────────

function daysFromNow(days: number, hour = 12): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

const SAMPLES: DeadlineInput[] = [
  {
    title: "Pay Rent",
    category: "Bills",
    dueDate: daysFromNow(-1, 10),
    notes: "Transfer via bank app",
    isComplete: false,
    recurring: "monthly",
    reminderDaysBefore: 3,
  },
  {
    title: "Deploy App to Production",
    category: "Work",
    dueDate: daysFromNow(0, 17),
    notes: "Run smoke tests first",
    isComplete: false,
    recurring: "none",
    reminderDaysBefore: 1,
  },
  {
    title: "Submit Client Report Draft",
    category: "Work",
    dueDate: daysFromNow(2, 12),
    isComplete: false,
    recurring: "none",
    reminderDaysBefore: 1,
  },
  {
    title: "Netflix Subscription Renewal",
    category: "Subscriptions",
    dueDate: daysFromNow(5, 9),
    isComplete: false,
    recurring: "monthly",
    reminderDaysBefore: 3,
  },
  {
    title: "Final Exam Study Plan",
    category: "School",
    dueDate: daysFromNow(6, 14),
    notes: "Chapters 7–12",
    isComplete: false,
    recurring: "none",
    reminderDaysBefore: 7,
  },
  {
    title: "Domain Renewal",
    category: "Renewal",
    dueDate: daysFromNow(12, 9),
    isComplete: false,
    recurring: "yearly",
    reminderDaysBefore: 7,
  },
];

const SEEDED_KEY = "pdd-seeded-v1";

/** Adds the sample deadlines the first time only. (It used to re-seed whenever the list was empty, so deleting everything brought them back.) */
export async function seedIfEmpty(): Promise<void> {
  if (typeof window === "undefined") return;
  if (localStorage.getItem(SEEDED_KEY)) return;
  const all = await deadlineService.getAll();
  if (all.length === 0) {
    for (const s of SAMPLES) {
      await deadlineService.create(s);
    }
  }
  localStorage.setItem(SEEDED_KEY, "1");
}
