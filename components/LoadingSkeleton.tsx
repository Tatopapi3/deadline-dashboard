/** What the page looks like while the deadlines load, so the layout does not jump. */
export default function LoadingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your deadlines" role="status">
      <div className="h-16 border-b border-line glass" />
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div className="skeleton h-9 w-2/3" />
        <div className="skeleton h-52 w-full" style={{ borderRadius: "var(--r-lg)" }} />
        <div className="skeleton h-12 w-full" />
        <div className="skeleton h-28 w-full" />
        <div className="space-y-3">
          {[0, 1, 2].map((i) => <div key={i} className="skeleton h-24 w-full" />)}
        </div>
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
