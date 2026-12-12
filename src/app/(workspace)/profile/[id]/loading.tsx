export default function MemberProfileLoading() {
  return (
    <div
      className="mx-auto w-full max-w-3xl space-y-5"
      aria-busy="true"
      aria-label="Loading profile"
    >
      <div className="flex items-center justify-between">
        <div className="h-7 w-28 animate-pulse rounded-md bg-subtle" />
        <div className="h-8 w-24 animate-pulse rounded-md bg-subtle" />
      </div>

      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 shrink-0 animate-pulse rounded-full bg-subtle" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-44 animate-pulse rounded bg-subtle" />
            <div className="h-3.5 w-32 animate-pulse rounded bg-subtle/80" />
            <div className="h-3 w-64 animate-pulse rounded bg-subtle/70" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 pt-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-subtle/60" />
          ))}
        </div>
        <div className="h-16 animate-pulse rounded-xl bg-subtle/50" />
      </div>

      <div className="h-9 w-64 animate-pulse rounded-xl bg-subtle" />
      <div className="h-44 animate-pulse rounded-xl border border-border bg-surface" />
    </div>
  );
}
