export default function SettingsLoading() {
  return (
    <div
      className="max-w-2xl space-y-5"
      aria-busy="true"
      aria-label="Loading settings"
    >
      <div className="h-6 w-24 animate-pulse rounded-md bg-subtle" />

      <div className="flex items-center gap-5 border-b border-border pb-2.5">
        <div className="h-4 w-14 animate-pulse rounded bg-subtle" />
        <div className="h-4 w-20 animate-pulse rounded bg-subtle" />
        <div className="h-4 w-20 animate-pulse rounded bg-subtle" />
      </div>

      <div className="space-y-5 pt-1">
        <div className="flex items-center justify-between">
          <div className="h-4 w-24 animate-pulse rounded bg-subtle" />
          <div className="h-3.5 w-36 animate-pulse rounded bg-subtle/80" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-9 animate-pulse rounded-md bg-subtle/80 sm:col-span-2" />
          <div className="h-9 animate-pulse rounded-md bg-subtle/80" />
          <div className="h-9 animate-pulse rounded-md bg-subtle/80" />
        </div>
        <div className="flex justify-end border-t border-border pt-4">
          <div className="h-8 w-28 animate-pulse rounded-md bg-subtle" />
        </div>
      </div>
    </div>
  );
}
