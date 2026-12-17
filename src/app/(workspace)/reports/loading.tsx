export default function ReportsLoading() {
  return (
    <div
      className="w-full space-y-4"
      aria-busy="true"
      aria-label="Loading reports"
    >
      {/* Desktop Masthead */}
      <div className="hidden items-center justify-between gap-3 sm:flex">
        <div className="h-7 w-24 animate-pulse rounded-md bg-subtle" />
        <div className="flex items-center gap-1.5">
          <div className="h-8 w-24 animate-pulse rounded-md bg-subtle" />
          <div className="h-8 w-28 animate-pulse rounded-md bg-subtle" />
          <div className="mx-1 h-4 w-px bg-border" />
          <div className="h-8 w-16 animate-pulse rounded-md bg-subtle" />
          <div className="h-8 w-28 animate-pulse rounded-md bg-subtle" />
          <div className="h-8 w-28 animate-pulse rounded-md bg-subtle" />
        </div>
      </div>

      {/* Hairline filter bar */}
      <div className="flex flex-col gap-2 border-b border-border pb-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="h-9 w-full animate-pulse rounded-lg bg-subtle sm:h-8 sm:w-44" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-subtle sm:h-8 sm:w-52" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 flex-1 animate-pulse rounded-lg bg-subtle sm:h-8 lg:w-56 lg:flex-initial" />
          <div className="h-9 w-16 animate-pulse rounded-lg bg-subtle sm:h-8" />
        </div>
      </div>

      {/* Mobile KPI hero + utility tiles */}
      <div className="space-y-2.5 sm:hidden">
        <div className="space-y-3 rounded-2xl border border-border bg-surface p-3.5">
          <div className="flex justify-between">
            <div className="space-y-1.5">
              <div className="h-3 w-24 animate-pulse rounded bg-subtle" />
              <div className="h-4 w-32 animate-pulse rounded bg-subtle" />
            </div>
            <div className="h-7 w-16 animate-pulse rounded bg-subtle" />
          </div>
          <div className="h-1.5 w-full animate-pulse rounded-full bg-subtle" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-subtle" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="h-14 animate-pulse rounded-xl bg-subtle" />
          <div className="h-14 animate-pulse rounded-xl bg-subtle" />
        </div>
      </div>

      {/* Centered A4 Print Desk Skeleton */}
      <div className="sm:rounded-2xl sm:border sm:border-border sm:bg-subtle/40 sm:px-6 sm:py-6 lg:px-10 lg:py-8">
        <div className="mx-auto w-full max-w-[840px] space-y-3">
          <div className="flex items-center justify-between">
            <div className="h-4 w-56 animate-pulse rounded bg-subtle" />
            <div className="h-7 w-24 animate-pulse rounded-md bg-subtle" />
          </div>
          <div className="space-y-6 rounded-xl border border-border bg-surface p-4 sm:p-8 lg:p-10">
            <div className="space-y-2 border-b-2 border-border pb-5">
              <div className="h-3.5 w-40 animate-pulse rounded bg-subtle/80" />
              <div className="h-6 w-64 animate-pulse rounded-md bg-subtle" />
              <div className="grid grid-cols-2 gap-2.5 pt-3 lg:grid-cols-4">
                {[0, 1, 2, 3].map((cell) => (
                  <div
                    key={cell}
                    className="h-14 animate-pulse rounded-lg bg-subtle/80"
                  />
                ))}
              </div>
            </div>
            <div className="space-y-2">
              {[0, 1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-9 w-full animate-pulse rounded-md bg-subtle/70"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
