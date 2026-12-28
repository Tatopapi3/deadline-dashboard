"use client";

import { useState } from "react";
import type { DeadlineInput } from "@/lib/types";
import { toLocalInput } from "@/lib/localTime";
import { IconSparkle } from "./icons";

const EXAMPLES = ["Pay rent on the 1st every month", "Dentist Friday 3pm, remind me a day before", "Renew passport by March 3"];

export interface DeadlineDraft {
  title: string;
  category: string;
  dueDate: string; // local "YYYY-MM-DDTHH:mm"
  notes: string;
  recurring: DeadlineInput["recurring"];
  reminderDaysBefore: number;
}

interface Props {
  categories: string[];
  onDraft: (draft: DeadlineDraft) => void;
}

export default function QuickAdd({ categories, onDraft }: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/quick-add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: value, now: toLocalInput(new Date()), categories }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");
      onDraft(data as DeadlineDraft);
      setText("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} aria-label="Quick add a deadline with AI" className="panel p-3 sm:p-4">
      <label htmlFor="quick-add" className="flex items-center gap-2 px-1 pb-2 text-sm font-extrabold text-ink">
        <span className="grid h-6 w-6 place-items-center rounded-lg text-white" style={{ background: "var(--brand-grad)" }}><IconSparkle className="h-3.5 w-3.5" /></span>
        Quick add
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="quick-add"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={400}
          placeholder="Say it the way you would to a friend…"
          className="min-h-12 min-w-0 flex-1 rounded-xl border border-line-strong bg-surface-solid px-4 text-[15px] text-ink placeholder:text-ink-3"
        />
        <button type="submit" disabled={busy || !text.trim()} className="btn btn-primary min-h-12 sm:px-6">
          {busy ? "Reading…" : "Add it"}
        </button>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-semibold text-ink-3">Try:</span>
        {EXAMPLES.map((ex) => (
          <button key={ex} type="button" onClick={() => setText(ex)} className="chip hover:border-[color:var(--brand)] hover:text-ink">{ex}</button>
        ))}
      </div>
      <p className="mt-2 px-1 text-xs text-ink-3" aria-live="polite">
        {error ? <span className="font-semibold" style={{ color: "#b3470a" }}>{error}</span> : "Claude reads the sentence and fills in the form. Nothing is saved until you confirm."}
      </p>
    </form>
  );
}
