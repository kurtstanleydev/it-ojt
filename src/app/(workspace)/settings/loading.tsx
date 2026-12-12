export default function SettingsLoading() {
  return (
    <div
      className="w-full space-y-5"
      aria-busy="true"
      aria-label="Loading settings"
    >
      <div className="space-y-1.5 sm:border-b sm:border-border sm:pb-4">
        <div className="h-6 w-24 animate-pulse rounded-md bg-subtle" />
        <div className="hidden h-3.5 w-80 animate-pulse rounded bg-subtle/80 sm:block" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[224px_minmax(0,1fr)] lg:items-start lg:gap-8">
        {/* Mobile pill rail skeleton */}
        <div className="flex gap-1.5 lg:hidden">
          <div className="h-8 w-20 animate-pulse rounded-full bg-subtle" />
          <div className="h-8 w-24 animate-pulse rounded-full bg-subtle" />
          <div className="h-8 w-24 animate-pulse rounded-full bg-subtle" />
        </div>

        {/* Desktop sidebar skeleton */}
        <div className="hidden space-y-2 lg:block">
          <div className="h-3 w-16 animate-pulse rounded bg-subtle/80" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-subtle" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-subtle/70" />
          <div className="mt-4 h-3 w-24 animate-pulse rounded bg-subtle/80" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-subtle/70" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-subtle/70" />
        </div>

        {/* Card content skeleton */}
        <div className="space-y-5">
          <div className="flex items-center gap-3.5 rounded-xl border border-border bg-surface p-5">
            <div className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-subtle" />
            <div className="space-y-1.5">
              <div className="h-4 w-36 animate-pulse rounded bg-subtle" />
              <div className="h-3 w-48 animate-pulse rounded bg-subtle/80" />
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <div className="space-y-1.5 border-b border-border/80 px-5 py-3.5">
              <div className="h-4 w-36 animate-pulse rounded bg-subtle" />
              <div className="h-3 w-64 animate-pulse rounded bg-subtle/80" />
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <div className="h-9 animate-pulse rounded-md bg-subtle/80 sm:col-span-2" />
              <div className="h-9 animate-pulse rounded-md bg-subtle/80" />
              <div className="h-9 animate-pulse rounded-md bg-subtle/80" />
            </div>
            <div className="flex justify-end border-t border-border bg-subtle/35 px-5 py-3">
              <div className="h-8 w-28 animate-pulse rounded-md bg-subtle" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
