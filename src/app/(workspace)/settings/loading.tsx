export default function SettingsLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading settings">
      <div className="flex items-center justify-between gap-3">
        <div className="h-7 w-28 animate-pulse rounded-md bg-secondary" />
        <div className="h-6 w-16 animate-pulse rounded-md bg-secondary/70" />
      </div>

      <div className="space-y-5">
        {[0, 1].map((card) => (
          <div
            key={card}
            className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-32 animate-pulse rounded bg-secondary" />
              <div className="h-4 w-24 animate-pulse rounded bg-secondary/60" />
            </div>
            <div className="grid gap-3.5 sm:grid-cols-3">
              <div className="h-11 animate-pulse rounded-lg bg-secondary/70" />
              <div className="h-11 animate-pulse rounded-lg bg-secondary/70" />
              <div className="h-11 animate-pulse rounded-lg bg-secondary/70" />
            </div>
            <div className="flex justify-end border-t border-border pt-4">
              <div className="h-11 w-32 animate-pulse rounded-lg bg-secondary" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
