export default function UploadLoading() {
  return (
    <div
      className="space-y-5 sm:space-y-6"
      aria-busy="true"
      aria-label="Loading uploader"
    >
      <div className="flex min-h-44 items-center justify-center rounded-2xl border-2 border-dashed border-border/90 bg-subtle/35 p-6 sm:min-h-60">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 animate-pulse rounded-2xl bg-subtle" />
          <div className="h-4 w-44 animate-pulse rounded bg-subtle" />
          <div className="h-3.5 w-52 animate-pulse rounded bg-subtle/75" />
          <div className="mt-2 h-11 w-32 animate-pulse rounded-xl bg-subtle sm:h-9" />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-6 py-1">
        <div className="h-3.5 w-36 animate-pulse rounded bg-subtle/80" />
        <div className="h-3.5 w-36 animate-pulse rounded bg-subtle/80" />
        <div className="h-3.5 w-36 animate-pulse rounded bg-subtle/80" />
      </div>
    </div>
  );
}
