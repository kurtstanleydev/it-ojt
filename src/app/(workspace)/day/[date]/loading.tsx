export default function DayDetailLoading() {
  return (
    <div
      className="space-y-6"
      aria-busy="true"
      aria-label="Loading day log"
    >
      <div className="space-y-3 border-b border-border pb-4">
        <div className="flex items-center justify-between gap-2">
          <div className="h-6 w-20 animate-pulse rounded bg-subtle" />
          <div className="flex items-center gap-2">
            <div className="h-7 w-14 animate-pulse rounded-md bg-subtle" />
            <div className="h-7 w-20 animate-pulse rounded-md bg-subtle" />
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <div className="h-6 w-44 animate-pulse rounded-md bg-subtle" />
            <div className="h-3.5 w-36 animate-pulse rounded bg-subtle/80" />
          </div>
          <div className="h-7 w-36 animate-pulse rounded-md bg-subtle" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_336px] lg:items-start">
        <div className="order-1 space-y-3 rounded-xl border border-border bg-surface p-4 lg:order-2">
          <div className="flex items-center justify-between">
            <div className="h-4 w-24 animate-pulse rounded bg-subtle" />
            <div className="h-6 w-14 animate-pulse rounded bg-subtle" />
          </div>
          <div className="h-3.5 w-36 animate-pulse rounded bg-subtle/80" />
          <div className="h-2 w-full animate-pulse rounded-full bg-subtle" />
          <div className="h-16 w-full animate-pulse rounded-md bg-subtle/75" />
        </div>

        <div className="relative order-2 space-y-4 pl-6 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-border lg:order-1">
          <div className="flex items-center gap-3">
            <div className="h-5 w-14 animate-pulse rounded-md bg-subtle" />
            <div className="h-px flex-1 bg-border/70" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
            {[0, 1, 2, 3, 4, 5].map((photo) => (
              <div
                key={photo}
                className="aspect-[4/3] animate-pulse rounded-lg bg-subtle"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
