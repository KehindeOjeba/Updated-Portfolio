export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto max-w-[1280px] animate-pulse px-5 py-12 md:px-10">
      <div className="h-3 w-32 rounded bg-ink-3" />
      <div className="mt-4 h-10 w-72 rounded bg-ink-3" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl border border-line bg-ink-2" />
        ))}
      </div>
      <div className="mt-6 h-72 rounded-xl border border-line bg-ink-2" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
