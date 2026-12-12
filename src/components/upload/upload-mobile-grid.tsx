"use client";

import {
  AlertCircle,
  Check,
  FileText,
  Loader2,
  Plus,
  Tag,
  X,
} from "lucide-react";
import type { UploadQueueItem } from "@/components/upload/upload-item-card";
import { cn } from "@/lib/utils";

interface UploadMobileGridProps {
  items: UploadQueueItem[];
  isBatchRunning: boolean;
  onSelectItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onAddMore: () => void;
}

export function UploadMobileGrid({
  items,
  isBatchRunning,
  onSelectItem,
  onRemoveItem,
  onAddMore,
}: UploadMobileGridProps) {
  return (
    <div className="grid grid-cols-3 gap-2 md:hidden">
      {items.map((item, idx) => {
        const isBusy =
          item.status === "compressing" ||
          item.status === "uploading" ||
          item.status === "saving";
        const isUploaded = item.status === "uploaded";
        const isError = item.status === "error";
        const hasCaption = item.caption.trim().length > 0;
        const tagCount = item.tags.length;

        return (
          <div
            key={item.id}
            className={cn(
              "relative aspect-square overflow-hidden rounded-xl bg-subtle ring-1 ring-inset transition-[box-shadow,border-color] duration-150",
              isError
                ? "ring-2 ring-destructive"
                : isUploaded
                  ? "ring-2 ring-status-success/60"
                  : "ring-black/8 dark:ring-white/10",
            )}
          >
            <button
              type="button"
              onClick={() => onSelectItem(item.id)}
              aria-label={`Edit photo ${idx + 1}${item.caption ? `: ${item.caption}` : ""}`}
              className="block h-full w-full text-left transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              {item.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.previewUrl}
                  alt={item.caption || item.file.name}
                  loading="lazy"
                  decoding="async"
                  className={cn(
                    "h-full w-full object-cover",
                    isBusy && "brightness-75",
                  )}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center px-2 text-center font-mono text-[10px] text-muted-foreground">
                  No preview
                </div>
              )}

              {/* Active progress overlay */}
              {isBusy ? (
                <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 bg-zinc-950/55 text-white backdrop-blur-[1px]">
                  <Loader2
                    className="h-5 w-5 animate-spin text-white"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[10px] font-medium">
                    {item.status === "compressing"
                      ? "Sizing"
                      : item.status === "uploading"
                        ? "Uploading"
                        : "Saving"}
                  </span>
                </span>
              ) : null}

              {/* Corner status ring badge (top-right) */}
              {isUploaded ? (
                <span
                  aria-label="Uploaded"
                  className="pointer-events-none absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-status-success text-white shadow-sm ring-2 ring-canvas"
                >
                  <Check className="h-3 w-3" strokeWidth={2.75} aria-hidden="true" />
                </span>
              ) : isError ? (
                <span
                  aria-label="Upload failed"
                  className="pointer-events-none absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-white shadow-sm ring-2 ring-canvas"
                >
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                </span>
              ) : null}

              {/* Bottom bar: time + note/tag metadata indicators */}
              {!isBusy ? (
                <div className="pointer-events-none absolute inset-x-1 bottom-1 flex items-center justify-between gap-1">
                  <span className="rounded bg-zinc-950/72 px-1.5 py-0.5 font-mono text-[9.5px] font-medium leading-none text-white tabular-nums">
                    {item.timeValue}
                  </span>

                  {hasCaption || tagCount > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded bg-zinc-950/72 px-1.5 py-0.5 font-mono text-[9.5px] font-medium leading-none text-white tabular-nums">
                      {hasCaption ? (
                        <FileText className="h-2.5 w-2.5" aria-hidden="true" />
                      ) : null}
                      {tagCount > 0 ? (
                        <span className="inline-flex items-center gap-0.5">
                          <Tag className="h-2.5 w-2.5" aria-hidden="true" />
                          {tagCount}
                        </span>
                      ) : null}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </button>

            {/* Quick remove button (top-left) */}
            {!isBusy && !isBatchRunning ? (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onRemoveItem(item.id);
                }}
                aria-label={`Remove ${item.file.name}`}
                className="absolute top-1.5 left-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950/70 text-white transition-transform duration-150 ease-[var(--ease-out)] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        );
      })}

      {/* Inline + Add tile */}
      {!isBatchRunning ? (
        <button
          type="button"
          onClick={onAddMore}
          aria-label="Add more photos"
          className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border bg-subtle/35 text-muted-foreground transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          <span className="text-[11px] font-medium">Add</span>
        </button>
      ) : null}
    </div>
  );
}
