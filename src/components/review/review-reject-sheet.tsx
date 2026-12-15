"use client";

import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MobileSheet } from "@/components/ui/mobile-sheet";
import { PhotoImage } from "@/components/ui/photo-image";
import {
  QUICK_REJECTION_REASONS,
  splitRejectionNoteSegments,
  toggleQuickRejectionReason,
} from "@/lib/photos/review-reasons";
import type { ReviewQueuePhotoItem } from "@/lib/photos/review-service";
import { toManilaDateParts } from "@/lib/time";
import { formatDayHeading } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface ReviewRejectSheetProps {
  photo: ReviewQueuePhotoItem | null;
  note: string;
  isBusy: boolean;
  onNoteChange: (value: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export function ReviewRejectSheet({
  photo,
  note,
  isBusy,
  onNoteChange,
  onClose,
  onConfirm,
}: ReviewRejectSheetProps) {
  const segments = splitRejectionNoteSegments(note);
  const timeLabel = photo
    ? (() => {
        const { timeHHmm } = toManilaDateParts(photo.captured_at);
        return `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
      })()
    : "";

  return (
    <MobileSheet
      open={Boolean(photo)}
      onClose={onClose}
      title="Reject photo"
      subtitle={
        photo
          ? `${photo.authorName} · ${formatDayHeading(photo.log_date)} ${timeLabel} PHT`
          : undefined
      }
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="default"
            disabled={isBusy}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="default"
            disabled={isBusy}
            onClick={onConfirm}
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            Confirm reject
          </Button>
        </div>
      }
    >
      {photo ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onConfirm();
          }}
          className="space-y-4"
        >
          {/* Compact context preview */}
          <div className="flex items-center gap-3 rounded-xl border border-border bg-subtle/40 p-2.5">
            <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-subtle ring-1 ring-inset ring-black/6 dark:ring-white/10">
              <PhotoImage
                photoId={photo.id}
                src={photo.thumbUrl}
                alt={photo.caption || `Upload by ${photo.authorName}`}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-foreground">
                {photo.authorName}
              </p>
              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                {photo.caption || "No photo note"}
              </p>
            </div>
          </div>

          {/* 1-tap quick rejection reason chips */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-muted-foreground">
              Quick reasons
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_REJECTION_REASONS.map((reason) => {
                const selected = segments.some(
                  (seg) => seg.toLowerCase() === reason.toLowerCase(),
                );
                return (
                  <button
                    key={reason}
                    type="button"
                    disabled={isBusy}
                    aria-pressed={selected}
                    onClick={() =>
                      onNoteChange(toggleQuickRejectionReason(note, reason))
                    }
                    className={cn(
                      "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-[transform,color,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                      selected
                        ? "border-destructive bg-destructive text-destructive-foreground"
                        : "border-border bg-canvas text-foreground active:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/30",
                    )}
                  >
                    {selected ? (
                      <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                    ) : null}
                    {reason}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional custom note */}
          <div className="space-y-1.5">
            <Label htmlFor="reject-reason-note">
              Note for intern (optional)
            </Label>
            <Input
              id="reject-reason-note"
              type="text"
              maxLength={400}
              disabled={isBusy}
              value={note}
              onChange={(e) => onNoteChange(e.target.value)}
              placeholder="Explain what should be fixed before resubmitting…"
              className="h-10 text-base sm:h-9 sm:text-xs"
            />
          </div>
        </form>
      ) : null}
    </MobileSheet>
  );
}
