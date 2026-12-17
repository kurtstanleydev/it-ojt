"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  HardDrive,
  Loader2,
  Maximize2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ReviewStatusPill } from "@/components/review/review-item-card";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhotoImage } from "@/components/ui/photo-image";
import {
  formatReviewedTimestamp,
  formatReviewFileSize,
  formatReviewTimePht,
} from "@/lib/photos/review-display";
import {
  QUICK_REJECTION_REASONS,
  splitRejectionNoteSegments,
  toggleQuickRejectionReason,
} from "@/lib/photos/review-reasons";
import type { ReviewQueuePhotoItem } from "@/lib/photos/review-service";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import { formatDayHeading } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface ReviewInspectorPaneProps {
  item: ReviewQueuePhotoItem;
  index: number;
  total: number;
  stageSrc: string | undefined;
  isSigningFull: boolean;
  isBusy: boolean;
  inlineRejectOpen: boolean;
  inlineRejectNote: string;
  onPrev: () => void;
  onNext: () => void;
  onOpenLightbox: () => void;
  onApprove: () => void;
  onOpenInlineReject: () => void;
  onCloseInlineReject: () => void;
  onInlineRejectNoteChange: (value: string) => void;
  onConfirmInlineReject: () => void;
}

export function ReviewInspectorPane({
  item,
  index,
  total,
  stageSrc,
  isSigningFull,
  isBusy,
  inlineRejectOpen,
  inlineRejectNote,
  onPrev,
  onNext,
  onOpenLightbox,
  onApprove,
  onOpenInlineReject,
  onCloseInlineReject,
  onInlineRejectNoteChange,
  onConfirmInlineReject,
}: ReviewInspectorPaneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timeLabel = formatReviewTimePht(item.captured_at);
  const sizeLabel = formatReviewFileSize(item.size_bytes);
  const reviewedStamp = formatReviewedTimestamp(item.reviewed_at);
  const showApprove = item.status !== "approved";
  const showReject = item.status !== "rejected";
  const segments = splitRejectionNoteSegments(inlineRejectNote);

  useEffect(() => {
    if (inlineRejectOpen) {
      inputRef.current?.focus();
    }
  }, [inlineRejectOpen]);

  return (
    <aside
      aria-label="Live photo inspector"
      className="hidden lg:sticky lg:top-6 lg:flex lg:max-h-[calc(100dvh-3rem)] lg:w-[420px] lg:shrink-0 lg:flex-col lg:overflow-hidden lg:rounded-xl lg:border lg:border-border lg:bg-surface xl:w-[464px]"
    >
      {/* Top stage bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
            {index + 1} / {total}
          </span>
          <ReviewStatusPill status={item.status} />
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={total <= 1}
            onClick={onPrev}
            aria-label="Previous submission (K)"
            title="Previous (K)"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-canvas text-muted-foreground transition-colors disabled:opacity-40 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={total <= 1}
            onClick={onNext}
            aria-label="Next submission (J)"
            title="Next (J)"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-canvas text-muted-foreground transition-colors disabled:opacity-40 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenLightbox}
            aria-label="Open fullscreen preview (Space)"
            title="Fullscreen (Space)"
            className="ml-0.5 inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-canvas text-muted-foreground transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrollable Stage + Metadata */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <button
          type="button"
          onClick={onOpenLightbox}
          aria-label={`Zoom photo by ${item.authorName}`}
          className="group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden border-b border-border bg-zinc-950 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <PhotoImage
            photoId={item.id}
            mediaVariant="full"
            src={stageSrc}
            alt={item.caption || `Upload by ${item.authorName}`}
            decoding="async"
            className="h-full w-full object-contain"
          />
          <span className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-zinc-950/80 px-2 py-0.5 font-mono text-[10.5px] font-medium text-white tabular-nums">
            {timeLabel} PHT
          </span>
          {isSigningFull ? (
            <span className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-zinc-950/80 px-2 py-0.5 font-mono text-[10px] text-zinc-200">
              <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" />
              HD
            </span>
          ) : (
            <span className="pointer-events-none absolute right-2 bottom-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-950/75 text-white opacity-0 transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100">
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
        </button>

        <div className="space-y-3 p-4">
          {/* Author + Day link */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <Link
                href={buildMemberProfileHref(item.user_id, { from: "review" })}
                className="shrink-0 rounded-full transition-opacity hover:opacity-85"
              >
                <SettingsAvatar
                  name={item.authorName}
                  seed={item.user_id}
                  avatarUrl={item.authorAvatarUrl}
                  size="sm"
                />
              </Link>
              <div className="min-w-0">
                <Link
                  href={buildMemberProfileHref(item.user_id, { from: "review" })}
                  className="block truncate text-[13.5px] font-semibold text-foreground underline-offset-4 hover:underline"
                >
                  {item.authorName}
                </Link>
                <p className="flex flex-wrap items-center gap-x-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                  <span>{formatDayHeading(item.log_date)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{timeLabel} PHT</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <HardDrive className="h-2.5 w-2.5" aria-hidden="true" />
                    {sizeLabel}
                  </span>
                </p>
              </div>
            </div>

            <Link
              href={`/day/${item.log_date}?scope=team&member=${encodeURIComponent(item.user_id)}`}
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-border bg-canvas px-2 text-[11.5px] font-medium text-muted-foreground transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              <span>Open day</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          {/* Caption */}
          {item.caption ? (
            <p className="rounded-lg border border-border bg-subtle/40 px-3 py-2 [overflow-wrap:anywhere] text-[13px] leading-relaxed text-foreground">
              {item.caption}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">No photo note</p>
          )}

          {/* Tags */}
          {item.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-subtle px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}

          {/* Audit metadata on Reviewed history tabs */}
          {item.reviewerName || reviewedStamp ? (
            <div className="rounded-lg border border-border/80 bg-subtle/35 px-3 py-2 text-[11.5px] text-muted-foreground">
              <span>
                {item.status === "rejected" ? "Rejected" : "Approved"}
                {item.reviewerName ? ` by ${item.reviewerName}` : ""}
              </span>
              {reviewedStamp ? (
                <span className="block font-mono text-[10.5px] tabular-nums opacity-80">
                  {reviewedStamp}
                </span>
              ) : null}
            </div>
          ) : null}

          {item.review_note && item.status === "rejected" ? (
            <p className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              Rejection note: {item.review_note}
            </p>
          ) : null}
        </div>
      </div>

      {/* Pinned Decision Dock (with inline quick-reject drawer) */}
      {showApprove || showReject ? (
        <div className="shrink-0 border-t border-border bg-canvas/70 p-3.5">
          {inlineRejectOpen && showReject ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!inlineRejectNote.trim()) return;
                onConfirmInlineReject();
              }}
              className="space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Quick rejection reason
                </span>
                <button
                  type="button"
                  onClick={onCloseInlineReject}
                  className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground"
                  aria-label="Cancel reject"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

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
                        onInlineRejectNoteChange(
                          toggleQuickRejectionReason(inlineRejectNote, reason),
                        )
                      }
                      className={cn(
                        "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                        selected
                          ? "border-destructive bg-destructive text-destructive-foreground"
                          : "border-border bg-surface text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/30",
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

              <Input
                ref={inputRef}
                type="text"
                maxLength={400}
                disabled={isBusy}
                value={inlineRejectNote}
                onChange={(e) => onInlineRejectNoteChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.stopPropagation();
                    onCloseInlineReject();
                  }
                }}
                placeholder="Pick a reason above or write a short note…"
                aria-label="Rejection reason for intern"
                className="h-8 text-xs"
              />

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isBusy}
                  onClick={onCloseInlineReject}
                  className="h-8"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  size="sm"
                  disabled={isBusy || !inlineRejectNote.trim()}
                  className="h-8"
                >
                  {isBusy ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : null}
                  Confirm reject
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-2">
              <div
                className={cn(
                  "grid gap-2",
                  showApprove && showReject ? "grid-cols-2" : "grid-cols-1",
                )}
              >
                {showReject ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isBusy}
                    onClick={onOpenInlineReject}
                    className="h-9 justify-between px-3 text-destructive hover:border-destructive/40 hover:text-destructive"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Reject
                    </span>
                    <kbd className="rounded border border-destructive/25 bg-destructive/5 px-1.5 py-0.5 font-mono text-[10px] leading-none text-destructive">
                      R
                    </kbd>
                  </Button>
                ) : null}

                {showApprove ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={isBusy}
                    onClick={onApprove}
                    className="h-9 justify-between px-3"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {isBusy ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Approve
                    </span>
                    <kbd className="rounded bg-white/18 px-1.5 py-0.5 font-mono text-[10px] leading-none text-primary-foreground">
                      A
                    </kbd>
                  </Button>
                ) : null}
              </div>

              <p className="text-center font-mono text-[10.5px] text-muted-foreground">
                J/K move · A approve · R reject · Space zoom · Z undo
              </p>
            </div>
          )}
        </div>
      ) : null}
    </aside>
  );
}
