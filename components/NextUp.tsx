"use client";

import { useEffect, useState } from "react";
import { Deadline, URGENCY_CONFIG } from "@/lib/types";
import { countdownParts, formatDueDate, getUrgency, timeUsed } from "@/lib/urgency";
import { snoozeAvailable } from "@/lib/reminders";
import { UrgencyIcon, IconCheck, IconEdit } from "./icons";
import SnoozeMenu from "./SnoozeMenu";

interface Props {
  deadline: Deadline;
  onComplete: (id: string) => void;
  onEdit: (d: Deadline) => void;
  onSnooze: (id: string, until: Date | null) => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The one thing that needs you first, big, with a live countdown. */
export default function NextUp({ deadline: d, onComplete, onEdit, onSnooze }: Props) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const urgency = getUrgency(d.dueDate, d.isComplete, now);
  const cfg = URGENCY_CONFIG[urgency];
  const parts = countdownParts(d.dueDate, now);
  const used = Math.round(timeUsed(d.createdAt, d.dueDate, now) * 100);
  const over = parts?.direction === "over";

  const cells: { v: string; l: string }[] = parts
    ? [
        ...(parts.days > 0 ? [{ v: String(parts.days), l: parts.days === 1 ? "day" : "days" }] : []),
        { v: pad(parts.hours), l: "hrs" },
        { v: pad(parts.minutes), l: "min" },
        { v: pad(parts.seconds), l: "sec" },
      ]
    : [];

  return (
    <section aria-label="Next up" className={`${cfg.cls} rise panel relative overflow-hidden p-5 sm:p-7`} style={{ borderRadius: "var(--r-lg)", boxShadow: "var(--shadow-2)" }}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-1.5" style={{ background: "var(--u)" }} />
      <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full opacity-60 blur-3xl" style={{ background: "var(--u-soft)" }} />

      <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-3">{over ? "Needs you now" : "Next up"}</span>
            <span className="pill"><UrgencyIcon kind={cfg.icon} /> {cfg.label}</span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-[1.75rem] font-extrabold leading-tight tracking-tight text-ink break-words">{d.title}</h2>
          <p className="mt-1.5 text-sm text-ink-2">
            <span className="chip mr-2">{d.category}</span>
            {formatDueDate(d.dueDate, now)}
          </p>
          {d.notes && <p className="mt-2 text-sm text-ink-3 line-clamp-2 max-w-prose">{d.notes}</p>}
        </div>

        <div className="shrink-0">
          <div role="timer" aria-label={parts ? `${over ? "Overdue by" : "Time left:"} ${parts.days} days ${parts.hours} hours ${parts.minutes} minutes` : undefined} className="flex items-end gap-2 sm:gap-2.5">
            {cells.map((c) => (
              <div key={c.l} className="min-w-[3.4rem] rounded-2xl px-2.5 py-2 text-center" style={{ background: "var(--u-soft)" }}>
                <div className="text-2xl sm:text-3xl font-extrabold tabular-nums leading-none" style={{ color: "var(--u-ink)" }}>{c.v}</div>
                <div className="mt-1 text-[11px] font-bold uppercase tracking-wider text-ink-3">{c.l}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs font-semibold text-ink-3 sm:text-right">{over ? "past the deadline" : "until it is due"}</p>
        </div>
      </div>

      <div className="relative mt-5">
        <div className="meter" aria-hidden><span style={{ width: `${used}%` }} /></div>
        <div className="mt-1.5 flex justify-between text-xs text-ink-3"><span>{used}% of the time used</span>{!over && <span>{parts?.days === 0 ? "less than a day to go" : ""}</span>}</div>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center gap-2">
        <button onClick={() => onComplete(d.id)} className="btn btn-primary"><IconCheck className="w-4 h-4" /> Mark done</button>
        <button onClick={() => onEdit(d)} className="btn"><IconEdit className="w-4 h-4" /> Edit</button>
        {snoozeAvailable(d, now) && <SnoozeMenu deadline={d} onSnooze={onSnooze} />}
      </div>
    </section>
  );
}
