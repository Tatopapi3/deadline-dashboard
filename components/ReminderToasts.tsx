"use client";

import { Deadline } from "@/lib/types";
import { SNOOZE_OPTIONS, SnoozeChoice, snoozeTarget } from "@/lib/reminders";
import { formatDueDate } from "@/lib/urgency";
import type { ReminderAlert } from "@/hooks/useNotifications";
import { IconBell, IconClose } from "./icons";

interface Props {
  alerts: ReminderAlert[];
  deadlines: Deadline[];
  onSnooze: (id: string, until: Date | null) => void;
  onDismiss: (id: string) => void;
}

const MAX_VISIBLE = 2;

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
    <div role="region" aria-label="Reminders" aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-3 z-40 flex flex-col items-stretch gap-2 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[22rem]">
      {shown.map(({ alert, deadline: d }, i) => (
        <div
          key={alert.id}
          onKeyDown={(e) => { if (e.key === "Escape") onDismiss(alert.id); }}
          className={`slide-in pointer-events-auto relative ${i > 0 ? "max-sm:hidden " : ""} overflow-hidden rounded-2xl border border-line bg-surface-solid p-4 shadow-[var(--shadow-3)]`}
        >
          <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: "var(--brand-grad)" }} />
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-[color:var(--brand)]"><IconBell /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-ink-3">Reminder</p>
              <p className="mt-0.5 truncate text-[15px] font-bold text-ink">{d.title}</p>
              <p className="text-[13px] text-ink-2">Due {formatDueDate(d.dueDate)} · {d.category}</p>
            </div>
            <button onClick={() => onDismiss(alert.id)} aria-label={`Dismiss reminder for ${d.title}`} className="icon-btn -mr-2 -mt-2 !h-9 !w-9"><IconClose className="h-4 w-4" /></button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label={`Snooze ${d.title}`}>
            <span className="mr-0.5 text-xs font-semibold text-ink-3">Snooze</span>
            {SNOOZE_OPTIONS.map((o) => (
              <button key={o.id} onClick={() => snooze(d.id, o.id)} className="chip min-h-8 hover:border-[color:var(--brand)] hover:text-ink">{o.label}</button>
            ))}
          </div>
        </div>
      ))}
      {hidden > 0 && <p className="pointer-events-auto text-center text-xs font-semibold text-ink-3 max-sm:hidden">+{hidden} more reminder{hidden === 1 ? "" : "s"}</p>}
      {shown.length + hidden > 1 && <p className="pointer-events-auto text-center text-xs font-semibold text-ink-3 sm:hidden">+{shown.length + hidden - 1} more reminder{shown.length + hidden - 1 === 1 ? "" : "s"}</p>}
    </div>
  );
}
