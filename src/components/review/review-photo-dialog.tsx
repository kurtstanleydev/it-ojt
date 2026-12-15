"use client";

import { Check, X } from "lucide-react";
import { useEffect, useRef, type TouchEvent as ReactTouchEvent } from "react";
import { Button } from "@/components/ui/button";
import { PhotoImage } from "@/components/ui/photo-image";
import type { ReviewQueuePhotoItem } from "@/lib/photos/review-service";
import { formatDayHeading } from "@/lib/timeline/grouping";

interface ReviewPhotoDialogProps {
  photo: ReviewQueuePhotoItem | null;
  previewSrc: string | undefined;
  isBusy: boolean;
  onApprove: (photoId: string) => void;
  onReject?: (photo: ReviewQueuePhotoItem) => void;
  onClose: () => void;
}

export function ReviewPhotoDialog({
  photo,
  previewSrc,
  isBusy,
  onApprove,
  onReject,
  onClose,
}: ReviewPhotoDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const swipeRef = useRef<{ x: number; y: number; time: number } | null>(null);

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
    const velocity = dy / Math.max(1, Date.now() - start.time);
    if (dy > Math.abs(dx) * 1.4 && (dy >= 96 || (dy >= 48 && velocity > 0.35))) {
      dialogRef.current?.close();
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

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={onClose}
      aria-label="Inspect submitted photo"
      className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none overflow-y-auto rounded-none border-0 bg-zinc-950 p-0 text-zinc-50 sm:inset-auto sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:w-[min(94vw,54rem)] sm:rounded-xl sm:border sm:border-border sm:bg-surface sm:text-foreground sm:shadow-[var(--shadow-popover)]"
    >
      <div className="flex min-h-full flex-col sm:min-h-0">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:border-border sm:py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white sm:text-foreground">
                {photo.authorName}
              </p>
              <p className="font-mono text-xs text-zinc-300 tabular-nums sm:text-muted-foreground">
                {formatDayHeading(photo.log_date)}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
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
            className="flex flex-1 items-center justify-center bg-zinc-950 p-0 [touch-action:pan-y_pinch-zoom] sm:max-h-[66dvh] sm:p-4"
          >
            {previewSrc ? (
              <PhotoImage
                photoId={photo.id}
                mediaVariant="full"
                src={previewSrc}
                alt={photo.caption || "Submitted documentation photo"}
                decoding="async"
                className="max-h-[72dvh] w-auto max-w-full object-contain sm:max-h-[60dvh] sm:rounded-lg"
              />
            ) : (
              <p className="py-12 text-sm text-zinc-400">Image unavailable</p>
            )}
          </div>
          {photo.caption ? (
            <p className="border-t border-white/10 px-4 py-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-xs text-zinc-200 sm:border-border sm:text-foreground">
              {photo.caption}
            </p>
          ) : null}
        </div>
    </dialog>
  );
}
