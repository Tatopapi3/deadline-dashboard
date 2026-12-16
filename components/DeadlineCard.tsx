import { Deadline, URGENCY_CONFIG } from "@/lib/types";
import { getUrgency, getTimeRemaining, formatDueDate } from "@/lib/urgency";
import { RECURRING_LABELS } from "@/lib/recurring";
import { isSnoozed, snoozeAvailable } from "@/lib/reminders";
import SnoozeMenu from "./SnoozeMenu";

interface Props {
  deadline: Deadline;
  onEdit: (d: Deadline) => void;
  onDelete: (id: string) => void;
  onComplete: (id: string) => void;
  onUncomplete: (id: string) => void;
  onSnooze: (id: string, until: Date | null) => void;
}

export default function DeadlineCard({
  deadline: d,
  onEdit,
  onDelete,
  onComplete,
  onUncomplete,
  onSnooze,
}: Props) {
  const urgency = getUrgency(d.dueDate, d.isComplete);
  const cfg = URGENCY_CONFIG[urgency];
  const timeStr = getTimeRemaining(d.dueDate, d.isComplete);
  const dateStr = formatDueDate(d.dueDate);

  async function handleDelete() {
    if (confirm(`Delete "${d.title}"?`)) {
      onDelete(d.id);
    }
  }

  return (
    <div
      className={`rise relative overflow-hidden rounded-2xl border p-4 pl-5 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${cfg.cardClass}`}
      role="article"
      aria-label={`${d.title} — ${cfg.label}`}
    >
      <span aria-hidden className={`absolute left-0 top-0 bottom-0 w-1.5 ${cfg.dotClass}`} />
      <div className="flex items-start gap-3">
        {/* Complete toggle */}
        <button
          onClick={() => (d.isComplete ? onUncomplete(d.id) : onComplete(d.id))}
          aria-label={d.isComplete ? "Mark as incomplete" : "Mark as complete"}
          className={`mt-0.5 w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all ${
            d.isComplete
              ? "bg-emerald-500 border-emerald-500"
              : `border-slate-300 dark:border-slate-600 hover:border-violet-400 dark:hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/30`
          }`}
        >
          {d.isComplete && (
            <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
          )}
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3
              className={`font-semibold text-sm leading-snug ${
                d.isComplete
                  ? "line-through text-slate-400 dark:text-slate-500"
                  : "text-slate-900 dark:text-slate-100"
              }`}
            >
              {d.title}
            </h3>

            {/* Action buttons */}
            <div className="flex items-center gap-0.5 flex-shrink-0 -mr-1 -mt-0.5">
              {snoozeAvailable(d) && <SnoozeMenu deadline={d} onSnooze={onSnooze} />}
              <button
                onClick={() => onEdit(d)}
                aria-label="Edit deadline"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/70 dark:hover:bg-white/10 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </button>
              <button
                onClick={handleDelete}
                aria-label="Delete deadline"
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-2">
            {/* Category badge */}
            <span
              className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${cfg.badgeClass}`}
            >
              {d.category}
            </span>

            {/* Urgency dot + time remaining */}
            <span className="flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dotClass}`} />
              <span className={`text-xs font-medium ${cfg.textClass}`}>{timeStr}</span>
            </span>

            {/* Due date */}
            <span className="text-xs text-slate-400 dark:text-slate-500">{dateStr}</span>

            {/* Snoozed chip */}
            {isSnoozed(d) && d.snoozedUntil && (
              <span className="text-[10px] font-semibold text-violet-600 dark:text-violet-300 bg-violet-100 dark:bg-violet-900/40 rounded-full px-2 py-0.5">
                🔕 Snoozed until {formatDueDate(d.snoozedUntil)}
              </span>
            )}

            {/* Recurring badge */}
            {d.recurring !== "none" && (
              <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 flex items-center gap-0.5">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {RECURRING_LABELS[d.recurring]}
              </span>
            )}
          </div>

          {/* Notes */}
          {d.notes && (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {d.notes}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
