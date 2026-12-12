"use client";

import {
  Check,
  Clock,
  ExternalLink,
  Loader2,
  X,
  ZoomIn,
} from "lucide-react";
import Link from "next/link";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import { PhotoImage } from "@/components/ui/photo-image";
import type { ReviewQueuePhotoItem } from "@/lib/photos/review-service";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import { toManilaDateParts } from "@/lib/time";
import { formatDayHeading } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";
import type { PhotoApprovalStatus } from "@/types/database.types";

interface ReviewItemCardProps {
  item: ReviewQueuePhotoItem;
  isBusy: boolean;
  onOpenPreview: () => void;
  onApprove: () => void;
  onOpenRejectSheet: () => void;
}

function StatusPill({ status }: { status: PhotoApprovalStatus }) {
  if (status === "pending") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 text-[10.5px] font-medium text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
        <Clock className="h-2.5 w-2.5" aria-hidden="true" />
        Pending
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[10.5px] font-medium text-destructive">
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-status-success/12 px-2 py-0.5 text-[10.5px] font-medium text-status-success">
      <Check className="h-2.5 w-2.5" aria-hidden="true" />
      Approved
    </span>
  );
}

export function ReviewItemCard({
  item,
  isBusy,
  onOpenPreview,
  onApprove,
  onOpenRejectSheet,
}: ReviewItemCardProps) {
  const { timeHHmm } = toManilaDateParts(item.captured_at);
  const timeLabel = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
  const showApprove = item.status !== "approved";
  const showReject = item.status !== "rejected";

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-surface sm:flex sm:flex-row sm:items-start sm:gap-4 sm:rounded-xl sm:p-4">
      {/* Photo-first 4:3 edge-to-edge on mobile / crisp side thumbnail on desktop */}
      <button
        type="button"
        onClick={onOpenPreview}
        aria-label={`Inspect photo by ${item.authorName}`}
        className="group relative block aspect-[4/3] w-full overflow-hidden bg-subtle text-left transition-[transform,opacity] duration-150 ease-[var(--ease-out)] active:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:w-52 sm:shrink-0 sm:rounded-lg sm:ring-1 sm:ring-inset sm:ring-black/6 sm:active:scale-[0.985] dark:sm:ring-white/10"
      >
        <PhotoImage
          src={item.fullUrl ?? item.thumbUrl}
          alt={item.caption || `Upload by ${item.authorName}`}
          loading="lazy"
          decoding="async"
        />
        <span className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-zinc-950/76 px-2 py-0.5 font-mono text-[10.5px] font-medium text-white tabular-nums backdrop-blur-[2px] sm:bottom-1.5 sm:left-1.5 sm:rounded sm:px-1.5 sm:text-[10px]">
          {timeLabel} PHT
        </span>
        <span className="pointer-events-none absolute right-2 bottom-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-950/65 text-white backdrop-blur-[2px] transition-opacity duration-150 sm:top-1.5 sm:right-1.5 sm:bottom-auto sm:h-6 sm:w-6 sm:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100">
          <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </button>

      {/* Content + Desktop Inline Actions */}
      <div className="min-w-0 flex-1 space-y-2.5 p-3.5 sm:p-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href={buildMemberProfileHref(item.user_id, { from: "review" })}
              aria-label={`View ${item.authorName}'s profile`}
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
              <div className="flex flex-wrap items-center gap-1.5">
                <Link
                  href={buildMemberProfileHref(item.user_id, {
                    from: "review",
                  })}
                  className="truncate text-[13.5px] font-semibold text-foreground underline-offset-4 hover:underline"
                >
                  {item.authorName}
                </Link>
                <StatusPill status={item.status} />
              </div>
              <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {formatDayHeading(item.log_date)} · {timeLabel} PHT
              </p>
            </div>
          </div>

          <Link
            href={`/day/${item.log_date}?scope=team&member=${encodeURIComponent(item.user_id)}`}
            aria-label={`Open ${formatDayHeading(item.log_date)} day view`}
            title="Open day view"
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="hidden sm:inline">Open day</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {item.caption ? (
          <p className="rounded-lg bg-subtle/45 px-3 py-2 [overflow-wrap:anywhere] text-[13px] leading-relaxed text-foreground">
            {item.caption}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">No photo note</p>
        )}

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

        {item.review_note && item.status === "rejected" ? (
          <p className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            Rejection note: {item.review_note}
          </p>
        ) : null}

        {/* Desktop Inline Actions */}
        <div className="hidden flex-wrap items-center gap-2 pt-1 sm:flex">
          {showApprove ? (
            <Button
              type="button"
              size="sm"
              disabled={isBusy}
              onClick={onApprove}
              className="h-8"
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

          {showReject ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={onOpenRejectSheet}
              className="h-8 text-destructive hover:border-destructive/40 hover:text-destructive"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Reject
            </Button>
          ) : null}
        </div>
      </div>

      {/* Mobile Thumb-Zone 50/50 Split Action Bar */}
      {showApprove || showReject ? (
        <div
          className={cn(
            "grid border-t border-border divide-x divide-border sm:hidden",
            showApprove && showReject ? "grid-cols-2" : "grid-cols-1",
          )}
        >
          {showReject ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={onOpenRejectSheet}
              className="inline-flex h-12 items-center justify-center gap-1.5 text-[13.5px] font-semibold text-destructive transition-[background-color,opacity] duration-150 active:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-50"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Reject
            </button>
          ) : null}

          {showApprove ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={onApprove}
              className="inline-flex h-12 items-center justify-center gap-1.5 bg-primary/[0.06] text-[13.5px] font-semibold text-primary transition-[background-color,opacity] duration-150 active:bg-primary/14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-50"
            >
              {isBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="h-4 w-4" aria-hidden="true" />
              )}
              Approve
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
