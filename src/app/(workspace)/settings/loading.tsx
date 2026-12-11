export default function SettingsLoading() {
  return (
    <div
      className="max-w-3xl space-y-6"
      aria-busy="true"
      aria-label="Loading settings"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-7 w-28 animate-pulse rounded-lg bg-subtle" />
        <div className="h-6 w-16 animate-pulse rounded-full bg-subtle" />
      </div>

      <div className="h-11 w-full animate-pulse rounded-xl bg-subtle sm:w-96" />

      <div className="surface-card space-y-5 p-5 sm:p-6">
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
