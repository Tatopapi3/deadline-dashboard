"use client";

import { useEffect, useState, useRef } from "react";
import { Deadline } from "@/lib/types";

type Permission = "default" | "granted" | "denied" | "unsupported";

export function useNotifications(deadlines: Deadline[]) {
  const [permission, setPermission] = useState<Permission>("unsupported");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission as Permission);
    }
  }, []);

  const requestPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result as Permission);
  };

  useEffect(() => {
    // Clear previous timers
    timers.current.forEach(clearTimeout);
    timers.current = [];

    if (permission !== "granted") return;

    const now = new Date();

    deadlines
      .filter((d) => !d.isComplete && d.reminderDaysBefore > 0)
      .forEach((d) => {
        const due = new Date(d.dueDate);
        const reminderAt = new Date(
          due.getTime() - d.reminderDaysBefore * 24 * 60 * 60 * 1000
        );
        const msUntil = reminderAt.getTime() - now.getTime();

        if (msUntil <= 0 && due.getTime() > now.getTime()) {
          // Reminder is overdue but deadline hasn't passed — fire immediately once
          const key = `notif-${d.id}-${d.updatedAt}`;
          if (!sessionStorage.getItem(key)) {
            sessionStorage.setItem(key, "1");
            new Notification(`📅 Deadline: ${d.title}`, {
              body: `Due ${formatNotifDate(d.dueDate)} — ${d.category}`,
              icon: "/favicon.ico",
            });
          }
        } else if (msUntil > 0) {
          const t = setTimeout(() => {
            new Notification(`📅 Reminder: ${d.title}`, {
              body: `Due in ${d.reminderDaysBefore} day${d.reminderDaysBefore !== 1 ? "s" : ""} — ${d.category}`,
              icon: "/favicon.ico",
            });
          }, msUntil);
          timers.current.push(t);
        }
      });

    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [deadlines, permission]);

  return { permission, requestPermission };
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
