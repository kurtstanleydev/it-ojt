export default function UploadLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading uploader">
      <div className="flex items-center justify-between gap-3">
        <div className="h-7 w-40 animate-pulse rounded-lg bg-subtle" />
        <div className="h-4 w-20 animate-pulse rounded bg-subtle/80" />
      </div>

      <div className="flex min-h-64 items-center justify-center rounded-2xl border-2 border-dashed border-border/90 bg-subtle/35 p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 animate-pulse rounded-2xl bg-subtle" />
          <div className="h-4 w-44 animate-pulse rounded bg-subtle" />
          <div className="h-3.5 w-52 animate-pulse rounded bg-subtle/75" />
          <div className="mt-2 h-11 w-32 animate-pulse rounded-xl bg-subtle" />
        </div>
      </div>
    </div>
  );
}
