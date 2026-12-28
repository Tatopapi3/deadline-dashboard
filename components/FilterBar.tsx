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
  { value: "active", label: "Active" },
  { value: "completed", label: "Done" },
  { value: "all", label: "All" },
];

const URGENCY_OPTIONS: { value: UrgencyFilter; label: string }[] = [
  { value: "all", label: "Any urgency" },
  { value: "overdue", label: "Overdue" },
  { value: "today", label: "Due today" },
  { value: "soon", label: "Due soon" },
  { value: "thisWeek", label: "Next 7 days" },
  { value: "week", label: "This week (4-7 days)" },
  { value: "later", label: "Upcoming" },
];

const SORT_OPTIONS: { value: SortBy; label: string }[] = [
  { value: "dueDate", label: "Soonest first" },
  { value: "dueDateDesc", label: "Latest first" },
  { value: "createdAt", label: "Recently added" },
  { value: "category", label: "Category A–Z" },
  { value: "title", label: "Title A–Z" },
];

const selectCls =
  "min-h-10 cursor-pointer appearance-none rounded-xl border border-line-strong bg-surface-solid bg-[length:1rem] bg-[right_0.7rem_center] bg-no-repeat py-2 pl-3 pr-9 text-sm font-semibold text-ink-2 hover:text-ink";
const chevron = {
  backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23767da6' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")",
};

export default function FilterBar({ categories, categoryFilter, statusFilter, urgencyFilter, sortBy, onCategoryChange, onStatusChange, onUrgencyChange, onSortChange }: Props) {
  return (
    <div className="space-y-3" role="group" aria-label="Filter and sort deadlines">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex gap-0.5 rounded-xl border border-line bg-surface-2 p-1" role="group" aria-label="Status">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value}
              onClick={() => onStatusChange(t.value)}
              aria-pressed={statusFilter === t.value}
              className={`min-h-9 rounded-lg px-3.5 text-sm font-bold transition-colors ${statusFilter === t.value ? "bg-surface-solid text-ink shadow-[var(--shadow-1)]" : "text-ink-3 hover:text-ink"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="ml-auto flex flex-wrap gap-2">
          <select value={urgencyFilter} aria-label="Filter by urgency" onChange={(e) => onUrgencyChange(e.target.value as UrgencyFilter)} className={selectCls} style={chevron}>
            {URGENCY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select value={sortBy} aria-label="Sort deadlines" onChange={(e) => onSortChange(e.target.value as SortBy)} className={selectCls} style={chevron}>
            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {/* One scrolling row on small screens instead of a wrapping wall of pills */}
      <div className="-mx-4 sm:mx-0">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pb-1 sm:flex-wrap sm:overflow-visible sm:px-0" role="group" aria-label="Category">
          {["all", ...categories].map((c) => {
            const on = categoryFilter === c;
            return (
              <button
                key={c}
                onClick={() => onCategoryChange(c)}
                aria-pressed={on}
                className={`min-h-9 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition-colors ${on ? "border-transparent text-white" : "border-line-strong bg-surface-solid text-ink-2 hover:border-[color:var(--brand)] hover:text-ink"}`}
                style={on ? { background: "var(--brand-grad)" } : undefined}
              >
                {c === "all" ? "All categories" : c}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
