export default function SettingsLoading() {
  return (
    <div
      className="w-full space-y-5"
      aria-busy="true"
      aria-label="Loading settings"
    >
      <div className="hidden space-y-1.5 sm:block sm:border-b sm:border-border sm:pb-4">
        <div className="h-6 w-24 animate-pulse rounded-md bg-subtle" />
        <div className="h-3.5 w-80 animate-pulse rounded bg-subtle/80" />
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

        <div className="overflow-hidden rounded-xl border border-border bg-surface divide-y divide-border/75">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="flex h-[54px] items-center gap-3 px-3.5">
              <div className="h-8 w-8 animate-pulse rounded-lg bg-subtle" />
              <div className="h-3.5 w-32 animate-pulse rounded bg-subtle" />
            </div>
          ))}
        </div>
      </div>

      {/* Desktop Rail + Form Skeleton */}
      <div className="hidden gap-8 lg:grid lg:grid-cols-[224px_minmax(0,1fr)] lg:items-start">
        <div className="space-y-2">
          <div className="h-3 w-16 animate-pulse rounded bg-subtle/80" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-subtle" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-subtle/70" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-subtle/70" />
          <div className="mt-4 h-3 w-24 animate-pulse rounded bg-subtle/80" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-subtle/70" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-subtle/70" />
        </div>

        <div className="space-y-5">
          <div className="h-36 animate-pulse rounded-xl border border-border bg-surface" />
          <div className="h-64 animate-pulse rounded-xl border border-border bg-surface" />
        </div>
      </div>
    </div>
  );
}
