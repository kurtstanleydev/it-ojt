export default function ReportsLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading reports">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <div className="h-7 w-28 animate-pulse rounded-lg bg-subtle" />
          <div className="h-3.5 w-48 animate-pulse rounded bg-subtle/80" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-36 animate-pulse rounded-xl bg-subtle" />
          <div className="h-9 w-28 animate-pulse rounded-xl bg-subtle" />
        </div>
      </div>

      <div className="surface-card p-3 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="h-9 w-36 animate-pulse rounded-xl bg-subtle" />
            <div className="h-9 w-52 animate-pulse rounded-xl bg-subtle" />
          </div>
          <div className="h-9 w-44 animate-pulse rounded-xl bg-subtle" />
        </div>
      </div>

      <div className="surface-card space-y-6 p-6 sm:p-8">
        <div className="space-y-2 border-b border-border/80 pb-5">
          <div className="h-3.5 w-44 animate-pulse rounded bg-subtle/80" />
          <div className="h-6 w-64 animate-pulse rounded-lg bg-subtle" />
          <div className="grid grid-cols-2 gap-3 pt-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((cell) => (
              <div
                key={cell}
                className="h-14 animate-pulse rounded-xl bg-subtle/80"
              />
            ))}
          </div>
        </div>
        <div className="space-y-2">
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-10 w-full animate-pulse rounded-lg bg-subtle/70"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
