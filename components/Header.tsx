"use client";

import { useSyncExternalStore } from "react";
import { IconCalendarDown, IconMoon, IconPlus, IconSun } from "./icons";

interface Props {
  onAdd: () => void;
  onExport: () => void;
  exportCount: number;
}

/** The theme lives on <html class="dark"> (set before paint by the layout script): read it from there. */
function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
const isDark = () => document.documentElement.classList.contains("dark");

export default function Header({ onAdd, onExport, exportCount }: Props) {
  const dark = useSyncExternalStore(subscribeTheme, isDark, () => false);

  function toggleDark() {
    const next = !dark;
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("pdd-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("pdd-theme", "light");
    }
  }

  return (
    <header className="sticky top-0 z-20 glass border-b border-line">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span aria-hidden className="w-9 h-9 rounded-xl grid place-items-center text-white shadow-lg shadow-violet-500/30 shrink-0" style={{ background: "var(--brand-grad)" }}>
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4.5" width="18" height="16.5" rx="3" /><path d="M8 2.5v4M16 2.5v4M3 10h18M8.5 15.5l2.3 2.3 4.7-4.8" /></svg>
          </span>
          <h1 className="text-[15px] font-extrabold tracking-tight text-ink truncate">
            Deadline <span className="hidden min-[420px]:inline">Dashboard</span>
          </h1>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button onClick={toggleDark} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} className="icon-btn">
            {dark ? <IconSun /> : <IconMoon />}
          </button>

          <button
            onClick={onExport}
            disabled={exportCount === 0}
            aria-label={`Export ${exportCount} open deadline${exportCount === 1 ? "" : "s"} to calendar (.ics)`}
            title="Export open deadlines to a calendar file (.ics)"
            className="btn !px-2.5 sm:!px-3.5"
          >
            <IconCalendarDown className="w-4 h-4" />
            <span className="hidden sm:inline">Export .ics</span>
          </button>

          <button onClick={onAdd} className="btn btn-primary !px-3 sm:!px-4" aria-label="Add deadline">
            <IconPlus className="w-4 h-4" />
            <span className="hidden min-[420px]:inline">Add deadline</span>
          </button>
        </div>
      </div>
    </header>
  );
}
