export default function ReportsLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading reports">
      <div className="flex items-center justify-between gap-3">
        <div className="h-7 w-28 animate-pulse rounded-md bg-secondary" />
        <div className="h-4 w-32 animate-pulse rounded bg-secondary/70" />
      </div>

      <div className="space-y-3 rounded-lg border border-border bg-card p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="h-11 w-40 animate-pulse rounded-lg bg-secondary sm:h-9" />
            <div className="h-11 w-52 animate-pulse rounded-lg bg-secondary sm:h-9" />
          </div>
          <div className="h-11 w-44 animate-pulse rounded-lg bg-secondary sm:h-9" />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
          <div className="h-11 w-40 animate-pulse rounded-lg bg-secondary" />
          <div className="h-11 w-36 animate-pulse rounded-lg bg-secondary" />
        </div>
      </div>

      <div className="space-y-6 rounded-lg border border-border bg-card p-6 sm:p-8">
        <div className="space-y-2 border-b border-border pb-5">
          <div className="h-3.5 w-44 animate-pulse rounded bg-secondary/70" />
          <div className="h-6 w-64 animate-pulse rounded bg-secondary" />
          <div className="grid grid-cols-2 gap-3 pt-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((cell) => (
              <div
                key={cell}
                className="h-14 animate-pulse rounded-lg bg-secondary/70"
              />
            ))}
          </div>
        </div>
        <div className="space-y-2">
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-10 w-full animate-pulse rounded bg-secondary/60"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
