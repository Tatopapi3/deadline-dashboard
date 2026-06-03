interface Stats {
  total: number;
  today: number;
  week: number;
  overdue: number;
}

interface Props {
  stats: Stats;
  onCardClick: (filter: "all" | "today" | "week" | "overdue") => void;
}

const CARDS = [
  {
    key: "total" as const,
    filter: "all" as const,
    label: "Active",
    desc: "total deadlines",
    colorVal: "text-violet-600 dark:text-violet-400",
    colorBg: "bg-violet-50 dark:bg-violet-950/30 border-violet-100 dark:border-violet-900/50 hover:border-violet-300 dark:hover:border-violet-700",
  },
  {
    key: "today" as const,
    filter: "today" as const,
    label: "Due Today",
    desc: "need attention now",
    colorVal: "text-orange-600 dark:text-orange-400",
    colorBg: "bg-orange-50 dark:bg-orange-950/30 border-orange-100 dark:border-orange-900/50 hover:border-orange-300 dark:hover:border-orange-700",
  },
  {
    key: "week" as const,
    filter: "week" as const,
    label: "This Week",
    desc: "due in 7 days",
    colorVal: "text-blue-600 dark:text-blue-400",
    colorBg: "bg-blue-50 dark:bg-blue-950/30 border-blue-100 dark:border-blue-900/50 hover:border-blue-300 dark:hover:border-blue-700",
  },
  {
    key: "overdue" as const,
    filter: "overdue" as const,
    label: "Overdue",
    desc: "past their deadline",
    colorVal: "text-red-600 dark:text-red-400",
    colorBg: "bg-red-50 dark:bg-red-950/30 border-red-100 dark:border-red-900/50 hover:border-red-300 dark:hover:border-red-700",
  },
] as const;

export default function SummaryCards({ stats, onCardClick }: Props) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
      {CARDS.map((c) => (
        <button
          key={c.key}
          onClick={() => onCardClick(c.filter)}
          className={`${c.colorBg} border rounded-xl p-4 text-left transition-all group`}
        >
          <div className={`text-2xl font-bold tabular-nums ${c.colorVal}`}>
            {stats[c.key]}
          </div>
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5">
            {c.label}
          </div>
          <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
            {c.desc}
          </div>
        </button>
      ))}
    </div>
  );
}
