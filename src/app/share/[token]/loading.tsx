export default function ShareLoading() {
  return (
    <div className="min-h-dvh bg-background">
      <div className="h-14 border-b border-border/80 bg-surface/90 px-4">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between">
          <div className="h-5 w-44 animate-pulse rounded-md bg-subtle" />
          <div className="h-6 w-28 animate-pulse rounded-full bg-subtle" />
        </div>
      </div>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="surface-card grid grid-cols-1 divide-y divide-border/80 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="space-y-2 p-4">
              <div className="h-3 w-20 animate-pulse rounded bg-subtle" />
              <div className="h-5 w-32 animate-pulse rounded bg-subtle" />
            </div>
          ))}
        </div>

        <div className="surface-card space-y-4 p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-border/75 pb-3">
            <div className="h-5 w-36 animate-pulse rounded bg-subtle" />
            <div className="h-5 w-24 animate-pulse rounded-full bg-subtle" />
          </div>
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/3] animate-pulse rounded-xl bg-subtle"
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
