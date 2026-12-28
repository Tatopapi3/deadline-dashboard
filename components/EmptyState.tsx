interface Props {
  kind: "empty" | "nomatch" | "done";
  onAdd?: () => void;
  onClear?: () => void;
}

/** Friendly illustrated empty states, drawn in SVG so they follow the theme. */
export default function EmptyState({ kind, onAdd, onClear }: Props) {
  const copy = {
    empty: { title: "Nothing due. Enjoy it.", body: "Add your first deadline, or type one in plain words above and let Claude fill in the form." },
    nomatch: { title: "No deadlines match these filters", body: "Try a different category or urgency, or clear the filters to see everything again." },
    done: { title: "No finished deadlines yet", body: "Tick a deadline as done and it will show up here." },
  }[kind];

  return (
    <div className="panel mx-auto flex max-w-xl flex-col items-center px-6 py-12 text-center">
      <svg viewBox="0 0 200 140" className="h-36 w-52" role="img" aria-label="" aria-hidden>
        <defs>
          <linearGradient id="es-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#6d28d9" /><stop offset="1" stopColor="#2563eb" />
          </linearGradient>
        </defs>
        <ellipse cx="100" cy="124" rx="70" ry="9" fill="currentColor" opacity="0.08" />
        <rect x="42" y="26" width="116" height="92" rx="14" fill="var(--surface-solid)" stroke="var(--line-strong)" strokeWidth="2" />
        <path d="M42 52h116V40a14 14 0 00-14-14H56a14 14 0 00-14 14v12z" fill="url(#es-g)" />
        <rect x="66" y="16" width="8" height="20" rx="4" fill="var(--ink-2)" />
        <rect x="126" y="16" width="8" height="20" rx="4" fill="var(--ink-2)" />
        {kind === "nomatch" ? (
          <g fill="none" stroke="url(#es-g)" strokeWidth="6" strokeLinecap="round"><circle cx="96" cy="84" r="16" /><path d="M108 96l16 16" /></g>
        ) : (
          <>
            <g fill="var(--surface-2)">
              {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={58 + c * 22} y={64 + r * 16} width="14" height="9" rx="3" />))}
            </g>
            <circle cx="136" cy="98" r="20" fill="#009e73" />
            <path d="M126 98l7 7 12-14" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        <g fill="#cc79a7"><path d="M168 30l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" /></g>
        <g fill="#e69f00"><path d="M26 70l1.6 4.4L32 76l-4.4 1.6L26 82l-1.6-4.4L20 76l4.4-1.6z" /></g>
      </svg>
      <h3 className="mt-4 text-lg font-extrabold text-ink">{copy.title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-2">{copy.body}</p>
      {kind === "empty" && onAdd && <button onClick={onAdd} className="btn btn-primary mt-5">Add your first deadline</button>}
      {kind === "nomatch" && onClear && <button onClick={onClear} className="btn mt-5">Clear filters</button>}
    </div>
  );
}
