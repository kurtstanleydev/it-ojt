export default function ReviewLoading() {
  return (
    <div
      className="w-full space-y-4 sm:space-y-5"
      aria-busy="true"
      aria-label="Loading review queue"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:border-b sm:border-border sm:pb-4">
        <div className="space-y-1.5">
          <div className="h-6 w-36 animate-pulse rounded-md bg-subtle" />
          <div className="hidden h-3.5 w-72 animate-pulse rounded bg-subtle/80 sm:block" />
        </div>
        <div className="h-9 w-full animate-pulse rounded-md bg-subtle sm:h-8 sm:w-32" />
      </div>

      <div className="rounded-xl border border-border bg-surface p-3">
        <div className="h-8 w-full animate-pulse rounded-lg bg-subtle sm:w-64" />
      </div>

      <div className="space-y-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="flex flex-col gap-3.5 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-start"
          >
            <div className="aspect-[4/3] w-full animate-pulse rounded-lg bg-subtle sm:w-52 sm:shrink-0" />
            <div className="flex-1 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 animate-pulse rounded-full bg-subtle" />
                <div className="space-y-1">
                  <div className="h-3.5 w-36 animate-pulse rounded bg-subtle" />
                  <div className="h-3 w-28 animate-pulse rounded bg-subtle/80" />
                </div>
              </div>
              <div className="h-10 w-full animate-pulse rounded-lg bg-subtle/70" />
              <div className="grid grid-cols-2 gap-2 pt-1 sm:flex">
                <div className="h-9 animate-pulse rounded-md bg-subtle sm:h-8 sm:w-24" />
                <div className="h-9 animate-pulse rounded-md bg-subtle sm:h-8 sm:w-20" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
