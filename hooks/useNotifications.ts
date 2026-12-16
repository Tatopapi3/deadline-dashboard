"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Deadline } from "@/lib/types";
import { planReminders, reminderKey, timerDelay } from "@/lib/reminders";

type Permission = "default" | "granted" | "denied" | "unsupported";

/** A reminder that has fired and is waiting for the user (shown as a toast with snooze buttons). */
export interface ReminderAlert {
  id: string; // deadline id
  key: string; // reminderKey at the time it fired
  firedAt: number;
}

const FIRED_KEY = "pdd-fired-v1";

function loadFired(): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(FIRED_KEY) || "[]") as string[]);
  } catch {
    return new Set();
  }
}

function saveFired(set: Set<string>) {
  try {
    sessionStorage.setItem(FIRED_KEY, JSON.stringify([...set].slice(-200)));
  } catch {
    /* private mode: the in-memory set still prevents repeats while the page is open */
  }
}

const permissionListeners = new Set<() => void>();
const subscribePermission = (cb: () => void) => {
  permissionListeners.add(cb);
  return () => { permissionListeners.delete(cb); };
};
const getPermission = (): Permission => (typeof window !== "undefined" && "Notification" in window ? (Notification.permission as Permission) : "unsupported");

export function useNotifications(deadlines: Deadline[]) {
  const permission = useSyncExternalStore(subscribePermission, getPermission, (): Permission => "unsupported");
  const [alerts, setAlerts] = useState<ReminderAlert[]>([]);
  const [tick, setTick] = useState(0);
  const fired = useRef<Set<string> | null>(null);

  const requestPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    await Notification.requestPermission();
    permissionListeners.forEach((cb) => cb());
  };

  const dismissAlert = useCallback((id: string) => setAlerts((prev) => prev.filter((a) => a.id !== id)), []);

  useEffect(() => {
    if (permission !== "granted") return;
    fired.current ??= loadFired();
    const seen = fired.current;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const fire = (d: Deadline) => {
      const key = reminderKey(d);
      if (seen.has(key)) return;
      seen.add(key);
      saveFired(seen);
      setAlerts((prev) => [...prev.filter((a) => a.id !== d.id), { id: d.id, key, firedAt: Date.now() }]);
      const n = new Notification(`📅 Reminder: ${d.title}`, {
        body: `Due ${formatNotifDate(d.dueDate)} — ${d.category}`,
        icon: "/favicon.ico",
      });
      n.onclick = () => {
        window.focus();
        n.close();
      };
    };

    const plan = planReminders(deadlines, Date.now(), seen);
    plan.fire.forEach(fire);

    for (const { deadline, at } of plan.later) {
      const { delay, checkpoint } = timerDelay(at, Date.now());
      timers.push(
        setTimeout(() => {
          // setTimeout can't wait longer than ~24.8 days: wake up, re-plan, and wait again
          if (checkpoint) setTick((t) => t + 1);
          else fire(deadline);
        }, delay)
      );
    }

    return () => timers.forEach(clearTimeout);
  }, [deadlines, permission, tick]);

  return { permission, requestPermission, alerts, dismissAlert };
}

function formatNotifDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
