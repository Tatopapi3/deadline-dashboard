"use client";

import { useState, useMemo } from "react";
import { useDeadlines } from "@/hooks/useDeadlines";
import { useNotifications } from "@/hooks/useNotifications";
import Header from "@/components/Header";
import SummaryCards from "@/components/SummaryCards";
import NextUp from "@/components/NextUp";
import EmptyState from "@/components/EmptyState";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import { IconBell } from "@/components/icons";
import FilterBar, { type StatusFilter, type UrgencyFilter, type SortBy } from "@/components/FilterBar";
import DeadlineCard from "@/components/DeadlineCard";
import DeadlineForm from "@/components/DeadlineForm";
import QuickAdd, { type DeadlineDraft } from "@/components/QuickAdd";
import AiPlan from "@/components/AiPlan";
import ReminderToasts from "@/components/ReminderToasts";
import { Deadline, DeadlineInput } from "@/lib/types";
import { getUrgency } from "@/lib/urgency";
import { computeStats, countByUrgency, nextUp } from "@/lib/stats";
import { buildIcs, icsFileName } from "@/lib/ics";
import { downloadText } from "@/lib/download";

export default function Home() {
  const { deadlines, loading, add, edit, remove, complete, uncomplete, snooze } = useDeadlines();
  const { permission, requestPermission, alerts, dismissAlert } = useNotifications(deadlines);

  const [showForm, setShowForm] = useState(false);
  const [editingDeadline, setEditingDeadline] = useState<Deadline | null>(null);
  const [draft, setDraft] = useState<DeadlineDraft | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("active");
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyFilter>("all");
  const [sortBy, setSortBy] = useState<SortBy>("dueDate");

  // All unique categories
  const allCategories = useMemo(() => {
    const defaults = ["Bills", "Subscriptions", "School", "Work", "Personal", "Renewal"];
    const fromData = deadlines.map((d) => d.category);
    return Array.from(new Set([...defaults, ...fromData])).sort();
  }, [deadlines]);

  // Summary stats (same urgency rules as the filters, so each card matches the list it opens)
  const stats = useMemo(() => computeStats(deadlines), [deadlines]);

  const openCount = useMemo(() => deadlines.filter((d) => !d.isComplete).length, [deadlines]);
  const counts = useMemo(() => countByUrgency(deadlines), [deadlines]);
  const next = useMemo(() => nextUp(deadlines), [deadlines]);

  function handleExport() {
    downloadText(icsFileName(), buildIcs(deadlines), "text/calendar");
  }

  // Filtered + sorted list
  const filtered = useMemo(() => {
    let list = [...deadlines];

    if (statusFilter === "active") list = list.filter((d) => !d.isComplete);
    else if (statusFilter === "completed") list = list.filter((d) => d.isComplete);

    if (categoryFilter !== "all") list = list.filter((d) => d.category === categoryFilter);

    if (urgencyFilter === "thisWeek") {
      list = list.filter((d) => ["today", "soon", "week"].includes(getUrgency(d.dueDate, d.isComplete)));
    } else if (urgencyFilter !== "all") {
      list = list.filter((d) => getUrgency(d.dueDate, d.isComplete) === urgencyFilter);
    }

    list.sort((a, b) => {
      switch (sortBy) {
        case "dueDate":     return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        case "dueDateDesc": return new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime();
        case "createdAt":   return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "category":    return a.category.localeCompare(b.category);
        case "title":       return a.title.localeCompare(b.title);
        default:            return 0;
      }
    });

    return list;
  }, [deadlines, statusFilter, categoryFilter, urgencyFilter, sortBy]);

  // Summary legend click → quick-filter (clicking the active level again shows everything)
  function handleSummaryClick(level: "all" | "overdue" | "today" | "soon" | "week" | "later") {
    setStatusFilter("active");
    setUrgencyFilter(level === "all" || urgencyFilter === level ? "all" : level);
  }

  async function handleSubmit(input: DeadlineInput) {
    if (editingDeadline) {
      await edit(editingDeadline.id, input);
    } else {
      await add(input);
    }
    setShowForm(false);
    setEditingDeadline(null);
    setDraft(null);
  }

  function openAdd() {
    setEditingDeadline(null);
    setDraft(null);
    setShowForm(true);
  }

  function openDraft(d: DeadlineDraft) {
    setEditingDeadline(null);
    setDraft(d);
    setShowForm(true);
  }

  function openEdit(d: Deadline) {
    setEditingDeadline(d);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingDeadline(null);
    setDraft(null);
  }

  if (loading) return <LoadingSkeleton />;

  const headline = stats.overdue > 0 ? `${stats.overdue} overdue.` : stats.today > 0 ? `${stats.today} due today.` : stats.total > 0 ? "You're on track." : "A clean slate.";
  const subline = stats.total > 0 ? `${stats.total} open, ${stats.week} in the next 7 days.` : "Add your first deadline.";
  const filtersActive = categoryFilter !== "all" || urgencyFilter !== "all" || statusFilter !== "active";

  return (
    <>
      <Header onAdd={openAdd} onExport={handleExport} exportCount={openCount} />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:space-y-7 sm:px-6 sm:py-8">
        {/* Notification banner */}
        {permission === "default" && (
          <div className="panel flex flex-wrap items-center justify-between gap-3 px-4 py-3" role="region" aria-label="Enable reminders">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-ink-2"><IconBell /></span>
              <div>
                <p className="text-sm font-bold text-ink">Get a nudge before things are due</p>
                <p className="text-[13px] text-ink-2">Turn on browser notifications for your reminders.</p>
              </div>
            </div>
            <button onClick={requestPermission} className="btn btn-primary">Enable reminders</button>
          </div>
        )}

        <header className="rise">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink-3">{new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</p>
          <h2 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            <span className="gradient-text">{headline}</span>{" "}
            <span className="text-ink">{subline}</span>
          </h2>
        </header>

        {next && <NextUp key={next.id} deadline={next} onComplete={complete} onEdit={openEdit} onSnooze={snooze} />}

        <QuickAdd categories={allCategories} onDraft={openDraft} />

        {stats.total > 0 && <SummaryCards counts={counts} total={stats.total} active={urgencyFilter} onPick={handleSummaryClick} />}

        <AiPlan deadlines={deadlines} />

        <section aria-label="Your deadlines" className="space-y-4">
          <FilterBar
            categories={allCategories}
            categoryFilter={categoryFilter}
            statusFilter={statusFilter}
            urgencyFilter={urgencyFilter}
            sortBy={sortBy}
            onCategoryChange={setCategoryFilter}
            onStatusChange={setStatusFilter}
            onUrgencyChange={setUrgencyFilter}
            onSortChange={setSortBy}
          />

          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-[0.12em] text-ink-3">{statusFilter === "completed" ? "Completed" : statusFilter === "all" ? "Everything" : "Coming up"}</h2>
            <p className="text-sm font-semibold text-ink-3" aria-live="polite">{filtered.length} deadline{filtered.length !== 1 ? "s" : ""}{filtersActive ? " shown" : ""}</p>
          </div>

          {filtered.length === 0 ? (
            deadlines.length === 0 ? (
              <EmptyState kind="empty" onAdd={openAdd} />
            ) : statusFilter === "completed" && deadlines.every((d) => !d.isComplete) ? (
              <EmptyState kind="done" />
            ) : (
              <EmptyState
                kind="nomatch"
                onClear={() => {
                  setCategoryFilter("all");
                  setUrgencyFilter("all");
                  setStatusFilter("all");
                }}
              />
            )
          ) : (
            <div className="space-y-3">
              {filtered.map((d, i) => (
                <div key={d.id} style={{ "--i": Math.min(i, 8) } as React.CSSProperties}>
                  <DeadlineCard deadline={d} onEdit={openEdit} onDelete={remove} onComplete={complete} onUncomplete={uncomplete} onSnooze={snooze} />
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <ReminderToasts alerts={alerts} deadlines={deadlines} onSnooze={snooze} onDismiss={dismissAlert} />

      {showForm && (
        <DeadlineForm
          key={editingDeadline ? `edit-${editingDeadline.id}` : draft ? "draft" : "new"}
          deadline={editingDeadline}
          draft={draft}
          categories={allCategories}
          onSubmit={handleSubmit}
          onClose={closeForm}
        />
      )}
    </>
  );
}
