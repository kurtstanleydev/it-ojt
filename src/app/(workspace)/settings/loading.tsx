export default function SettingsLoading() {
  return (
    <div
      className="space-y-5 sm:space-y-6"
      aria-busy="true"
      aria-label="Loading settings"
    >
      <div className="h-14 w-full animate-pulse rounded-xl bg-subtle sm:h-10 sm:w-96" />

      <div className="surface-card space-y-5 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <div className="h-4 w-32 animate-pulse rounded bg-subtle" />
          <div className="h-4 w-28 animate-pulse rounded bg-subtle/75" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-11 animate-pulse rounded-lg bg-subtle/80" />
          <div className="h-11 animate-pulse rounded-lg bg-subtle/80" />
          <div className="h-11 animate-pulse rounded-lg bg-subtle/80" />
        </div>
        <div className="flex justify-end border-t border-border/80 pt-4">
          <div className="h-11 w-32 animate-pulse rounded-lg bg-subtle" />
        </div>
      </div>
    </div>
  );
}
