"use client";

import {
  Check,
  ExternalLink,
  HardDrive,
  Loader2,
  X,
  ZoomIn,
} from "lucide-react";
import Link from "next/link";
import {
  ReviewSelectionCheck,
  ReviewStatusPill,
} from "@/components/review/review-card-parts";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { PhotoImage } from "@/components/ui/photo-image";
import {
  formatReviewedTimestamp,
  formatReviewFileSize,
  formatReviewTimePht,
} from "@/lib/photos/review-display";
import type { ReviewQueuePhotoItem } from "@/lib/photos/review-service";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import { formatDayHeading } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

export { ReviewStatusPill };
export type ReviewCardVariant = "studio" | "grid" | "mobile";

interface ReviewItemCardProps {
  item: ReviewQueuePhotoItem;
  variant: ReviewCardVariant;
  showStatusBadge?: boolean;
  isActive?: boolean;
  isSelected?: boolean;
  selectionMode?: boolean;
  isBusy: boolean;
  onActivate: () => void;
  onToggleSelect: () => void;
  onOpenPreview: () => void;
  onApprove: () => void;
  onOpenRejectSheet: () => void;
}

export function ReviewItemCard({
  item,
  variant,
  showStatusBadge = false,
  isActive = false,
  isSelected = false,
  selectionMode = false,
  isBusy,
  onActivate,
  onToggleSelect,
  onOpenPreview,
  onApprove,
  onOpenRejectSheet,
}: ReviewItemCardProps) {
  const timeLabel = formatReviewTimePht(item.captured_at);
  const sizeLabel = formatReviewFileSize(item.size_bytes);
  const reviewedStamp = formatReviewedTimestamp(item.reviewed_at);
  const showApprove = item.status !== "approved";
  const showReject = item.status !== "rejected";

  if (variant === "studio") {
    return (
      <article
        aria-current={isActive ? "true" : undefined}
        className={cn(
          "group relative flex items-center gap-3 rounded-xl border p-2.5 transition-[border-color,background-color] duration-150",
          isSelected
            ? "border-primary/60 bg-accent-soft/60"
            : isActive
              ? "border-primary/55 bg-accent-soft/45 ring-1 ring-primary/20"
              : "border-border bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/25",
        )}
      >
        {selectionMode ? (
          <ReviewSelectionCheck
            checked={isSelected}
            label={`Select photo by ${item.authorName}`}
            onToggle={onToggleSelect}
          />
        ) : null}

        <button
          type="button"
          onClick={selectionMode ? onToggleSelect : onActivate}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="relative aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-lg bg-subtle ring-1 ring-inset ring-black/6 dark:ring-white/10">
            <PhotoImage
              photoId={item.id}
              src={item.thumbUrl}
              alt={item.caption || `Upload by ${item.authorName}`}
              loading="lazy"
              decoding="async"
            />
            <span className="pointer-events-none absolute bottom-1 left-1 rounded bg-zinc-950/82 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-white tabular-nums">
              {timeLabel}
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <SettingsAvatar
                name={item.authorName}
                seed={item.user_id}
                avatarUrl={item.authorAvatarUrl}
                size="xs"
              />
              <span className="truncate text-[13px] font-semibold text-foreground">
                {item.authorName}
              </span>
              {showStatusBadge ? (
                <ReviewStatusPill status={item.status} compact />
              ) : null}
              <span className="ml-auto shrink-0 font-mono text-[10.5px] text-muted-foreground tabular-nums">
                {sizeLabel}
              </span>
            </div>

            <p className="line-clamp-1 text-xs text-muted-foreground">
              {item.caption || "No photo note"}
            </p>

            <div className="flex flex-wrap items-center gap-1.5">
              {item.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
              {item.tags.length > 2 ? (
                <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                  +{item.tags.length - 2}
                </span>
              ) : null}
              {item.review_note && item.status === "rejected" ? (
                <span className="line-clamp-1 text-[10.5px] text-destructive">
                  Note: {item.review_note}
                </span>
              ) : null}
            </div>
          </div>
        </button>

        {!selectionMode && (showApprove || showReject) ? (
          <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity duration-150 focus-within:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100">
            {showApprove ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={onApprove}
                title="Approve"
                aria-label={`Approve photo by ${item.authorName}`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-canvas text-status-success transition-colors hover:border-status-success/40 hover:bg-status-success/10 disabled:opacity-50"
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            ) : null}
            {showReject ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={onOpenRejectSheet}
                title="Reject"
                aria-label={`Reject photo by ${item.authorName}`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-canvas text-destructive transition-colors hover:border-destructive/40 hover:bg-destructive/10 disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
      </article>
    );
  }

  if (variant === "grid") {
    return (
      <article
        className={cn(
          "group relative overflow-hidden rounded-xl border bg-surface transition-[border-color,background-color] duration-150",
          isSelected
            ? "border-primary ring-1 ring-primary/35"
            : "border-border [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/25",
        )}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-subtle">
          <button
            type="button"
            onClick={selectionMode ? onToggleSelect : onOpenPreview}
            aria-label={
              selectionMode
                ? `Toggle selection for photo by ${item.authorName}`
                : `Inspect photo by ${item.authorName}`
            }
            className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <PhotoImage
              photoId={item.id}
              src={item.thumbUrl}
              alt={item.caption || `Upload by ${item.authorName}`}
              loading="lazy"
              decoding="async"
            />
          </button>

          <ReviewSelectionCheck
            checked={isSelected}
            label={`Select photo by ${item.authorName}`}
            onToggle={onToggleSelect}
            className={cn(
              "absolute top-2 left-2 shadow-sm transition-opacity duration-150",
              selectionMode || isSelected
                ? "opacity-100"
                : "opacity-0 focus-visible:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100",
            )}
          />

          {showStatusBadge ? (
            <span className="pointer-events-none absolute top-2 right-2 rounded-full bg-surface/92 shadow-sm backdrop-blur-sm">
              <ReviewStatusPill status={item.status} compact />
            </span>
          ) : null}

          <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-zinc-950/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white tabular-nums">
            {timeLabel}
          </span>

          {!selectionMode ? (
            <button
              type="button"
              onClick={onOpenPreview}
              aria-label={`Zoom photo by ${item.authorName}`}
              className="absolute right-1.5 bottom-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950/75 text-white opacity-0 transition-opacity duration-150 focus-visible:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
            >
              <ZoomIn className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="space-y-1 border-t border-border px-2.5 py-2">
          <div className="flex items-center gap-1.5">
            <SettingsAvatar
              name={item.authorName}
              seed={item.user_id}
              avatarUrl={item.authorAvatarUrl}
              size="xs"
            />
            <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground">
              {item.authorName}
            </span>
          </div>
          <p className="line-clamp-1 text-[11px] text-muted-foreground">
            {item.caption || "No photo note"}
          </p>
        </div>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "overflow-hidden rounded-2xl border bg-surface transition-[border-color] duration-150",
        isSelected ? "border-primary ring-1 ring-primary/30" : "border-border",
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-subtle">
        <button
          type="button"
          onClick={selectionMode ? onToggleSelect : onOpenPreview}
          aria-label={
            selectionMode
              ? `Toggle selection for photo by ${item.authorName}`
              : `Inspect photo by ${item.authorName}`
          }
          className="block h-full w-full text-left transition-opacity duration-150 active:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <PhotoImage
            photoId={item.id}
            src={item.thumbUrl}
            alt={item.caption || `Upload by ${item.authorName}`}
            loading="lazy"
            decoding="async"
          />
        </button>

        {selectionMode ? (
          <ReviewSelectionCheck
            checked={isSelected}
            label={`Select photo by ${item.authorName}`}
            onToggle={onToggleSelect}
            className="absolute top-2.5 left-2.5 h-6 w-6 shadow-sm"
          />
        ) : null}

        <span className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-zinc-950/82 px-2 py-0.5 font-mono text-[10.5px] font-medium text-white tabular-nums">
          {timeLabel} PHT
        </span>

        {!selectionMode ? (
          <span className="pointer-events-none absolute right-2 bottom-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-950/76 text-white">
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        ) : null}
      </div>

      <div className="space-y-2.5 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href={buildMemberProfileHref(item.user_id, { from: "review" })}
              aria-label={`View ${item.authorName}'s profile`}
              className="shrink-0 rounded-full"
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
                  href={buildMemberProfileHref(item.user_id, { from: "review" })}
                  className="truncate text-[13.5px] font-semibold text-foreground underline-offset-4 hover:underline"
                >
                  {item.authorName}
                </Link>
                <ReviewStatusPill status={item.status} />
              </div>
              <p className="flex flex-wrap items-center gap-x-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                <span>{formatDayHeading(item.log_date)}</span>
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
            aria-label={`Open ${formatDayHeading(item.log_date)} day view`}
            title="Open day view"
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground"
          >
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

        {item.reviewerName || reviewedStamp ? (
          <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
            {item.status === "rejected" ? "Rejected" : "Approved"}
            {item.reviewerName ? ` by ${item.reviewerName}` : ""}
            {reviewedStamp ? ` · ${reviewedStamp}` : ""}
          </p>
        ) : null}

        {item.review_note && item.status === "rejected" ? (
          <p className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            Rejection note: {item.review_note}
          </p>
        ) : null}
      </div>

      {!selectionMode && (showApprove || showReject) ? (
        <div
          className={cn(
            "grid divide-x divide-border border-t border-border",
            showApprove && showReject ? "grid-cols-2" : "grid-cols-1",
          )}
        >
          {showReject ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={onOpenRejectSheet}
              className="inline-flex h-11 items-center justify-center gap-1.5 text-[13px] font-semibold text-destructive transition-[background-color,opacity] duration-150 active:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-50"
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
              className="inline-flex h-11 items-center justify-center gap-1.5 bg-primary/[0.06] text-[13px] font-semibold text-primary transition-[background-color,opacity] duration-150 active:bg-primary/14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-50"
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
