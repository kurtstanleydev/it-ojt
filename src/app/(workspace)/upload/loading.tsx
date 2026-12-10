export default function UploadLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading uploader">
      <div className="flex items-center justify-between gap-3">
        <div className="h-7 w-40 animate-pulse rounded-md bg-secondary" />
        <div className="h-5 w-20 animate-pulse rounded-md bg-secondary/70" />
      </div>

      <div className="flex min-h-48 items-center justify-center rounded-lg border border-dashed border-border bg-card p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="h-11 w-11 animate-pulse rounded-lg bg-secondary" />
          <div className="h-4 w-40 animate-pulse rounded bg-secondary" />
          <div className="h-3 w-32 animate-pulse rounded bg-secondary/70" />
          <div className="mt-1 h-11 w-32 animate-pulse rounded-lg bg-secondary" />
        </div>
      </div>
    </div>
  );
}
