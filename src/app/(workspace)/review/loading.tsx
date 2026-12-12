export default function ReviewLoading() {
  return (
    <div
      className="space-y-5"
      aria-busy="true"
      aria-label="Loading review queue"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="h-6 w-36 animate-pulse rounded-md bg-subtle" />
          <div className="h-3.5 w-60 animate-pulse rounded bg-subtle/80" />
        </div>
        <div className="h-9 w-28 animate-pulse rounded-md bg-subtle" />
      </div>

      <div className="-mx-4 flex items-center gap-5 border-b border-border px-4 pb-2 sm:mx-0 sm:px-0">
        <div className="h-5 w-20 animate-pulse rounded bg-subtle" />
        <div className="h-5 w-20 animate-pulse rounded bg-subtle" />
        <div className="h-5 w-20 animate-pulse rounded bg-subtle" />
      </div>

      <div className="divide-y divide-border">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start"
          >
            <div className="aspect-[4/3] w-full animate-pulse rounded-lg bg-subtle sm:w-44 sm:shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-44 animate-pulse rounded bg-subtle" />
              <div className="h-3.5 w-32 animate-pulse rounded bg-subtle/80" />
              <div className="h-3.5 w-3/4 animate-pulse rounded bg-subtle/70" />
              <div className="flex gap-2 pt-2">
                <div className="h-9 w-24 animate-pulse rounded-md bg-subtle" />
                <div className="h-9 w-20 animate-pulse rounded-md bg-subtle" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
