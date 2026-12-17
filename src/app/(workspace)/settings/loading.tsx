export default function SettingsLoading() {
  return (
    <div
      className="w-full space-y-6"
      aria-busy="true"
      aria-label="Loading settings"
    >
      <div className="hidden sm:block sm:border-b sm:border-border sm:pb-4">
        <div className="h-7 w-28 animate-pulse rounded-md bg-subtle" />
      </div>

      {/* Mobile Hub Skeleton */}
      <div className="space-y-4 lg:hidden">
        <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-3.5">
          <div className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-subtle" />
          <div className="flex-1 space-y-1.5">
            <div className="h-4 w-36 animate-pulse rounded bg-subtle" />
            <div className="h-3 w-44 animate-pulse rounded bg-subtle/80" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-[62px] animate-pulse rounded-xl border border-border bg-surface"
            />
          ))}
        </div>

        <div className="h-14 animate-pulse rounded-xl border border-border bg-surface" />

        <div className="divide-y divide-border/75 overflow-hidden rounded-xl border border-border bg-surface">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="flex h-[52px] items-center gap-3 px-3.5">
              <div className="h-8 w-8 animate-pulse rounded-lg bg-subtle" />
              <div className="h-3.5 w-32 animate-pulse rounded bg-subtle" />
            </div>
          ))}
        </div>
      </div>

      {/* Desktop Rail + Editorial Split-Section Skeleton */}
      <div className="hidden gap-10 lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:items-start">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 border-b border-border pb-4">
            <div className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-subtle" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-28 animate-pulse rounded bg-subtle" />
              <div className="h-2.5 w-32 animate-pulse rounded bg-subtle/70" />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="h-9 w-full animate-pulse rounded-lg bg-subtle" />
            <div className="h-9 w-full animate-pulse rounded-lg bg-subtle/70" />
            <div className="h-9 w-full animate-pulse rounded-lg bg-subtle/70" />
          </div>
          <div className="space-y-1.5 border-t border-border pt-4">
            <div className="h-9 w-full animate-pulse rounded-lg bg-subtle/70" />
            <div className="h-9 w-full animate-pulse rounded-lg bg-subtle/70" />
          </div>
        </div>

        <div className="divide-y divide-border">
          <div className="space-y-4 pb-6">
            <div className="h-6 w-48 animate-pulse rounded bg-subtle" />
            <div className="h-20 w-full animate-pulse rounded-xl border border-border bg-surface" />
          </div>
          <div className="grid grid-cols-[200px_minmax(0,1fr)] gap-8 py-6">
            <div className="space-y-2">
              <div className="h-4 w-28 animate-pulse rounded bg-subtle" />
              <div className="h-3 w-40 animate-pulse rounded bg-subtle/70" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="h-10 animate-pulse rounded-md bg-subtle/70" />
              <div className="h-10 animate-pulse rounded-md bg-subtle/70" />
              <div className="col-span-2 h-20 animate-pulse rounded-md bg-subtle/60" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
