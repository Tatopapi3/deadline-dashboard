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

function read(): Deadline[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Deadline[]) : [];
  } catch {
    return [];
  }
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

export async function seedIfEmpty(): Promise<void> {
  const all = await deadlineService.getAll();
  if (all.length > 0) return;
  for (const s of SAMPLES) {
    await deadlineService.create(s);
  }
}
