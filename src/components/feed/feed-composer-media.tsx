"use client";

import { Plus, X } from "lucide-react";
import { MAX_FEED_MEDIA_PER_POST } from "@/lib/media/media-constants";

export interface DraftMediaItem {
  id: string;
  file: File;
  previewUrl: string | null;
}

interface FeedComposerMediaStripProps {
  items: readonly DraftMediaItem[];
  canAddMore: boolean;
  isPosting: boolean;
  onRemove: (id: string) => void;
  onAddMore: () => void;
}

export function FeedComposerMediaStrip({
  items,
  canAddMore,
  isPosting,
  onRemove,
  onAddMore,
}: FeedComposerMediaStripProps) {
  if (items.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <div
          key={item.id}
          className="relative h-18 w-18 overflow-hidden rounded-lg bg-subtle ring-1 ring-inset ring-black/8 dark:ring-white/10 sm:h-22 sm:w-22"
        >
          {item.previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.previewUrl}
              alt={item.file.name}
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center px-1.5 text-center font-mono text-[10px] text-muted-foreground">
              {item.file.name}
            </div>
          )}
          <button
            type="button"
            disabled={isPosting}
            onClick={() => onRemove(item.id)}
            aria-label={`Remove ${item.file.name}`}
            className="absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-950/75 text-white transition-transform duration-150 active:scale-90"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      ))}
      {canAddMore ? (
        <button
          type="button"
          onClick={onAddMore}
          aria-label="Add more photos"
          className="flex h-18 w-18 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground active:scale-[0.97] sm:h-22 sm:w-22"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span className="font-mono text-[10px] tabular-nums">
            {items.length}/{MAX_FEED_MEDIA_PER_POST}
          </span>
        </button>
      ) : null}
    </div>
  );
}
