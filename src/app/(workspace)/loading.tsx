export default function TimelineLoading() {
  return (
    <div
      className="space-y-5"
      aria-busy="true"
      aria-label="Loading timeline"
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3 md:items-center">
          <div className="space-y-1.5 md:flex md:items-center md:gap-2.5 md:space-y-0">
            <div className="h-6 w-36 animate-pulse rounded-md bg-subtle" />
            <div className="h-3.5 w-24 animate-pulse rounded bg-subtle/80 md:h-7 md:w-28 md:rounded-md" />
          </div>
          <div className="h-9 w-24 animate-pulse rounded-md bg-subtle md:h-7.5" />
        </div>

        <div className="flex items-center justify-between gap-2 md:hidden">
          <div className="h-9 w-32 animate-pulse rounded-md bg-subtle" />
          <div className="flex items-center gap-1.5">
            <div className="h-9 w-24 animate-pulse rounded-md bg-subtle" />
            <div className="h-9 w-10 animate-pulse rounded-md bg-subtle" />
          </div>
        </div>

        <div className="-mx-4 flex items-center justify-between border-b border-border px-4 pb-2 sm:mx-0 sm:px-0">
          <div className="flex items-center gap-5 md:gap-4">
            <div className="h-5 w-16 animate-pulse rounded bg-subtle" />
            <div className="h-5 w-16 animate-pulse rounded bg-subtle" />
          </div>
          <div className="hidden items-center gap-2 md:flex">
            <div className="h-7 w-24 animate-pulse rounded-md bg-subtle" />
            <div className="h-7 w-16 animate-pulse rounded-md bg-subtle" />
          </div>
        </div>
      </div>

      <div className="divide-y divide-border border-t border-border">
        {[0, 1, 2].map((item) => (
          <div key={item} className="space-y-2.5 py-4">
            <div className="flex items-center justify-between gap-4">
              <div className="h-4 w-40 animate-pulse rounded bg-subtle" />
              <div className="h-3.5 w-16 animate-pulse rounded bg-subtle sm:w-24" />
            </div>
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-subtle/80" />
            <div className="grid grid-cols-3 gap-1.5 pt-1 sm:grid-cols-4 sm:gap-2 md:grid-cols-5">
              {[0, 1, 2, 3].map((thumb) => (
                <div
                  key={thumb}
                  className={
                    thumb === 3
                      ? "hidden aspect-square animate-pulse rounded-md bg-subtle sm:block sm:aspect-[4/3]"
                      : "aspect-square animate-pulse rounded-md bg-subtle sm:aspect-[4/3]"
                  }
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
