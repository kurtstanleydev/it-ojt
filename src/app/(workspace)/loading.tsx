export default function TimelineLoading() {
  return (
    <div
      className="space-y-4 sm:space-y-6"
      aria-busy="true"
      aria-label="Loading timeline"
    >
      <div className="flex items-end justify-between gap-2.5">
        <div className="space-y-1.5">
          <div className="h-3.5 w-28 animate-pulse rounded bg-accent-soft/70" />
          <div className="h-7 w-28 animate-pulse rounded-lg bg-subtle" />
          <div className="h-3.5 w-48 animate-pulse rounded bg-subtle/80" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-20 animate-pulse rounded-xl bg-subtle sm:w-24" />
          <div className="h-9 w-20 animate-pulse rounded-xl bg-subtle sm:w-24" />
        </div>
      </div>

      <div className="rounded-xl border border-border/80 bg-surface/90 px-3.5 py-2.5 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="h-3.5 w-32 animate-pulse rounded bg-subtle" />
          <div className="h-3.5 w-28 animate-pulse rounded bg-subtle" />
        </div>
        <div className="mt-2 h-1.5 w-full animate-pulse rounded-full bg-subtle" />
      </div>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="h-9 w-44 animate-pulse rounded-xl bg-subtle" />
          <div className="h-9 w-64 animate-pulse rounded-xl bg-subtle" />
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-7 w-20 animate-pulse rounded-full bg-subtle" />
          <div className="h-7 w-16 animate-pulse rounded-full bg-subtle" />
          <div className="h-7 w-24 animate-pulse rounded-full bg-subtle" />
        </div>
      </div>

      <div className="space-y-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="surface-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="h-4 w-40 animate-pulse rounded bg-subtle" />
              <div className="h-5 w-20 animate-pulse rounded-full bg-subtle" />
            </div>
            <div className="mt-2.5 h-3.5 w-2/3 animate-pulse rounded bg-subtle/75" />
            <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[0, 1, 2, 3].map((thumb) => (
                <div
                  key={thumb}
                  className="aspect-[4/3] animate-pulse rounded-xl bg-subtle"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
