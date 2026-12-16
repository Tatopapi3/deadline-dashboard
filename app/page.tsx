"use client";

import { useState, useMemo } from "react";
import { useDeadlines } from "@/hooks/useDeadlines";
import { useNotifications } from "@/hooks/useNotifications";
import Header from "@/components/Header";
import SummaryCards from "@/components/SummaryCards";
import FilterBar, { type StatusFilter, type UrgencyFilter, type SortBy } from "@/components/FilterBar";
import DeadlineCard from "@/components/DeadlineCard";
import DeadlineForm from "@/components/DeadlineForm";
import QuickAdd, { type DeadlineDraft } from "@/components/QuickAdd";
import AiPlan from "@/components/AiPlan";
import ReminderToasts from "@/components/ReminderToasts";
import { Deadline, DeadlineInput } from "@/lib/types";
import { getUrgency } from "@/lib/urgency";
import { computeStats } from "@/lib/stats";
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

  // Summary card click → quick-filter
  function handleSummaryClick(filter: "all" | "today" | "week" | "overdue") {
    setStatusFilter("active");
    switch (filter) {
      case "all":     setUrgencyFilter("all"); break;
      case "today":   setUrgencyFilter("today"); break;
      case "week":    setUrgencyFilter("thisWeek"); break;
      case "overdue": setUrgencyFilter("overdue"); break;
    }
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-400 text-sm animate-pulse">Loading…</div>
      </div>
    );
  }

  return (
    <>
      <Header onAdd={openAdd} onExport={handleExport} exportCount={openCount} />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {/* Notification banner */}
        {permission === "default" && (
          <div className="mb-5 flex items-center justify-between bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-blue-800 dark:text-blue-300">
                🔔 Enable deadline reminders
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
                Get browser notifications before your deadlines are due
              </p>
            </div>
            <button
              onClick={requestPermission}
              className="flex-shrink-0 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-3 py-2 rounded-lg transition-colors ml-4"
            >
              Enable
            </button>
          </div>
        )}

        <div className="rise mb-5">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            <span className="gradient-text">
              {stats.overdue > 0 ? `${stats.overdue} overdue.` : stats.today > 0 ? `${stats.today} due today.` : stats.total > 0 ? "You're on track." : "A clean slate."}
            </span>{" "}
            <span className="text-slate-900 dark:text-white">
              {stats.total > 0 ? `${stats.total} open, ${stats.week} this week.` : "Add your first deadline."}
            </span>
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">Everything that&apos;s due, in one place, ranked by how urgent it really is.</p>
        </div>

        <QuickAdd categories={allCategories} onDraft={openDraft} />

        <SummaryCards stats={stats} onCardClick={handleSummaryClick} />

        <AiPlan deadlines={deadlines} />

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

        {/* Deadline list */}
        <div className="mt-5 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="text-center py-20">
              {deadlines.length === 0 ? (
                <>
                  <p className="text-4xl mb-4">📋</p>
                  <h3 className="text-base font-bold text-slate-700 dark:text-slate-300 mb-1">
                    No deadlines yet
                  </h3>
                  <p className="text-sm text-slate-400 mb-6">
                    Add your first deadline to get started
                  </p>
                  <button
                    onClick={openAdd}
                    className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-colors"
                  >
                    Add Deadline
                  </button>
                </>
              ) : (
                <>
                  <p className="text-4xl mb-3">🔍</p>
                  <p className="text-sm text-slate-400">
                    No deadlines match your current filters
                  </p>
                  <button
                    onClick={() => {
                      setCategoryFilter("all");
                      setUrgencyFilter("all");
                      setStatusFilter("all");
                    }}
                    className="mt-4 text-xs text-violet-600 dark:text-violet-400 hover:underline"
                  >
                    Clear filters
                  </button>
                </>
              )}
            </div>
          ) : (
            filtered.map((d) => (
              <DeadlineCard
                key={d.id}
                deadline={d}
                onEdit={openEdit}
                onDelete={remove}
                onComplete={complete}
                onUncomplete={uncomplete}
                onSnooze={snooze}
              />
            ))
          )}
        </div>

        {/* Subtle result count */}
        {filtered.length > 0 && (
          <p className="text-center text-xs text-slate-300 dark:text-slate-600 mt-8">
            {filtered.length} deadline{filtered.length !== 1 ? "s" : ""}
          </p>
        )}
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
