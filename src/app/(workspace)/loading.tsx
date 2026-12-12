export default function TimelineLoading() {
  return (
    <div
      className="w-full space-y-4 sm:space-y-5"
      aria-busy="true"
      aria-label="Loading timeline"
    >
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-3 sm:border-b sm:border-border sm:pb-4">
          <div className="space-y-1.5">
            <div className="h-6 w-36 animate-pulse rounded-md bg-subtle" />
            <div className="h-3.5 w-32 animate-pulse rounded bg-subtle/80" />
          </div>
          <div className="h-9 w-24 animate-pulse rounded-md bg-subtle sm:h-8" />
        </div>

        <div className="rounded-xl border border-border bg-surface p-3">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              <div className="h-8 w-44 animate-pulse rounded-lg bg-subtle" />
              <div className="h-8 w-44 animate-pulse rounded-lg bg-subtle" />
            </div>
            <div className="flex gap-2">
              <div className="h-8 flex-1 animate-pulse rounded-lg bg-subtle lg:w-36 lg:flex-initial" />
              <div className="h-8 w-20 animate-pulse rounded-lg bg-subtle" />
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border/80 bg-subtle/35 px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2">
            <div className="h-4 w-32 animate-pulse rounded bg-subtle" />
            <div className="h-5 w-20 animate-pulse rounded-full bg-subtle" />
          </div>
          <div className="h-3.5 w-24 animate-pulse rounded bg-subtle" />
        </div>

        <div className="divide-y divide-border">
          {[0, 1, 2].map((item) => (
            <div key={item} className="space-y-2.5 px-4 py-4 sm:px-5">
              <div className="flex items-center justify-between gap-4">
                <div className="h-4 w-40 animate-pulse rounded bg-subtle" />
                <div className="h-5 w-16 animate-pulse rounded-md bg-subtle" />
              </div>
              <div className="h-3.5 w-2/3 animate-pulse rounded bg-subtle/80" />
              <div className="grid grid-cols-3 gap-1.5 pt-1 sm:grid-cols-4 sm:gap-2 md:grid-cols-5">
                {[0, 1, 2, 3].map((thumb) => (
                  <div
                    key={thumb}
                    className={
                      thumb === 3
                        ? "hidden aspect-square animate-pulse rounded-lg bg-subtle sm:block sm:aspect-[4/3]"
                        : "aspect-square animate-pulse rounded-lg bg-subtle sm:aspect-[4/3]"
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
