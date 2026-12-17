export default function UploadLoading() {
  return (
    <div
      className="space-y-4"
      aria-busy="true"
      aria-label="Loading uploader"
    >
      <div className="hidden items-center justify-between border-b border-border pb-4 sm:flex">
        <div className="h-6 w-36 animate-pulse rounded-md bg-subtle" />
        <div className="h-4 w-28 animate-pulse rounded bg-subtle/80" />
      </div>

      <div className="flex min-h-56 items-center justify-center rounded-xl border border-dashed border-border bg-subtle/30 p-6 sm:min-h-72">
        <div className="flex flex-col items-center gap-2.5">
          <div className="h-11 w-11 animate-pulse rounded-xl bg-subtle" />
          <div className="mt-1 h-4 w-48 animate-pulse rounded bg-subtle" />
          <div className="h-3.5 w-60 animate-pulse rounded bg-subtle/80" />
          <div className="mt-2 h-8 w-32 animate-pulse rounded-md bg-subtle" />
        </div>
      </div>
    </div>
  );
}
