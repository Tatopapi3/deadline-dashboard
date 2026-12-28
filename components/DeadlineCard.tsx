import { Deadline, URGENCY_CONFIG } from "@/lib/types";
import { getUrgency, getTimeRemaining, formatDueDate, timeUsed } from "@/lib/urgency";
import { RECURRING_LABELS } from "@/lib/recurring";
import { isSnoozed, snoozeAvailable } from "@/lib/reminders";
import SnoozeMenu from "./SnoozeMenu";
import { IconBellOff, IconCheck, IconEdit, IconRepeat, IconTrash, UrgencyIcon } from "./icons";

interface Props {
  deadline: Deadline;
  onEdit: (d: Deadline) => void;
  onDelete: (id: string) => void;
  onComplete: (id: string) => void;
  onUncomplete: (id: string) => void;
  onSnooze: (id: string, until: Date | null) => void;
}

export default function DeadlineCard({ deadline: d, onEdit, onDelete, onComplete, onUncomplete, onSnooze }: Props) {
  const urgency = getUrgency(d.dueDate, d.isComplete);
  const cfg = URGENCY_CONFIG[urgency];
  const timeStr = getTimeRemaining(d.dueDate, d.isComplete);
  const dateStr = formatDueDate(d.dueDate);
  const showMeter = !d.isComplete;
  const used = Math.round(timeUsed(d.createdAt, d.dueDate) * 100);

  function handleDelete() {
    if (confirm(`Delete "${d.title}"?`)) onDelete(d.id);
  }

  return (
    <article
      className={`${cfg.cls} rise group panel relative overflow-hidden transition-[transform,box-shadow] duration-200 hover:-translate-y-px hover:shadow-[var(--shadow-2)] ${d.isComplete ? "opacity-90" : ""}`}
      aria-label={`${d.title}, ${cfg.label}`}
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: "var(--u)" }} />

      <div className="flex items-start gap-1 py-3 pl-2 pr-2 sm:pl-3">
        {/* Complete toggle: a 44px tap target around a 24px circle */}
        <button
          onClick={() => (d.isComplete ? onUncomplete(d.id) : onComplete(d.id))}
          aria-label={d.isComplete ? `Mark "${d.title}" as not done` : `Mark "${d.title}" as done`}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
        >
          <span className={`grid h-6 w-6 place-items-center rounded-full border-2 transition-colors ${d.isComplete ? "border-[color:var(--u)] bg-[color:var(--u)] text-white" : "border-line-strong text-transparent group-hover:border-[color:var(--u)] hover:text-[color:var(--u)]"}`}>
            <IconCheck className="h-3.5 w-3.5" />
          </span>
        </button>

        <div className="min-w-0 flex-1 pt-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className={`text-[15px] font-bold leading-snug break-words ${d.isComplete ? "line-through text-ink-3" : "text-ink"}`}>{d.title}</h3>
            <div className="-mt-1.5 -mr-1 flex shrink-0 items-center">
              {snoozeAvailable(d) && <SnoozeMenu deadline={d} onSnooze={onSnooze} />}
              <button onClick={() => onEdit(d)} aria-label={`Edit "${d.title}"`} className="icon-btn"><IconEdit className="h-4 w-4" /></button>
              <button onClick={handleDelete} aria-label={`Delete "${d.title}"`} className="icon-btn danger"><IconTrash className="h-4 w-4" /></button>
            </div>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="pill">
              <UrgencyIcon kind={cfg.icon} />
              {d.isComplete ? "Done" : urgency === "overdue" ? timeStr : `${cfg.short} · ${timeStr}`}
            </span>
            <span className="text-[13px] font-medium text-ink-2">{dateStr}</span>
            <span className="chip">{d.category}</span>
            {d.recurring !== "none" && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-3"><IconRepeat />{RECURRING_LABELS[d.recurring]}</span>
            )}
            {isSnoozed(d) && d.snoozedUntil && (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 border border-line px-2 py-0.5 text-xs font-semibold text-ink-2"><IconBellOff className="h-3 w-3" />Snoozed until {formatDueDate(d.snoozedUntil)}</span>
            )}
          </div>

          {d.notes && <p className="mt-2 text-[13px] leading-relaxed text-ink-3 line-clamp-2">{d.notes}</p>}
        </div>
      </div>

      {showMeter && (
        <div className="px-4 pb-3 pl-5" aria-hidden>
          <div className="meter"><span style={{ width: `${used}%` }} /></div>
        </div>
      )}
    </article>
  );
}
