"use client";

import { useState } from "react";
import type { DeadlineInput } from "@/lib/types";
import { toLocalInput } from "@/lib/localTime";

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
    <form onSubmit={submit} className="mb-5" aria-label="Quick add a deadline with AI">
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={400}
          placeholder='Type it like you’d say it: "renew passport by March 3, remind me a week before"'
          className="flex-1 min-w-0 glass shadow-sm border border-slate-200/80 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
        />
        <button
          type="submit"
          disabled={busy || !text.trim()}
          className="flex-shrink-0 flex items-center gap-1.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 shadow-lg shadow-violet-500/25 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold px-5 rounded-2xl transition-all"
        >
          <span aria-hidden>✨</span>
          {busy ? "Reading…" : "Quick add"}
        </button>
      </div>
      <p className="mt-1.5 text-[11px] text-slate-400" aria-live="polite">
        {error ? <span className="text-red-500">{error}</span> : "Claude reads this one sentence and fills in the form for you to confirm. Nothing is saved until you do."}
      </p>
    </form>
  );
}
