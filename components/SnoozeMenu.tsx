"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Deadline } from "@/lib/types";
import { SNOOZE_OPTIONS, SnoozeChoice, isSnoozed, snoozeTarget } from "@/lib/reminders";
import { IconBell, IconBellOff } from "./icons";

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
        className={`icon-btn ${snoozed ? "!text-[color:var(--brand)]" : ""}`}
      >
        {snoozed ? <IconBellOff className="h-4 w-4" /> : <IconBell className="h-4 w-4" />}
      </button>

      {open && pos && createPortal(
        <div
          ref={menu}
          id={menuId}
          role="menu"
          aria-label={`Snooze “${d.title}”`}
          onKeyDown={onMenuKey}
          style={{ position: "fixed", top: pos.top, right: pos.right }}
          className="pop z-50 min-w-[12.5rem] rounded-2xl border border-line bg-surface-solid p-1.5 shadow-[var(--shadow-3)]"
        >
          <div className="px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider text-ink-3" aria-hidden>
            Snooze for
          </div>
          {SNOOZE_OPTIONS.map((o, i) => (
            <button
              key={o.id}
              ref={(el) => { items.current[i] = el; }}
              role="menuitem"
              onClick={() => choose(o.id)}
              className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-2 hover:bg-surface-2 hover:text-ink focus:bg-surface-2 focus:text-ink"
            >
              {o.label}
            </button>
          ))}
          {snoozed && (
            <button
              ref={(el) => { items.current[SNOOZE_OPTIONS.length] = el; }}
              role="menuitem"
              onClick={() => { onSnooze(d.id, null); close(); }}
              className="urg-overdue w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[color:var(--u-ink)] hover:bg-[color:var(--u-soft)] focus:bg-[color:var(--u-soft)]"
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
