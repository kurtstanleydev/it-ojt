export default function ReviewLoading() {
  return (
    <div
      className="w-full space-y-4"
      aria-busy="true"
      aria-label="Loading review queue"
    >
      {/* Masthead */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="hidden h-7 w-36 animate-pulse rounded-md bg-subtle sm:block" />
        <div className="flex items-center gap-2">
          <div className="h-9 w-28 animate-pulse rounded-lg bg-subtle sm:h-8" />
          <div className="h-9 w-20 animate-pulse rounded-md bg-subtle sm:h-8" />
          <div className="h-9 w-32 animate-pulse rounded-md bg-subtle sm:h-8" />
        </div>
      </div>

      {/* Hairline status tabs + intern pills */}
      <div className="flex flex-col gap-2.5 border-b border-border pb-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="h-9 w-full animate-pulse rounded-lg bg-subtle sm:w-96" />
        <div className="flex items-center gap-1.5 overflow-hidden">
          {[0, 1, 2, 3].map((pill) => (
            <div
              key={pill}
              className="h-8 w-24 shrink-0 animate-pulse rounded-full bg-subtle"
            />
          ))}
        </div>
      </div>

      {/* 2-pane split stage on desktop, stacked focus cards on mobile */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex items-center justify-between border-b border-border/70 pb-1.5">
            <div className="h-4 w-32 animate-pulse rounded bg-subtle" />
            <div className="h-3.5 w-20 animate-pulse rounded bg-subtle" />
          </div>

          {/* Desktop compact queue rows */}
          <div className="hidden space-y-2 lg:block">
            {[0, 1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="flex items-center gap-3 rounded-xl border border-border bg-surface p-2.5"
              >
                <div className="aspect-[4/3] w-24 shrink-0 animate-pulse rounded-lg bg-subtle" />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 animate-pulse rounded-full bg-subtle" />
                    <div className="h-3.5 w-32 animate-pulse rounded bg-subtle" />
                  </div>
                  <div className="h-3 w-4/5 animate-pulse rounded bg-subtle/80" />
                </div>
              </div>
            ))}
          </div>

          {/* Mobile focus cards */}
          <div className="space-y-3.5 lg:hidden">
            {[0, 1].map((card) => (
              <div
                key={card}
                className="overflow-hidden rounded-2xl border border-border bg-surface"
              >
                <div className="aspect-[4/3] w-full animate-pulse bg-subtle" />
                <div className="space-y-2.5 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 animate-pulse rounded-full bg-subtle" />
                    <div className="space-y-1">
                      <div className="h-3.5 w-32 animate-pulse rounded bg-subtle" />
                      <div className="h-3 w-24 animate-pulse rounded bg-subtle/80" />
                    </div>
                  </div>
                  <div className="h-10 w-full animate-pulse rounded-lg bg-subtle/70" />
                </div>
                <div className="grid grid-cols-2 divide-x divide-border border-t border-border">
                  <div className="h-11 animate-pulse bg-subtle/40" />
                  <div className="h-11 animate-pulse bg-subtle/40" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sticky desktop inspector skeleton */}
        <div className="hidden lg:block lg:w-[420px] lg:shrink-0 lg:overflow-hidden lg:rounded-xl lg:border lg:border-border lg:bg-surface xl:w-[464px]">
          <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
            <div className="h-4 w-24 animate-pulse rounded bg-subtle" />
            <div className="flex gap-1">
              <div className="h-7 w-7 animate-pulse rounded-md bg-subtle" />
              <div className="h-7 w-7 animate-pulse rounded-md bg-subtle" />
              <div className="h-7 w-7 animate-pulse rounded-md bg-subtle" />
            </div>
          </div>
          <div className="aspect-[4/3] w-full animate-pulse bg-subtle" />
          <div className="space-y-3 p-4">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 animate-pulse rounded-full bg-subtle" />
              <div className="space-y-1">
                <div className="h-3.5 w-36 animate-pulse rounded bg-subtle" />
                <div className="h-3 w-44 animate-pulse rounded bg-subtle/80" />
              </div>
            </div>
            <div className="h-12 w-full animate-pulse rounded-lg bg-subtle/70" />
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-border p-3.5">
            <div className="h-9 animate-pulse rounded-md bg-subtle" />
            <div className="h-9 animate-pulse rounded-md bg-subtle" />
          </div>
        </div>
      </div>
    </div>
  );
}
