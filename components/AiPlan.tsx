"use client";

import { useState } from "react";
import type { Deadline } from "@/lib/types";
import { toLocalInput } from "@/lib/localTime";

interface Plan {
  headline: string;
  focus: { title: string; why: string; when: string }[];
  watchOut: string;
}

export default function AiPlan({ deadlines }: { deadlines: Deadline[] }) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const active = deadlines.filter((d) => !d.isComplete);

  async function run() {
    if (busy || active.length === 0) return;
    setBusy(true);
    setError("");
    try {
      const open = [...active]
        .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
        .slice(0, 40)
        .map((d) => ({ title: d.title, category: d.category, notes: d.notes ?? "", due: toLocalInput(new Date(d.dueDate)) }));
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ now: toLocalInput(new Date()), deadlines: open }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");
      setPlan(data as Plan);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!plan) {
    return (
      <div className="mb-5 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span aria-live="polite">{error ? <span className="text-red-500">{error}</span> : "Not sure where to start? Claude reads your open deadlines (titles, categories, dates) and suggests an order."}</span>
        <button
          onClick={run}
          disabled={busy || active.length === 0}
          className="flex-shrink-0 border border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 disabled:opacity-50 disabled:cursor-not-allowed font-bold px-3 py-2 rounded-xl transition-colors"
        >
          {busy ? "Thinking…" : "🧭 Plan my week"}
        </button>
      </div>
    );
  }

  return (
    <section className="mb-5 rounded-2xl border border-violet-200/80 dark:border-violet-800/60 glass shadow-lg shadow-violet-500/10 p-5" aria-label="AI plan">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-violet-900 dark:text-violet-200">{plan.headline}</p>
        <button onClick={() => setPlan(null)} aria-label="Dismiss plan" className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-lg leading-none">×</button>
      </div>
      <ol className="mt-3 space-y-2">
        {plan.focus.map((f, i) => (
          <li key={i} className="flex gap-3 text-sm">
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-violet-600 text-white text-[11px] font-bold grid place-items-center mt-0.5">{i + 1}</span>
            <span className="text-slate-700 dark:text-slate-300">
              <b className="text-slate-900 dark:text-white">{f.title}</b> <span className="text-violet-700 dark:text-violet-300 font-medium">· {f.when}</span>
              <br />
              <span className="text-slate-500 dark:text-slate-400">{f.why}</span>
            </span>
          </li>
        ))}
      </ol>
      {plan.watchOut && <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">⚠️ {plan.watchOut}</p>}
      <button onClick={run} disabled={busy} className="mt-3 text-xs text-violet-700 dark:text-violet-300 hover:underline disabled:opacity-50">
        {busy ? "Thinking…" : "Re-plan"}
      </button>
    </section>
  );
}
