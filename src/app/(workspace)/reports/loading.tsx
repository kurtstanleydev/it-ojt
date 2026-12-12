export default function ReportsLoading() {
  return (
    <div
      className="w-full space-y-4 sm:space-y-5"
      aria-busy="true"
      aria-label="Loading reports"
    >
      <div className="flex flex-col gap-3.5">
        <div className="order-2 flex flex-col gap-3 sm:order-1 sm:flex-row sm:items-center sm:justify-between sm:border-b sm:border-border sm:pb-4">
          <div className="hidden space-y-1.5 sm:block">
            <div className="h-6 w-24 animate-pulse rounded-md bg-subtle" />
            <div className="h-3.5 w-72 animate-pulse rounded bg-subtle/80" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <div className="h-9 animate-pulse rounded-md bg-subtle sm:h-8 sm:w-24" />
            <div className="h-9 animate-pulse rounded-md bg-subtle sm:h-8 sm:w-32" />
            <div className="col-span-2 h-9 animate-pulse rounded-md bg-subtle sm:col-span-1 sm:h-8 sm:w-28" />
          </div>
        </div>

        <div className="order-1 rounded-xl border border-border bg-surface p-3.5 sm:order-2">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-2">
              <div className="h-8 w-44 animate-pulse rounded-lg bg-subtle" />
              <div className="h-8 w-28 animate-pulse rounded-lg bg-subtle" />
            </div>
            <div className="flex gap-2">
              <div className="h-8 flex-1 animate-pulse rounded-lg bg-subtle lg:w-52 lg:flex-initial" />
              <div className="h-8 w-16 animate-pulse rounded-lg bg-subtle" />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-subtle/45 p-2.5 sm:p-5 lg:p-6">
        <div className="space-y-6 rounded-lg border border-border bg-surface p-4 sm:p-8 lg:p-10">
          <div className="space-y-2 border-b border-border pb-5">
            <div className="h-3.5 w-40 animate-pulse rounded bg-subtle/80" />
            <div className="h-6 w-60 animate-pulse rounded-md bg-subtle" />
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
  );
}
