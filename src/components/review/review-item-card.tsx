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
import { Input } from "@/components/ui/input";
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
  isRejectFormOpen: boolean;
  rejectNote: string;
  onRejectNoteChange: (note: string) => void;
  onOpenPreview: () => void;
  onApprove: () => void;
  onOpenRejectForm: () => void;
  onCancelReject: () => void;
  onConfirmReject: () => void;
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
  isRejectFormOpen,
  rejectNote,
  onRejectNoteChange,
  onOpenPreview,
  onApprove,
  onOpenRejectForm,
  onCancelReject,
  onConfirmReject,
}: ReviewItemCardProps) {
  const { timeHHmm } = toManilaDateParts(item.captured_at);
  const timeLabel = `${timeHHmm.slice(0, 2)}:${timeHHmm.slice(2, 4)}`;
  const showApprove = item.status !== "approved";
  const showReject = item.status !== "rejected";

  return (
    <article className="flex flex-col gap-3.5 rounded-xl border border-border bg-surface p-3.5 sm:flex-row sm:items-start sm:p-4">
      <button
        type="button"
        onClick={onOpenPreview}
        aria-label={`Inspect photo by ${item.authorName}`}
        className="group relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-subtle text-left ring-1 ring-inset ring-black/6 transition-[transform,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:ring-white/10 sm:w-52 sm:shrink-0"
      >
        <PhotoImage
          src={item.thumbUrl}
          alt={item.caption || `Upload by ${item.authorName}`}
          loading="lazy"
          decoding="async"
        />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-zinc-950/78 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white tabular-nums">
          {timeLabel} PHT
        </span>
        <span className="pointer-events-none absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950/70 text-white opacity-0 transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100">
          <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </button>

      <div className="min-w-0 flex-1 space-y-2.5">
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
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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

        {isRejectFormOpen ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onConfirmReject();
            }}
            className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center"
          >
            <Input
              type="text"
              maxLength={400}
              value={rejectNote}
              onChange={(e) => onRejectNoteChange(e.target.value)}
              placeholder="Optional note for the intern (e.g. blurry, wrong date)…"
              className="h-9 flex-1 text-base sm:h-8 sm:text-xs"
              autoFocus
            />
            <div className="grid grid-cols-2 gap-1.5 sm:flex sm:items-center">
              <Button
                type="submit"
                variant="destructive"
                size="sm"
                disabled={isBusy}
                className="h-9 sm:h-8"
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
                onClick={onCancelReject}
                className="h-9 sm:h-8"
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div
            className={cn(
              "grid gap-2 pt-1 sm:flex sm:flex-wrap sm:items-center",
              showApprove && showReject ? "grid-cols-2" : "grid-cols-1",
            )}
          >
            {showApprove ? (
              <Button
                type="button"
                size="sm"
                disabled={isBusy}
                onClick={onApprove}
                className="h-9 sm:h-8"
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
                onClick={onOpenRejectForm}
                className="h-9 text-destructive hover:border-destructive/40 hover:text-destructive sm:h-8"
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
}
