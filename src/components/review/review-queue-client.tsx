"use client";

import {
  AlertCircle,
  Check,
  CheckCheck,
  ExternalLink,
  Loader2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhotoImage } from "@/components/ui/photo-image";
import { fetchSignedFullUrls } from "@/lib/media/download-photo";
import type {
  ReviewQueuePageData,
  ReviewQueuePhotoItem,
} from "@/lib/photos/review-service";
import { toManilaDateParts } from "@/lib/time";
import { formatDayHeading } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";
import type { PhotoApprovalStatus } from "@/types/database.types";

interface ReviewQueueClientProps {
  initialData: ReviewQueuePageData;
}

const TABS: ReadonlyArray<{ id: PhotoApprovalStatus; label: string }> = [
  { id: "pending", label: "Pending" },
  { id: "rejected", label: "Rejected" },
  { id: "approved", label: "Approved" },
];

export function ReviewQueueClient({ initialData }: ReviewQueueClientProps) {
  const router = useRouter();
  const [items, setItems] = useState<ReviewQueuePhotoItem[]>(initialData.items);
  const [counts, setCounts] = useState(initialData.counts);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [isApprovingAll, setIsApprovingAll] = useState(false);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [previewPhoto, setPreviewPhoto] = useState<ReviewQueuePhotoItem | null>(
    null,
  );
  const [signedFullById, setSignedFullById] = useState<Record<string, string>>(
    {},
  );
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (previewPhoto && !dialog.open) {
      dialog.showModal();
    } else if (!previewPhoto && dialog.open) {
      dialog.close();
    }
  }, [previewPhoto]);

  useEffect(() => {
    if (!previewPhoto || previewPhoto.fullUrl || signedFullById[previewPhoto.id]) {
      return;
    }
    const controller = new AbortController();
    fetchSignedFullUrls([previewPhoto.id], { signal: controller.signal })
      .then((resolved) => {
        if (!controller.signal.aborted && resolved[previewPhoto.id]) {
          setSignedFullById((prev) => ({ ...prev, ...resolved }));
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [previewPhoto, signedFullById]);

  async function submitDecision(
    photoIds: string[],
    decision: "approved" | "rejected",
    reviewNote = "",
  ) {
    if (photoIds.length === 0) {
      return;
    }
    setErrorMessage("");
    setBusyIds((prev) => {
      const next = new Set(prev);
      for (const id of photoIds) {
        next.add(id);
      }
      return next;
    });

    try {
      const response = await fetch("/api/photos/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoIds, decision, reviewNote }),
      });

      const payload = (await response.json()) as {
        updatedIds?: string[];
        error?: string;
      };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to save review decision.");
        return;
      }

      const updatedSet = new Set(payload.updatedIds ?? photoIds);
      const removedCount = updatedSet.size;
      setItems((prev) => prev.filter((item) => !updatedSet.has(item.id)));
      setCounts((prev) => ({
        ...prev,
        [initialData.activeTab]: Math.max(
          0,
          prev[initialData.activeTab] - removedCount,
        ),
        [decision]: prev[decision] + removedCount,
      }));
      if (rejectingId && updatedSet.has(rejectingId)) {
        setRejectingId(null);
        setRejectNote("");
      }
      if (previewPhoto && updatedSet.has(previewPhoto.id)) {
        setPreviewPhoto(null);
      }
      router.refresh();
    } catch {
      setErrorMessage("Network error while updating review status.");
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        for (const id of photoIds) {
          next.delete(id);
        }
        return next;
      });
    }
  }

  async function handleApproveAllPending() {
    if (initialData.activeTab !== "pending" || items.length === 0) {
      return;
    }
    setIsApprovingAll(true);
    await submitDecision(
      items.slice(0, 100).map((item) => item.id),
      "approved",
    );
    setIsApprovingAll(false);
  }

  const previewSrc = previewPhoto
    ? (signedFullById[previewPhoto.id] ??
      previewPhoto.fullUrl ??
      previewPhoto.thumbUrl)
    : undefined;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground sm:text-xl">
            Documentation Review
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Approve intern uploads before they appear in official team docs,
            reports, and supervisor share links.
          </p>
        </div>

        {initialData.activeTab === "pending" && items.length > 0 ? (
          <Button
            type="button"
            size="sm"
            disabled={isApprovingAll}
            onClick={() => void handleApproveAllPending()}
          >
            {isApprovingAll ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Approve all ({items.length})
          </Button>
        ) : null}
      </header>

      <div
        role="tablist"
        aria-label="Review status"
        className="-mx-4 flex items-center gap-5 border-b border-border px-4 sm:mx-0 sm:px-0"
      >
        {TABS.map(({ id, label }) => {
          const active = initialData.activeTab === id;
          const count = counts[id];
          return (
            <Link
              key={id}
              href={id === "pending" ? "/review" : `/review?status=${id}`}
              role="tab"
              aria-selected={active}
              className={cn(
                "relative -mb-px inline-flex h-10 items-center gap-1.5 border-b-2 text-[13.5px] font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-9 md:text-[13px]",
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
              )}
            >
              <span>{label}</span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {count}
              </span>
            </Link>
          );
        })}
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-sm font-medium text-foreground">
            {initialData.activeTab === "pending"
              ? "All caught up"
              : initialData.activeTab === "rejected"
                ? "No rejected photos"
                : "No approved photos yet"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {initialData.activeTab === "pending"
              ? "New intern uploads will show up here for approval."
              : "Switch tabs above to inspect other documentation statuses."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {items.map((item) => {
            const { timeHHmm } = toManilaDateParts(item.captured_at);
            const timeLabel = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
            const isBusy = busyIds.has(item.id);
            const isRejectFormOpen = rejectingId === item.id;

            return (
              <article
                key={item.id}
                className="flex flex-col gap-3.5 py-4 first:pt-1 sm:flex-row sm:items-start"
              >
                <button
                  type="button"
                  onClick={() => setPreviewPhoto(item)}
                  className="group relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border/75 bg-subtle text-left transition-opacity duration-120 active:opacity-80 sm:w-48 sm:shrink-0"
                >
                  <PhotoImage
                    src={item.thumbUrl}
                    alt={item.caption || `Upload by ${item.authorName}`}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-zinc-950/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white backdrop-blur-[2px] tabular-nums">
                    {timeLabel}
                  </span>
                </button>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <p className="text-sm font-semibold text-foreground">
                        {item.authorName}
                      </p>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {formatDayHeading(item.log_date)} · {timeLabel} PHT
                      </span>
                    </div>

                    <Link
                      href={`/day/${item.log_date}?scope=team&member=${encodeURIComponent(item.user_id)}`}
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    >
                      Open day
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>

                  {item.caption ? (
                    <p className="[overflow-wrap:anywhere] text-[13px] leading-relaxed text-foreground">
                      {item.caption}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">No photo note</p>
                  )}

                  {item.tags.length > 0 ? (
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {item.tags.join(" · ")}
                    </p>
                  ) : null}

                  {item.review_note && item.status === "rejected" ? (
                    <p className="rounded-md border border-destructive/25 bg-destructive/5 px-2.5 py-1.5 text-xs text-destructive">
                      Rejection note: {item.review_note}
                    </p>
                  ) : null}

                  {isRejectFormOpen ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void submitDecision(
                          [item.id],
                          "rejected",
                          rejectNote.trim(),
                        );
                      }}
                      className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center"
                    >
                      <Input
                        type="text"
                        maxLength={400}
                        value={rejectNote}
                        onChange={(e) => setRejectNote(e.target.value)}
                        placeholder="Optional note for the intern (e.g. blurry, wrong date)…"
                        className="h-9 flex-1 text-base sm:h-8 sm:text-xs"
                        autoFocus
                      />
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="submit"
                          variant="destructive"
                          size="sm"
                          disabled={isBusy}
                        >
                          {isBusy ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : null}
                          Confirm reject
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setRejectingId(null);
                            setRejectNote("");
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {item.status !== "approved" ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() =>
                            void submitDecision([item.id], "approved")
                          }
                        >
                          {isBusy ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          Approve
                        </Button>
                      ) : null}

                      {item.status !== "rejected" ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => {
                            setRejectingId(item.id);
                            setRejectNote(item.review_note || "");
                          }}
                          className="text-destructive hover:text-destructive"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Reject
                        </Button>
                      ) : null}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full-Resolution Inspection Dialog */}
      <dialog
        ref={dialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        onClose={() => setPreviewPhoto(null)}
        aria-label="Inspect submitted photo"
        className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none overflow-y-auto rounded-none border-0 bg-zinc-950 p-0 text-zinc-50 sm:inset-auto sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:w-[min(94vw,52rem)] sm:rounded-lg sm:border sm:border-border sm:bg-surface sm:text-foreground sm:shadow-[var(--shadow-popover)]"
      >
        {previewPhoto ? (
          <div className="flex min-h-full flex-col sm:min-h-0">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:border-border sm:py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white sm:text-foreground">
                  {previewPhoto.authorName}
                </p>
                <p className="font-mono text-xs text-zinc-300 tabular-nums sm:text-muted-foreground">
                  {previewPhoto.log_date}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close preview"
                className="text-white hover:bg-white/10 hover:text-white sm:text-muted-foreground sm:hover:bg-subtle sm:hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            <div className="flex flex-1 items-center justify-center bg-zinc-950 p-0 sm:max-h-[65dvh] sm:p-4">
              {previewSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewSrc}
                  alt={previewPhoto.caption || "Submitted documentation photo"}
                  className="max-h-[72dvh] w-auto max-w-full object-contain sm:max-h-[60dvh] sm:rounded-lg"
                />
              ) : (
                <p className="py-12 text-sm text-zinc-400">Image unavailable</p>
              )}
            </div>
            {previewPhoto.caption ? (
              <p className="border-t border-white/10 px-4 py-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-xs text-zinc-200 sm:border-border sm:text-foreground">
                {previewPhoto.caption}
              </p>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
