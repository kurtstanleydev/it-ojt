export default function UploadLoading() {
  return (
    <div
      className="space-y-5 sm:space-y-6"
      aria-busy="true"
      aria-label="Loading uploader"
    >
      <div className="space-y-1.5">
        <div className="h-7 w-40 animate-pulse rounded-lg bg-subtle" />
        <div className="h-3.5 w-64 animate-pulse rounded bg-subtle/80" />
      </div>

      <div className="flex min-h-44 items-center justify-center rounded-2xl border-2 border-dashed border-border/90 bg-subtle/35 p-6 sm:min-h-60">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 animate-pulse rounded-2xl bg-subtle" />
          <div className="h-4 w-44 animate-pulse rounded bg-subtle" />
          <div className="h-3.5 w-52 animate-pulse rounded bg-subtle/75" />
          <div className="mt-2 h-11 w-32 animate-pulse rounded-xl bg-subtle sm:h-9" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((card) => (
          <div
            key={card}
            className="surface-card flex items-start gap-3 p-3.5"
          >
            <div className="h-8 w-8 shrink-0 animate-pulse rounded-lg bg-subtle" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-28 animate-pulse rounded bg-subtle" />
              <div className="h-3 w-full animate-pulse rounded bg-subtle/75" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
