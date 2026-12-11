export default function DayDetailLoading() {
  return (
    <div className="space-y-4 sm:space-y-6" aria-busy="true" aria-label="Loading day log">
      <div className="flex items-center justify-between gap-2">
        <div className="h-11 w-24 animate-pulse rounded-xl bg-subtle sm:h-9" />
        <div className="flex items-center gap-2">
          <div className="h-11 w-22 animate-pulse rounded-xl bg-subtle sm:h-9 sm:w-18" />
          <div className="hidden h-9 w-24 animate-pulse rounded-xl bg-subtle md:block" />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-end justify-between gap-2 sm:block">
          <div className="space-y-1.5">
            <div className="h-3.5 w-20 animate-pulse rounded bg-accent-soft/70" />
            <div className="h-7 w-40 animate-pulse rounded-lg bg-subtle" />
          </div>
          <div className="h-9 w-20 animate-pulse rounded-full bg-subtle sm:hidden" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-13 w-44 animate-pulse rounded-xl bg-subtle sm:h-10" />
          <div className="hidden h-9 w-24 animate-pulse rounded-full bg-subtle sm:block" />
        </div>
      </div>

      <div className="surface-card space-y-2.5 p-3.5 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="h-4 w-36 animate-pulse rounded bg-subtle" />
          <div className="h-11 w-20 animate-pulse rounded-xl bg-subtle sm:h-9" />
        </div>
        <div className="h-3.5 w-44 animate-pulse rounded bg-subtle/80" />
        <div className="h-10 w-full animate-pulse rounded-lg bg-subtle/75" />
      </div>

      <div className="space-y-3 sm:space-y-4">
        <div className="h-5 w-full animate-pulse rounded bg-subtle/60" />
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[4.75rem_1fr] sm:gap-4">
          <div className="h-4 w-16 animate-pulse rounded bg-subtle sm:ml-auto" />
          <div className="grid grid-cols-2 gap-3 border-l-0 pl-0 sm:border-l sm:border-border/80 sm:pl-5 lg:grid-cols-3">
            {[0, 1, 2, 3].map((photo) => (
              <div
                key={photo}
                className="aspect-[4/3] animate-pulse rounded-xl bg-subtle"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
