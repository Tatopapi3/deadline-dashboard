"use client";

import { Deadline } from "@/lib/types";
import { SNOOZE_OPTIONS, SnoozeChoice, snoozeTarget } from "@/lib/reminders";
import { formatDueDate } from "@/lib/urgency";
import type { ReminderAlert } from "@/hooks/useNotifications";

interface Props {
  alerts: ReminderAlert[];
  deadlines: Deadline[];
  onSnooze: (id: string, until: Date | null) => void;
  onDismiss: (id: string) => void;
}

const MAX_VISIBLE = 3;

/** In-page twin of the browser notification: shows what is due and lets you snooze it without leaving the app. */
export default function ReminderToasts({ alerts, deadlines, onSnooze, onDismiss }: Props) {
  // only reminders whose deadline still exists and is still open
  const live = alerts
    .map((a) => ({ alert: a, deadline: deadlines.find((d) => d.id === a.id) }))
    .filter((x): x is { alert: ReminderAlert; deadline: Deadline } => !!x.deadline && !x.deadline.isComplete);
  if (live.length === 0) return null;
  const shown = live.slice(-MAX_VISIBLE);
  const hidden = live.length - shown.length;

  function snooze(id: string, choice: SnoozeChoice) {
    onSnooze(id, snoozeTarget(choice));
    onDismiss(id);
  }

  return (
    <div role="region" aria-label="Reminders" aria-live="polite" className="fixed bottom-4 right-4 z-40 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
      {shown.map(({ alert, deadline: d }) => (
        <div
          key={alert.id}
          onKeyDown={(e) => { if (e.key === "Escape") onDismiss(alert.id); }}
          className="rise rounded-2xl border border-violet-200 dark:border-violet-800/60 bg-white/95 dark:bg-slate-900/95 backdrop-blur p-3.5 shadow-xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-300">🔔 Reminder</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{d.title}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Due {formatDueDate(d.dueDate)} · {d.category}</p>
            </div>
            <button
              onClick={() => onDismiss(alert.id)}
              aria-label={`Dismiss reminder for ${d.title}`}
              className="p-1 -mr-1 -mt-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5" role="group" aria-label={`Snooze ${d.title}`}>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-0.5">Snooze:</span>
            {SNOOZE_OPTIONS.map((o) => (
              <button
                key={o.id}
                onClick={() => snooze(d.id, o.id)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      ))}
      {hidden > 0 && <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">+{hidden} more reminder{hidden === 1 ? "" : "s"}</p>}
    </div>
  );
}
