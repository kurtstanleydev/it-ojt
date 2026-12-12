export default function UploadLoading() {
  return (
    <div
      className="space-y-5"
      aria-busy="true"
      aria-label="Loading uploader"
    >
      <div className="hidden space-y-1.5 border-b border-border pb-4 sm:block">
        <div className="h-6 w-32 animate-pulse rounded-md bg-subtle" />
        <div className="h-3.5 w-64 animate-pulse rounded bg-subtle/80" />
      </div>

      <div className="flex min-h-48 items-center justify-center rounded-lg border border-dashed border-border bg-subtle/35 p-6 sm:min-h-56">
        <div className="flex flex-col items-center gap-2.5">
          <div className="h-5 w-5 animate-pulse rounded bg-subtle" />
          <div className="h-4 w-44 animate-pulse rounded bg-subtle" />
          <div className="h-3.5 w-52 animate-pulse rounded bg-subtle/80" />
          <div className="mt-2 h-8 w-28 animate-pulse rounded-md bg-subtle" />
        </div>
      </div>
    </div>
  );
}
