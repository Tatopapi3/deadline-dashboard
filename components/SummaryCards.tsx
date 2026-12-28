import { URGENCY_CONFIG, URGENCY_ORDER, type UrgencyLevel } from "@/lib/types";
import { UrgencyIcon } from "./icons";

type Level = Exclude<UrgencyLevel, "complete">;

interface Props {
  counts: Record<Level, number>;
  total: number;
  active: Level | "all" | "thisWeek";
  onPick: (level: Level | "all") => void;
}

/** One segmented bar shows the shape of your workload; each legend item is a filter (icon + label + count). */
export default function SummaryCards({ counts, total, active, onPick }: Props) {
  const summary = URGENCY_ORDER.map((l) => `${counts[l]} ${URGENCY_CONFIG[l].short.toLowerCase()}`).join(", ");
  return (
    <section aria-label="Workload summary" className="panel p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-extrabold text-ink">{total} open {total === 1 ? "deadline" : "deadlines"}</h2>
        {active !== "all" && <button onClick={() => onPick("all")} className="text-xs font-bold text-[color:var(--brand)] hover:underline">Show all</button>}
      </div>

      <div role="img" aria-label={`Open deadlines by urgency: ${summary}`} className="mt-3 flex h-3 w-full gap-1 overflow-hidden rounded-full">
        {total === 0 ? (
          <span className="h-full w-full rounded-full bg-surface-2" />
        ) : (
          URGENCY_ORDER.filter((l) => counts[l] > 0).map((l) => (
            <span key={l} className={`${URGENCY_CONFIG[l].cls} h-full rounded-full`} style={{ flexGrow: counts[l], flexBasis: 0, minWidth: 10, background: "var(--u)" }} />
          ))
        )}
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {URGENCY_ORDER.map((l) => {
          const cfg = URGENCY_CONFIG[l];
          const on = active === l || (active === "thisWeek" && (l === "today" || l === "soon" || l === "week"));
          return (
            <li key={l}>
              <button
                onClick={() => onPick(l)}
                aria-pressed={on}
                disabled={counts[l] === 0}
                className={`${cfg.cls} group flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors disabled:opacity-60 ${on ? "border-[color:var(--u)] bg-[color:var(--u-soft)]" : "border-line hover:bg-surface-2"}`}
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ background: "var(--u-soft)", color: "var(--u-ink)" }}><UrgencyIcon kind={cfg.icon} className="w-4 h-4" /></span>
                <span className="min-w-0">
                  <span className="block text-lg font-extrabold leading-none tabular-nums text-ink">{counts[l]}</span>
                  <span className="mt-0.5 block truncate text-xs font-semibold text-ink-2">{cfg.short}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
