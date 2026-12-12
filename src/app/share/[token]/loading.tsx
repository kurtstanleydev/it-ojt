export default function ShareLoading() {
  return (
    <div className="min-h-dvh bg-canvas">
      <div className="h-12 border-b border-border bg-canvas px-4 sm:px-8">
        <div className="mx-auto flex h-full max-w-[1080px] items-center justify-between">
          <div className="h-4 w-44 animate-pulse rounded bg-subtle" />
          <div className="h-7 w-24 animate-pulse rounded-md bg-subtle" />
        </div>
      </div>

      <main className="mx-auto max-w-[1080px] space-y-6 px-4 py-6 sm:px-8 sm:py-8">
        <div className="space-y-3 border-b border-border pb-4">
          <div className="h-6 w-52 animate-pulse rounded-md bg-subtle" />
          <div className="flex gap-6">
            <div className="h-4 w-28 animate-pulse rounded bg-subtle" />
            <div className="h-4 w-20 animate-pulse rounded bg-subtle" />
            <div className="h-4 w-28 animate-pulse rounded bg-subtle" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-4 w-36 animate-pulse rounded bg-subtle" />
            <div className="h-4 w-24 animate-pulse rounded bg-subtle" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/3] animate-pulse rounded-lg bg-subtle"
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
