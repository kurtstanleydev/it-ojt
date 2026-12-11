export default function DayDetailLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading day log">
      <div className="flex items-center justify-between gap-2">
        <div className="h-9 w-24 animate-pulse rounded-xl bg-subtle" />
        <div className="flex items-center gap-2">
          <div className="h-9 w-20 animate-pulse rounded-xl bg-subtle" />
          <div className="h-9 w-24 animate-pulse rounded-xl bg-subtle" />
        </div>
      </div>

      <div className="surface-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-3.5 w-36 animate-pulse rounded bg-subtle" />
          <div className="h-7 w-48 animate-pulse rounded-lg bg-subtle" />
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-40 animate-pulse rounded-xl bg-subtle" />
          <div className="h-9 w-24 animate-pulse rounded-full bg-subtle" />
        </div>
      </div>

      <div className="surface-card space-y-4 p-5">
        <div className="h-4 w-24 animate-pulse rounded bg-subtle" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((field) => (
            <div
              key={field}
              className="h-11 animate-pulse rounded-lg bg-subtle/80"
            />
          ))}
        </div>
        <div className="h-24 w-full animate-pulse rounded-xl bg-subtle/80" />
      </div>

      <div className="space-y-4">
        <div className="h-5 w-full animate-pulse rounded bg-subtle/60" />
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[4.75rem_1fr] sm:gap-4">
          <div className="h-4 w-12 animate-pulse rounded bg-subtle sm:ml-auto" />
          <div className="grid grid-cols-2 gap-3 border-l border-border/80 pl-3.5 sm:grid-cols-3 sm:pl-5 lg:grid-cols-4">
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
