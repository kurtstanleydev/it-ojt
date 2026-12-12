export default function FeedLoading() {
  return (
    <div
      className="w-full space-y-4"
      aria-busy="true"
      aria-label="Loading team feed"
    >
      <div className="flex items-center justify-between gap-3 sm:border-b sm:border-border sm:pb-3.5">
        <div className="h-6 w-28 animate-pulse rounded-md bg-subtle" />
        <div className="h-8 w-8 animate-pulse rounded-full bg-subtle sm:w-64 lg:w-72" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-8">
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-subtle" />
              <div className="flex-1 space-y-3">
                <div className="h-14 w-full animate-pulse rounded-lg bg-subtle/70" />
                <div className="flex items-center justify-between border-t border-border/70 pt-2.5">
                  <div className="flex gap-2">
                    <div className="h-7 w-18 animate-pulse rounded-full bg-subtle" />
                    <div className="h-7 w-16 animate-pulse rounded-full bg-subtle" />
                    <div className="h-7 w-20 animate-pulse rounded-full bg-subtle" />
                  </div>
                  <div className="h-8 w-20 animate-pulse rounded-full bg-subtle" />
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-1.5">
            {[0, 1, 2, 3].map((pill) => (
              <div
                key={pill}
                className="h-7 w-16 animate-pulse rounded-full bg-subtle"
              />
            ))}
          </div>

          <div className="space-y-3.5">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="space-y-3 rounded-xl border border-border bg-surface px-4 py-4 sm:px-5"
              >
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 animate-pulse rounded-full bg-subtle" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-32 animate-pulse rounded bg-subtle" />
                    <div className="h-3 w-28 animate-pulse rounded bg-subtle/80" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="h-4 w-11/12 animate-pulse rounded bg-subtle/80" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-subtle/60" />
                </div>
                <div className="aspect-[16/10] w-full animate-pulse rounded-xl bg-subtle" />
              </div>
            ))}
          </div>
        </div>

        <aside className="hidden space-y-4 lg:block">
          <div className="h-24 animate-pulse rounded-xl border border-border bg-surface" />
          <div className="h-48 animate-pulse rounded-xl border border-border bg-surface" />
          <div className="h-44 animate-pulse rounded-xl border border-border bg-surface" />
        </aside>
      </div>
    </div>
  );
}
