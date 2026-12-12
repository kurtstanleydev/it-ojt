export default function ReportsLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading reports">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1.5">
            <div className="h-6 w-24 animate-pulse rounded-md bg-subtle" />
            <div className="h-3.5 w-44 animate-pulse rounded bg-subtle/80" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-32 animate-pulse rounded-md bg-subtle" />
            <div className="h-8 w-24 animate-pulse rounded-md bg-subtle" />
          </div>
        </div>

        <div className="flex items-center justify-between border-b border-border pb-2">
          <div className="flex items-center gap-4">
            <div className="h-5 w-16 animate-pulse rounded bg-subtle" />
            <div className="h-5 w-16 animate-pulse rounded bg-subtle" />
          </div>
          <div className="h-7 w-48 animate-pulse rounded-md bg-subtle" />
        </div>
      </div>

      <div className="space-y-6 bg-canvas p-0 sm:rounded-lg sm:border sm:border-border sm:p-8">
        <div className="space-y-2 border-b border-border pb-5">
          <div className="h-3.5 w-40 animate-pulse rounded bg-subtle/80" />
          <div className="h-6 w-60 animate-pulse rounded-md bg-subtle" />
          <div className="grid grid-cols-2 gap-3 pt-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((cell) => (
              <div
                key={cell}
                className="h-12 animate-pulse rounded-md bg-subtle/80"
              />
            ))}
          </div>
        </div>
        <div className="space-y-2">
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-9 w-full animate-pulse rounded-md bg-subtle/70"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
