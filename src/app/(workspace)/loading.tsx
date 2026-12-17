export default function TimelineLoading() {
  return (
    <div
      className="w-full space-y-4"
      aria-busy="true"
      aria-label="Loading timeline"
    >
      {/* Masthead + Hairline Utility Bar Skeleton */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 animate-pulse rounded-lg bg-subtle" />
            <div className="h-7 w-40 animate-pulse rounded-md bg-subtle" />
            <div className="h-8 w-8 animate-pulse rounded-lg bg-subtle" />
          </div>
          <div className="h-8 w-36 animate-pulse rounded-lg bg-subtle" />
        </div>

        <div className="flex items-center justify-between gap-2 border-y border-border py-2">
          <div className="flex items-center gap-2">
            <div className="h-8 w-36 animate-pulse rounded-lg bg-subtle" />
            <div className="h-7 w-40 animate-pulse rounded-lg bg-subtle" />
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden h-8 w-52 animate-pulse rounded-lg bg-subtle sm:block" />
            <div className="h-8 w-16 animate-pulse rounded-lg bg-subtle" />
          </div>
        </div>
      </div>

      {/* 2-Column Editorial Split Skeleton */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_288px] lg:items-start lg:gap-7">
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <div className="flex items-center gap-2">
              <div className="h-5 w-20 animate-pulse rounded-md bg-subtle" />
              <div className="h-4 w-32 animate-pulse rounded bg-subtle" />
            </div>
            <div className="h-4 w-24 animate-pulse rounded bg-subtle" />
          </div>

          <div className="space-y-3 sm:space-y-0 sm:divide-y sm:divide-border">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="flex gap-3 rounded-xl border border-border bg-surface p-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:px-2 sm:py-3.5"
              >
                <div className="h-10 w-10 shrink-0 animate-pulse rounded-lg bg-subtle sm:h-11 sm:w-12" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-4 w-36 animate-pulse rounded bg-subtle" />
                    <div className="h-5 w-14 animate-pulse rounded-md bg-subtle" />
                  </div>
                  <div className="h-3.5 w-3/4 animate-pulse rounded bg-subtle/80" />
                  <div className="grid max-w-[336px] grid-cols-3 gap-1.5 pt-1 sm:grid-cols-4">
                    {[0, 1, 2].map((thumb) => (
                      <div
                        key={thumb}
                        className="aspect-[4/3] animate-pulse rounded-lg bg-subtle"
                      />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside className="hidden space-y-3 lg:block">
          <div className="h-56 animate-pulse rounded-xl border border-border bg-surface" />
          <div className="h-36 animate-pulse rounded-xl border border-border bg-surface" />
        </aside>
      </div>
    </div>
  );
}
