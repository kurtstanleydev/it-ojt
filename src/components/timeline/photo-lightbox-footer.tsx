"use client";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  Flag,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TimelinePhotoItem } from "@/lib/timeline/grouping";

interface PhotoLightboxFooterProps {
  photo: TimelinePhotoItem;
  activeIndex: number | null;
  totalPhotos: number;
  isOwner: boolean;
  canRequestRevision?: boolean;
  canDownload: boolean;
  confirmingDelete: boolean;
  isMutating: boolean;
  onStep: (delta: -1 | 1) => void;
  onDownload: () => void;
  onEdit: () => void;
  onRequestRevision?: () => void;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}

export function PhotoLightboxFooter({
  photo,
  activeIndex,
  totalPhotos,
  isOwner,
  canRequestRevision = false,
  canDownload,
  confirmingDelete,
  isMutating,
  onStep,
  onDownload,
  onEdit,
  onRequestRevision,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: PhotoLightboxFooterProps) {
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          {photo.status === "pending" ? (
            <p className="font-mono text-[11px] font-medium text-amber-300 sm:text-amber-600 dark:sm:text-amber-400">
              Pending admin approval
            </p>
          ) : photo.status === "rejected" ? (
            <p className="text-xs font-medium text-red-300 sm:text-destructive">
              Needs edits{photo.review_note ? ` — ${photo.review_note}` : ""}
            </p>
          ) : null}
          <p className="[overflow-wrap:anywhere] text-[13px] text-zinc-100 sm:text-foreground">
            {photo.caption || (
              <span className="text-zinc-400 sm:text-muted-foreground">
                No photo note
              </span>
            )}
          </p>
          {photo.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {photo.tags.map((item) => (
                <span
                  key={item}
                  className="rounded-sm border border-white/15 bg-white/10 px-1.5 py-0.5 text-[11px] font-medium text-zinc-200 sm:border-border sm:bg-subtle sm:text-muted-foreground"
                >
                  {item}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* Desktop Owner Actions */}
        {isOwner ? (
          <div className="hidden shrink-0 flex-wrap items-center gap-1.5 sm:flex">
            {confirmingDelete ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onCancelDelete}
                  disabled={isMutating}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={onConfirmDelete}
                  disabled={isMutating}
                >
                  {isMutating ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Delete photo
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onEdit}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  {photo.status === "rejected" ? "Edit & resubmit" : "Edit"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onRequestDelete}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </Button>
              </>
            )}
          </div>
        ) : canRequestRevision && onRequestRevision ? (
          <div className="hidden shrink-0 items-center sm:flex">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRequestRevision}
              className="border-amber-500/35 text-amber-700 hover:bg-amber-500/10 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              {photo.status === "rejected" ? "Update revision note" : "Request revision"}
            </Button>
          </div>
        ) : null}
      </div>

      {/* Mobile Thumb-Zone Action Bar */}
      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3 sm:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={activeIndex === null || activeIndex <= 0}
            onClick={() => onStep(-1)}
            aria-label="Previous photo"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition-colors duration-120 active:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 disabled:opacity-30"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={activeIndex === null || activeIndex >= totalPhotos - 1}
            onClick={() => onStep(1)}
            aria-label="Next photo"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition-colors duration-120 active:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 disabled:opacity-30"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {confirmingDelete && isOwner ? (
            <>
              <button
                type="button"
                onClick={onCancelDelete}
                disabled={isMutating}
                className="inline-flex h-11 items-center rounded-lg border border-white/20 bg-white/10 px-3.5 text-xs font-medium text-white transition-colors duration-120 active:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirmDelete}
                disabled={isMutating}
                className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-destructive px-3.5 text-xs font-semibold text-white transition-opacity duration-120 active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                {isMutating ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Confirm
              </button>
            </>
          ) : (
            <>
              {canDownload ? (
                <button
                  type="button"
                  onClick={onDownload}
                  aria-label="Download photo"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition-colors duration-120 active:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
              {isOwner ? (
                <>
                  <button
                    type="button"
                    onClick={onEdit}
                    aria-label="Edit photo"
                    className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3.5 text-xs font-medium text-white transition-colors duration-120 active:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    {photo.status === "rejected" ? "Resubmit" : "Edit"}
                  </button>
                  <button
                    type="button"
                    onClick={onRequestDelete}
                    aria-label="Delete photo"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-red-400/35 bg-red-500/15 text-red-300 transition-colors duration-120 active:bg-red-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              ) : canRequestRevision && onRequestRevision ? (
                <button
                  type="button"
                  onClick={onRequestRevision}
                  aria-label="Request revision"
                  className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3.5 text-xs font-medium text-amber-200 transition-colors duration-120 active:bg-amber-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  Revise
                </button>
              ) : null}
            </>
          )}
        </div>
      </div>
    </>
  );
}
