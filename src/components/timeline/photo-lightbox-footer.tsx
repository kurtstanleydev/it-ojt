"use client";

import {
  ChevronLeft,
  ChevronRight,
  Download,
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
  canDownload: boolean;
  confirmingDelete: boolean;
  isMutating: boolean;
  onStep: (delta: -1 | 1) => void;
  onDownload: () => void;
  onEdit: () => void;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}

export function PhotoLightboxFooter({
  photo,
  activeIndex,
  totalPhotos,
  isOwner,
  canDownload,
  confirmingDelete,
  isMutating,
  onStep,
  onDownload,
  onEdit,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: PhotoLightboxFooterProps) {
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <p className="[overflow-wrap:anywhere] text-sm text-zinc-100 sm:text-foreground">
            {photo.caption || (
              <span className="text-zinc-400 sm:text-muted-foreground">
                No caption
              </span>
            )}
          </p>
          {photo.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {photo.tags.map((item) => (
                <span
                  key={item}
                  className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 text-xs font-medium text-zinc-200 sm:border-border sm:bg-secondary sm:text-muted-foreground"
                >
                  {item}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* Desktop Owner Actions */}
        {isOwner ? (
          <div className="hidden shrink-0 flex-wrap items-center gap-2 sm:flex">
            {confirmingDelete ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onCancelDelete}
                  disabled={isMutating}
                  className="min-h-9"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={onConfirmDelete}
                  disabled={isMutating}
                  className="min-h-9"
                >
                  {isMutating ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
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
                  className="min-h-9"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onRequestDelete}
                  className="min-h-9 text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </Button>
              </>
            )}
          </div>
        ) : null}
      </div>

      {/* Mobile Thumb-Zone Action Bar */}
      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3 sm:hidden">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={activeIndex === null || activeIndex <= 0}
            onClick={() => onStep(-1)}
            aria-label="Previous photo"
            className="pressable inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 disabled:opacity-35"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={activeIndex === null || activeIndex >= totalPhotos - 1}
            onClick={() => onStep(1)}
            aria-label="Next photo"
            className="pressable inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 disabled:opacity-35"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {confirmingDelete && isOwner ? (
            <>
              <button
                type="button"
                onClick={onCancelDelete}
                disabled={isMutating}
                className="pressable inline-flex h-11 items-center rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirmDelete}
                disabled={isMutating}
                className="pressable inline-flex h-11 items-center gap-1.5 rounded-xl bg-destructive px-3 text-xs font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                {isMutating ? (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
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
                  className="pressable inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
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
                    className="pressable inline-flex h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 text-xs font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={onRequestDelete}
                    aria-label="Delete photo"
                    className="pressable inline-flex h-11 w-11 items-center justify-center rounded-xl border border-red-400/35 bg-red-500/15 text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </>
          )}
        </div>
      </div>
    </>
  );
}
