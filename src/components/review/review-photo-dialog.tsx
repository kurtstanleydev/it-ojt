"use client";

import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, type TouchEvent as ReactTouchEvent } from "react";
import { Button } from "@/components/ui/button";
import { PhotoImage } from "@/components/ui/photo-image";
import {
  formatReviewFileSize,
  formatReviewTimePht,
} from "@/lib/photos/review-display";
import type { ReviewQueuePhotoItem } from "@/lib/photos/review-service";
import { formatDayHeading } from "@/lib/timeline/grouping";

interface ReviewPhotoDialogProps {
  photo: ReviewQueuePhotoItem | null;
  index: number;
  total: number;
  previewSrc: string | undefined;
  isBusy: boolean;
  onPrev: () => void;
  onNext: () => void;
  onApprove: (photoId: string) => void;
  onReject?: (photo: ReviewQueuePhotoItem) => void;
  onClose: () => void;
}

export function ReviewPhotoDialog({
  photo,
  index,
  total,
  previewSrc,
  isBusy,
  onPrev,
  onNext,
  onApprove,
  onReject,
  onClose,
}: ReviewPhotoDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const swipeRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const canNavigate = total > 1;

  function handleTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 1 || (window.visualViewport?.scale ?? 1) > 1.05) {
      swipeRef.current = null;
      return;
    }
    const touch = event.touches[0];
    if (!touch) return;
    swipeRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  }

  function handleTouchEnd(event: ReactTouchEvent<HTMLDivElement>) {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start || event.changedTouches.length === 0) return;
    if ((window.visualViewport?.scale ?? 1) > 1.05) return;
    const end = event.changedTouches[0];
    if (!end) return;
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    const elapsed = Math.max(1, Date.now() - start.time);
    const vy = dy / elapsed;

    // Vertical swipe down -> close
    if (dy > Math.abs(dx) * 1.4 && (dy >= 96 || (dy >= 48 && vy > 0.35))) {
      dialogRef.current?.close();
      return;
    }

    // Horizontal swipe -> navigate queue
    if (canNavigate && Math.abs(dx) > Math.abs(dy) * 1.3 && Math.abs(dx) >= 56) {
      if (dx < 0) onNext();
      else onPrev();
    }
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (photo && !dialog.open) dialog.showModal();
    else if (!photo && dialog.open) dialog.close();
  }, [photo]);

  useEffect(() => {
    if (!photo) return;
    const activePhoto = photo;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key;
      if (canNavigate && (key === "ArrowLeft" || key === "k" || key === "K")) {
        event.preventDefault();
        onPrev();
      } else if (
        canNavigate &&
        (key === "ArrowRight" || key === "j" || key === "J")
      ) {
        event.preventDefault();
        onNext();
      } else if (
        (key === "a" || key === "A") &&
        activePhoto.status !== "approved" &&
        !isBusy
      ) {
        event.preventDefault();
        onApprove(activePhoto.id);
      } else if (
        (key === "r" || key === "R") &&
        activePhoto.status !== "rejected" &&
        onReject &&
        !isBusy
      ) {
        event.preventDefault();
        onReject(activePhoto);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [photo, canNavigate, isBusy, onPrev, onNext, onApprove, onReject]);

  useEffect(() => {
    if (!photo) return;
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
    function handleBackdropClick(event: MouseEvent) {
      if (!dialog || event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    }
    dialog.addEventListener("click", handleBackdropClick);
    return () => dialog.removeEventListener("click", handleBackdropClick);
  }, [photo]);

  if (!photo) {
    return null;
  }

  const timeLabel = formatReviewTimePht(photo.captured_at);
  const sizeLabel = formatReviewFileSize(photo.size_bytes);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={onClose}
      aria-label="Inspect submitted photo"
      className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none overflow-y-auto rounded-none border-0 bg-zinc-950 p-0 text-zinc-50 sm:inset-auto sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:w-[min(94vw,58rem)] sm:rounded-xl sm:border sm:border-border sm:bg-surface sm:text-foreground sm:shadow-[var(--shadow-popover)]"
    >
      <div className="flex min-h-full flex-col sm:min-h-0">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:border-border sm:py-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-semibold text-white sm:text-foreground">
                {photo.authorName}
              </p>
              {total > 0 ? (
                <span className="shrink-0 rounded-full bg-white/12 px-2 py-0.5 font-mono text-[10.5px] font-medium text-zinc-200 tabular-nums sm:bg-subtle sm:text-muted-foreground">
                  {index + 1} / {total}
                </span>
              ) : null}
            </div>
            <p className="font-mono text-xs text-zinc-300 tabular-nums sm:text-muted-foreground">
              {formatDayHeading(photo.log_date)} · {timeLabel} PHT · {sizeLabel}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {photo.status !== "rejected" && onReject ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBusy}
                onClick={() => onReject(photo)}
                className="h-8 border-white/20 bg-white/5 text-red-300 hover:bg-red-500/20 hover:text-red-200 sm:border-border sm:bg-canvas sm:text-destructive sm:hover:border-destructive/40 sm:hover:text-destructive"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Reject
              </Button>
            ) : null}
            {photo.status !== "approved" ? (
              <Button
                type="button"
                size="sm"
                disabled={isBusy}
                onClick={() => onApprove(photo.id)}
                className="h-8"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Approve
              </Button>
            ) : null}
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
        </div>

        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative flex flex-1 items-center justify-center bg-zinc-950 p-0 [touch-action:pan-y_pinch-zoom] sm:max-h-[68dvh] sm:p-4"
        >
          {canNavigate ? (
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous photo"
              className="absolute left-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900/75 text-white ring-1 ring-white/15 backdrop-blur-sm transition-colors hover:bg-zinc-800/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : null}

          {previewSrc ? (
            <PhotoImage
              photoId={photo.id}
              mediaVariant="full"
              src={previewSrc}
              alt={photo.caption || "Submitted documentation photo"}
              decoding="async"
              className="max-h-[72dvh] w-auto max-w-full object-contain sm:max-h-[62dvh] sm:rounded-lg"
            />
          ) : (
            <p className="py-12 text-sm text-zinc-400">Image unavailable</p>
          )}

          {canNavigate ? (
            <button
              type="button"
              onClick={onNext}
              aria-label="Next photo"
              className="absolute right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900/75 text-white ring-1 ring-white/15 backdrop-blur-sm transition-colors hover:bg-zinc-800/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="space-y-1.5 border-t border-white/10 px-4 py-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-xs text-zinc-200 sm:border-border sm:text-foreground">
          {photo.caption ? (
            <p className="[overflow-wrap:anywhere] leading-relaxed">
              {photo.caption}
            </p>
          ) : (
            <p className="text-zinc-400 sm:text-muted-foreground">
              No photo note
            </p>
          )}
          {photo.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {photo.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-medium text-zinc-200 sm:bg-subtle sm:text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
