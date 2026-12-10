export default function DayDetailLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading day log">
      <div className="flex items-center justify-between gap-2">
        <div className="h-9 w-24 animate-pulse rounded-lg bg-secondary" />
        <div className="flex items-center gap-1.5">
          <div className="h-9 w-20 animate-pulse rounded-lg bg-secondary" />
          <div className="h-9 w-24 animate-pulse rounded-lg bg-secondary" />
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="space-y-1.5">
          <div className="h-4 w-36 animate-pulse rounded bg-secondary" />
          <div className="h-7 w-48 animate-pulse rounded bg-secondary" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-40 animate-pulse rounded-lg bg-secondary" />
          <div className="h-9 w-20 animate-pulse rounded-lg bg-secondary" />
        </div>
      </div>

      <div className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
        <div className="h-4 w-24 animate-pulse rounded bg-secondary" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((field) => (
            <div
              key={field}
              className="h-11 animate-pulse rounded-lg bg-secondary/70"
            />
          ))}
        </div>
        <div className="h-20 w-full animate-pulse rounded-lg bg-secondary/70" />
      </div>

      <div className="space-y-4">
        <div className="h-5 w-full animate-pulse rounded bg-secondary/60" />
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[4.75rem_1fr] sm:gap-4">
          <div className="h-4 w-12 animate-pulse rounded bg-secondary sm:ml-auto" />
          <div className="grid grid-cols-2 gap-2.5 border-l border-border pl-3.5 sm:grid-cols-3 sm:pl-5 lg:grid-cols-4">
            {[0, 1, 2, 3].map((photo) => (
              <div
                key={photo}
                className="aspect-square animate-pulse rounded-lg bg-secondary"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
