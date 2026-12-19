"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Deadline } from "@/lib/types";
import { SNOOZE_OPTIONS, SnoozeChoice, isSnoozed, snoozeTarget } from "@/lib/reminders";

interface Props {
  deadline: Deadline;
  onSnooze: (id: string, until: Date | null) => void;
}

/** Bell button + menu on a card: snooze the reminder for 10 minutes, 1 hour or until tomorrow morning, or clear the snooze. */
export default function SnoozeMenu({ deadline: d, onSnooze }: Props) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();
  const snoozed = isSnoozed(d);
  const count = SNOOZE_OPTIONS.length + (snoozed ? 1 : 0);

  // The menu is rendered in a portal: the card clips its children (overflow-hidden), which cut the menu off.
  useEffect(() => {
    if (!open) return;
    items.current[0]?.focus();
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
    };
    const onMove = () => setOpen(false); // the anchor moves on scroll/resize: simply close
    document.addEventListener("mousedown", onDown);
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open]);

  function toggle() {
    if (!open) {
      const r = button.current?.getBoundingClientRect();
      if (r) setPos({ top: r.bottom + 4, right: window.innerWidth - r.right });
    }
    setOpen((o) => !o);
  }

  function close(returnFocus = true) {
    setOpen(false);
    if (returnFocus) button.current?.focus();
  }

  function choose(choice: SnoozeChoice) {
    onSnooze(d.id, snoozeTarget(choice));
    close();
  }

  function onMenuKey(e: React.KeyboardEvent) {
    const i = items.current.findIndex((el) => el === document.activeElement);
    const go = (n: number) => {
      e.preventDefault();
      items.current[(n + count) % count]?.focus();
    };
    if (e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(count - 1);
    else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") close(false);
  }

  const label = snoozed ? "Reminder snoozed. Change snooze" : "Snooze reminder";

  return (
    <>
      <button
        ref={button}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            toggle();
          }
        }}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        className={`p-1.5 rounded-lg transition-colors hover:bg-white/70 dark:hover:bg-white/10 ${snoozed ? "text-violet-600 dark:text-violet-300" : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"}`}
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      </button>

      {open && pos && createPortal(
        <div
          ref={menu}
          id={menuId}
          role="menu"
          aria-label={`Snooze “${d.title}”`}
          onKeyDown={onMenuKey}
          style={{ position: "fixed", top: pos.top, right: pos.right }}
          className="z-50 min-w-[11rem] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-1"
        >
          <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400" aria-hidden>
            Snooze for
          </div>
          {SNOOZE_OPTIONS.map((o, i) => (
            <button
              key={o.id}
              ref={(el) => { items.current[i] = el; }}
              role="menuitem"
              onClick={() => choose(o.id)}
              className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-slate-100 dark:focus:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              {o.label}
            </button>
          ))}
          {snoozed && (
            <button
              ref={(el) => { items.current[SNOOZE_OPTIONS.length] = el; }}
              role="menuitem"
              onClick={() => { onSnooze(d.id, null); close(); }}
              className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 focus:bg-red-50 dark:focus:bg-red-950/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              Clear snooze
            </button>
          )}
        </div>,
        document.querySelector("main") ?? document.body // inside the page landmark, so screen readers keep it in context
      )}
    </>
  );
}
