"use client";

import { useState } from "react";
import type { Deadline } from "@/lib/types";
import { toLocalInput } from "@/lib/localTime";
import { IconClose, IconCompass } from "./icons";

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
      <div className="panel flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-[color:var(--brand)]"><IconCompass /></span>
          <p className="text-[13px] leading-snug text-ink-2" aria-live="polite">
            {error ? <span className="font-semibold" style={{ color: "#b3470a" }}>{error}</span> : <><b className="text-ink">Not sure where to start?</b> Claude reads your open deadlines (titles, categories, dates) and suggests an order.</>}
          </p>
        </div>
        <button onClick={run} disabled={busy || active.length === 0} className="btn">{busy ? "Thinking…" : "Plan my week"}</button>
      </div>
    );
  }

  return (
    <section className="panel pop p-5 sm:p-6" aria-label="AI plan">
      <div className="flex items-start justify-between gap-3">
        <p className="text-base font-bold leading-snug text-ink">{plan.headline}</p>
        <button onClick={() => setPlan(null)} aria-label="Dismiss plan" className="icon-btn -mr-2 -mt-2"><IconClose /></button>
      </div>
      <ol className="mt-4 space-y-3">
        {plan.focus.map((f, i) => (
          <li key={i} className="flex gap-3 text-sm">
            <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-extrabold text-white" style={{ background: "var(--brand-grad)" }}>{i + 1}</span>
            <span className="text-ink-2">
              <b className="text-ink">{f.title}</b> <span className="font-semibold text-[color:var(--brand)]">· {f.when}</span>
              <br />
              <span className="text-ink-3">{f.why}</span>
            </span>
          </li>
        ))}
      </ol>
      {plan.watchOut && <p className="urg-today mt-4 rounded-xl px-3 py-2 text-[13px] font-semibold" style={{ background: "var(--u-soft)", color: "var(--u-ink)" }}>Watch out: {plan.watchOut}</p>}
      <button onClick={run} disabled={busy} className="btn mt-4 !min-h-9">{busy ? "Thinking…" : "Re-plan"}</button>
    </section>
  );
}
