"use client";

import { useState, useEffect, useCallback } from "react";
import { Deadline, DeadlineInput } from "@/lib/types";
import { deadlineService, seedIfEmpty } from "@/lib/storage";
import { nextRecurringInput } from "@/lib/recurring";
import { editChanges } from "@/lib/reminders";

export function useDeadlines() {
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    seedIfEmpty()
      .then(() => deadlineService.getAll())
      .then((all) => {
        if (cancelled) return;
        setDeadlines(all);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const add = useCallback(async (input: DeadlineInput) => {
    const created = await deadlineService.create(input);
    setDeadlines((prev) => [...prev, created]);
    return created;
  }, []);

  const edit = useCallback(async (id: string, changes: Partial<DeadlineInput>) => {
    const existing = (await deadlineService.getAll()).find((d) => d.id === id);
    const updated = await deadlineService.update(id, existing ? editChanges(existing, changes) : changes);
    setDeadlines((prev) => prev.map((d) => (d.id === id ? updated : d)));
    return updated;
  }, []);

  /** Postpone this deadline's reminder until `until` (a Date), or clear the snooze with null. */
  const snooze = useCallback(async (id: string, until: Date | null) => {
    const updated = await deadlineService.update(id, { snoozedUntil: until ? until.toISOString() : undefined });
    setDeadlines((prev) => prev.map((d) => (d.id === id ? updated : d)));
  }, []);

  const remove = useCallback(async (id: string) => {
    await deadlineService.remove(id);
    setDeadlines((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const complete = useCallback(
    async (id: string) => {
      const deadline = deadlines.find((d) => d.id === id);
      if (!deadline) return;

      const updated = await deadlineService.update(id, { isComplete: true });

      // Auto-generate the next occurrence for recurring deadlines (skipping ones already in the past)
      const nextInput = nextRecurringInput(deadline);
      const next: Deadline | null = nextInput ? await deadlineService.create(nextInput) : null;

      setDeadlines((prev) => {
        const list = prev.map((d) => (d.id === id ? updated : d));
        return next ? [...list, next] : list;
      });
    },
    [deadlines]
  );

  const uncomplete = useCallback(async (id: string) => {
    const updated = await deadlineService.update(id, { isComplete: false });
    setDeadlines((prev) => prev.map((d) => (d.id === id ? updated : d)));
  }, []);

  return { deadlines, loading, add, edit, remove, complete, uncomplete, snooze };
}
