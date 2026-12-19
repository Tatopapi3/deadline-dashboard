"use client";

export type StatusFilter = "all" | "active" | "completed";
export type UrgencyFilter = "all" | "overdue" | "today" | "soon" | "week" | "later" | "thisWeek";
export type SortBy = "dueDate" | "dueDateDesc" | "createdAt" | "category" | "title";

interface Props {
  categories: string[];
  categoryFilter: string;
  statusFilter: StatusFilter;
  urgencyFilter: UrgencyFilter;
  sortBy: SortBy;
  onCategoryChange: (c: string) => void;
  onStatusChange: (s: StatusFilter) => void;
  onUrgencyChange: (u: UrgencyFilter) => void;
  onSortChange: (s: SortBy) => void;
}

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Done" },
];

const URGENCY_OPTIONS: { value: UrgencyFilter; label: string }[] = [
  { value: "all", label: "All urgency" },
  { value: "overdue", label: "🔴 Overdue" },
  { value: "today", label: "🟠 Due Today" },
  { value: "soon", label: "🟡 Due Soon" },
  { value: "thisWeek", label: "🔵 This Week" },
  { value: "later", label: "🟢 Later" },
];

const SORT_OPTIONS: { value: SortBy; label: string }[] = [
  { value: "dueDate", label: "Due date ↑" },
  { value: "dueDateDesc", label: "Due date ↓" },
  { value: "createdAt", label: "Recently added" },
  { value: "category", label: "Category A–Z" },
  { value: "title", label: "Title A–Z" },
];

export default function FilterBar({
  categories,
  categoryFilter,
  statusFilter,
  urgencyFilter,
  sortBy,
  onCategoryChange,
  onStatusChange,
  onUrgencyChange,
  onSortChange,
}: Props) {
  const selectClass =
    "text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-violet-400";

  return (
    <div className="space-y-3">
      {/* Status tabs */}
      <div className="flex items-center gap-3">
        <div className="flex gap-0.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value}
              onClick={() => onStatusChange(t.value)}
              aria-pressed={statusFilter === t.value}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === t.value
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        {/* Urgency + Sort selects */}
        <select
          value={urgencyFilter}
          aria-label="Filter by urgency"
          onChange={(e) => onUrgencyChange(e.target.value as UrgencyFilter)}
          className={selectClass}
        >
          {URGENCY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          aria-label="Sort deadlines"
          onChange={(e) => onSortChange(e.target.value as SortBy)}
          className={selectClass}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {/* Category pills */}
      <div className="flex gap-1.5 flex-wrap">
        <button
          onClick={() => onCategoryChange("all")}
          className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors ${
            categoryFilter === "all"
              ? "bg-slate-800 dark:bg-white text-white dark:text-slate-900 border-transparent"
              : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500"
          }`}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => onCategoryChange(c)}
            className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors ${
              categoryFilter === c
                ? "bg-violet-600 text-white border-transparent"
                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-violet-400 dark:hover:border-violet-600"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}
