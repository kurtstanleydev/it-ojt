export default function TimelineLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading timeline">
      <div className="flex items-center justify-between gap-3">
        <div className="h-7 w-28 animate-pulse rounded-md bg-secondary" />
        <div className="flex items-center gap-2">
          <div className="h-11 w-24 animate-pulse rounded-lg bg-secondary sm:h-9" />
          <div className="h-11 w-24 animate-pulse rounded-lg bg-secondary sm:h-9" />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card px-4 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="h-4 w-44 animate-pulse rounded bg-secondary" />
          <div className="h-4 w-40 animate-pulse rounded bg-secondary" />
        </div>
        <div className="mt-2.5 h-1.5 w-full animate-pulse rounded-full bg-secondary" />
      </div>

      <div className="rounded-lg border border-border bg-card p-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="h-9 w-44 animate-pulse rounded-lg bg-secondary" />
          <div className="h-9 w-64 animate-pulse rounded-lg bg-secondary" />
        </div>
      </div>

      <div className="space-y-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="rounded-lg border border-border bg-card p-4"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="h-4 w-40 animate-pulse rounded bg-secondary" />
              <div className="h-4 w-20 animate-pulse rounded bg-secondary" />
            </div>
            <div className="mt-2 h-3.5 w-2/3 animate-pulse rounded bg-secondary/70" />
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {[0, 1, 2].map((thumb) => (
                <div
                  key={thumb}
                  className="aspect-square animate-pulse rounded-lg bg-secondary"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
