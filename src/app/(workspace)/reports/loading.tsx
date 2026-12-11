export default function ReportsLoading() {
  return (
    <div className="space-y-4 sm:space-y-5" aria-busy="true" aria-label="Loading reports">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-2">
          <div className="h-13 w-44 animate-pulse rounded-xl bg-subtle md:h-10" />
          <div className="h-13 w-28 animate-pulse rounded-xl bg-subtle md:h-10 lg:hidden" />
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-11 flex-1 animate-pulse rounded-xl bg-subtle md:h-9 md:w-52 md:flex-initial" />
          <div className="h-11 w-16 animate-pulse rounded-xl bg-subtle md:h-9" />
        </div>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
        <div className="h-4 w-48 animate-pulse rounded bg-subtle/80" />
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
          <div className="h-11 w-full animate-pulse rounded-xl bg-subtle md:h-9 sm:w-36" />
          <div className="h-11 w-full animate-pulse rounded-xl bg-subtle md:h-9 sm:w-28" />
        </div>
      </div>

      <div className="surface-card space-y-6 p-4 sm:p-8">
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
