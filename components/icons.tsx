import type { UrgencyIconKey } from "@/lib/types";

type P = { className?: string };
const base = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** One distinct shape per urgency level, so the level is readable without colour. */
export function UrgencyIcon({ kind, className = "w-3.5 h-3.5" }: { kind: UrgencyIconKey } & P) {
  switch (kind) {
    case "overdue": // triangle with exclamation
      return <svg viewBox="0 0 24 24" className={className} {...base}><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" /><path d="M12 9v4M12 17h.01" /></svg>;
    case "today": // bolt
      return <svg viewBox="0 0 24 24" className={className} {...base}><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" /></svg>;
    case "soon": // hourglass
      return <svg viewBox="0 0 24 24" className={className} {...base}><path d="M6 2h12M6 22h12M7 2v4a5 5 0 002 4l3 2-3 2a5 5 0 00-2 4v4M17 2v4a5 5 0 01-2 4l-3 2 3 2a5 5 0 012 4v4" /></svg>;
    case "week": // calendar
      return <svg viewBox="0 0 24 24" className={className} {...base}><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>;
    case "later": // sprout
      return <svg viewBox="0 0 24 24" className={className} {...base}><path d="M12 22V11M12 11c0-4 3-6 8-6 0 4-3 6-8 6zM12 14c0-3-2.5-5-7-5 0 3.5 2.5 5 7 5z" /></svg>;
    case "complete": // check in circle
      return <svg viewBox="0 0 24 24" className={className} {...base}><circle cx="12" cy="12" r="10" /><path d="M8 12.5l3 3 5-6" /></svg>;
  }
}

export const IconPlus = ({ className = "w-4 h-4" }: P) => <svg viewBox="0 0 24 24" className={className} {...base} strokeWidth={2.5}><path d="M12 5v14M5 12h14" /></svg>;
export const IconCalendarDown = ({ className = "w-4 h-4" }: P) => <svg viewBox="0 0 24 24" className={className} {...base}><path d="M8 7V3m8 4V3M4 11h16M5 21h14a1 1 0 001-1V7a1 1 0 00-1-1H5a1 1 0 00-1 1v13a1 1 0 001 1zm7-9v6m0 0l-2.5-2.5M12 18l2.5-2.5" /></svg>;
export const IconEdit = ({ className = "w-4 h-4" }: P) => <svg viewBox="0 0 24 24" className={className} {...base}><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.4-9.4a2 2 0 112.8 2.8L11.8 15H9v-2.8l8.6-8.6z" /></svg>;
export const IconTrash = ({ className = "w-4 h-4" }: P) => <svg viewBox="0 0 24 24" className={className} {...base}><path d="M19 7l-.9 12.1A2 2 0 0116.1 21H7.9a2 2 0 01-2-1.9L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>;
export const IconBell = ({ className = "w-4 h-4" }: P) => <svg viewBox="0 0 24 24" className={className} {...base}><path d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>;
export const IconBellOff = ({ className = "w-4 h-4" }: P) => <svg viewBox="0 0 24 24" className={className} {...base}><path d="M13.7 21a2 2 0 01-3.4 0M18 8a6 6 0 00-9.3-5M6.3 6.3A6 6 0 006 8c0 7-3 9-3 9h14M2 2l20 20" /></svg>;
export const IconRepeat = ({ className = "w-3.5 h-3.5" }: P) => <svg viewBox="0 0 24 24" className={className} {...base}><path d="M17 1l4 4-4 4M3 11V9a4 4 0 014-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 01-4 4H3" /></svg>;
export const IconSparkle = ({ className = "w-4 h-4" }: P) => <svg viewBox="0 0 24 24" className={className} {...base}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z" /></svg>;
export const IconCheck = ({ className = "w-4 h-4" }: P) => <svg viewBox="0 0 24 24" className={className} {...base} strokeWidth={3}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
export const IconSun = ({ className = "w-4 h-4" }: P) => <svg viewBox="0 0 24 24" className={className} {...base}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
export const IconMoon = ({ className = "w-4 h-4" }: P) => <svg viewBox="0 0 24 24" className={className} {...base}><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" /></svg>;
export const IconClose = ({ className = "w-4 h-4" }: P) => <svg viewBox="0 0 24 24" className={className} {...base}><path d="M6 18L18 6M6 6l12 12" /></svg>;
export const IconCompass = ({ className = "w-4 h-4" }: P) => <svg viewBox="0 0 24 24" className={className} {...base}><circle cx="12" cy="12" r="10" /><path d="M16.2 7.8l-2.1 6.3-6.3 2.1 2.1-6.3 6.3-2.1z" /></svg>;
