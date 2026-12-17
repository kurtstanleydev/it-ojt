"use client";

import {
  AlertCircle,
  Calendar,
  Check,
  Crop,
  Loader2,
  RotateCcw,
  Tag,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  formatUploadBytes,
  UploadItemMetaFields,
} from "@/components/upload/upload-item-meta-fields";
import { getItemDateGate } from "@/components/upload/upload-queue-helpers";
import type { CompressedPhotoVariants } from "@/lib/media/compress-webp";
import type { CaptureTimeSource } from "@/lib/media/exif";
import { isPreOjtDate } from "@/lib/time";
import { cn } from "@/lib/utils";

export const OJT_TAG_PRESETS = [
  "Networking",
  "Hardware",
  "Development",
  "Support",
  "Meeting",
  "Documentation",
] as const;

export type UploadItemStatus =
  | "ready"
  | "compressing"
  | "uploading"
  | "saving"
  | "uploaded"
  | "error";

export interface UploadQueueItem {
  id: string;
  file: File;
  precompressedVariants?: CompressedPhotoVariants | null;
  previewUrl: string | null;
  logDate: string;
  timeValue: string;
  timeSource: CaptureTimeSource | "manual";
  caption: string;
  tags: string[];
  status: UploadItemStatus;
  errorMessage: string | null;
  compressedSizeBytes: number | null;
}

interface UploadItemCardProps {
  item: UploadQueueItem;
  presetTags?: readonly string[];
  todayManila?: string;
  ojtStartDate?: string | null;
  isBatchRunning?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
  onUpdate: (
    id: string,
    patch: Partial<
      Pick<
        UploadQueueItem,
        "logDate" | "timeValue" | "timeSource" | "caption" | "tags"
      >
    >,
  ) => void;
  onEditImage: (id: string) => void;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
}

export function UploadItemCard({
  item,
  presetTags,
  todayManila,
  ojtStartDate = null,
  isBatchRunning = false,
  selected = false,
  onToggleSelect,
  onUpdate,
  onEditImage,
  onRemove,
  onRetry,
}: UploadItemCardProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const isBusy =
    item.status === "compressing" ||
    item.status === "uploading" ||
    item.status === "saving";
  const isLocked = isBusy || isBatchRunning || item.status === "uploaded";
  const dateGate = getItemDateGate(item);
  const isPreOjt = dateGate.ok && item.status !== "uploaded" && isPreOjtDate(item.logDate, ojtStartDate);
  const needsDateCheck = dateGate.ok && item.timeSource === "now" && item.status !== "uploaded";

  if (item.status === "uploaded") {
    return (
      <article className="flex items-center gap-3 py-2.5">
        <div className="aspect-[4/3] w-14 shrink-0 overflow-hidden rounded-md border border-border bg-subtle">
          {item.previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.previewUrl}
              alt={item.caption || item.file.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-muted-foreground">
              WebP
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-foreground">
            {item.caption || item.file.name}
          </p>
          <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-1 font-sans font-medium text-status-success">
              <Check className="h-3 w-3" aria-hidden="true" />
              Saved
            </span>{" "}
            · {item.logDate} {item.timeValue}
            {item.compressedSizeBytes
              ? ` · ${formatUploadBytes(item.compressedSizeBytes)}`
              : ""}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isBatchRunning}
          onClick={() => onRemove(item.id)}
          aria-label={`Remove ${item.file.name}`}
          className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "rounded-lg px-2 py-2.5 transition-colors",
        selected && "bg-accent-soft/45",
      )}
    >
      <div className="flex items-start gap-3">
        {/* Multi-select checkbox */}
        {onToggleSelect ? (
          <button
            type="button"
            role="checkbox"
            aria-checked={selected}
            aria-label={`Select ${item.file.name}`}
            disabled={isLocked}
            onClick={() => onToggleSelect(item.id)}
            className={cn(
              "mt-4 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40",
              selected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-canvas hover:border-foreground/40",
            )}
          >
            {selected ? (
              <Check className="h-3 w-3" strokeWidth={2.75} aria-hidden="true" />
            ) : null}
          </button>
        ) : null}

        {/* 4:3 Thumbnail */}
        <button
          type="button"
          disabled={isLocked}
          onClick={() => onEditImage(item.id)}
          aria-label={`Edit or replace ${item.file.name}`}
          title="Crop or replace photo"
          className="group relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-md border border-border bg-subtle transition-colors hover:border-foreground/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
        >
          {item.previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.previewUrl}
              alt={item.caption || item.file.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center px-1 text-center text-[10px] text-muted-foreground">
              No preview
            </div>
          )}
          {!isLocked ? (
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition-opacity duration-120 group-hover:opacity-100"
            >
              <Crop className="h-3.5 w-3.5" />
            </span>
          ) : null}
        </button>

        {/* Inline Caption + Compact Metadata Row */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center gap-2">
            <Label htmlFor={`caption-${item.id}`} className="sr-only">
              Photo note
            </Label>
            <Input
              id={`caption-${item.id}`}
              type="text"
              maxLength={1000}
              disabled={isLocked}
              value={item.caption}
              onChange={(e) => onUpdate(item.id, { caption: e.target.value })}
              placeholder="Note what you did in this photo (optional)"
              className="h-8 text-[13px]"
            />

            <div className="flex shrink-0 items-center gap-1">
              {isBusy ? (
                <span className="inline-flex h-8 items-center gap-1.5 px-2 font-mono text-xs text-muted-foreground">
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    {item.status === "compressing"
                      ? "Sizing"
                      : item.status === "uploading"
                        ? "Uploading"
                        : "Saving"}
                  </span>
                </span>
              ) : null}

              {item.status === "error" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onRetry(item.id)}
                  className="h-8"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry
                </Button>
              ) : null}

              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isBusy || isBatchRunning}
                onClick={() => onRemove(item.id)}
                aria-label={`Remove ${item.file.name}`}
                className="h-8 w-8 text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <button
              type="button"
              disabled={isLocked}
              aria-expanded={detailsOpen}
              onClick={() => setDetailsOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 tabular-nums [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              <Calendar className="h-3 w-3" aria-hidden="true" />
              <span>
                {item.logDate} · {item.timeValue}
              </span>
            </button>

            {!dateGate.ok ? (
              <span className="rounded bg-destructive/15 px-1.5 py-0.5 text-[10px] font-medium text-destructive">
                {dateGate.code === "future" ? "Future date" : "Invalid date"}
              </span>
            ) : isPreOjt ? (
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                Pre-OJT
              </span>
            ) : needsDateCheck ? (
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                Check date
              </span>
            ) : null}

            <button
              type="button"
              disabled={isLocked}
              aria-expanded={detailsOpen}
              onClick={() => setDetailsOpen((prev) => !prev)}
              className={cn(
                "inline-flex items-center gap-1 text-[11px] transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                item.tags.length > 0
                  ? "font-medium text-foreground"
                  : "text-muted-foreground",
              )}
            >
              <Tag className="h-3 w-3" aria-hidden="true" />
              <span>
                {item.tags.length > 0 ? item.tags.join(", ") : "Add tags"}
              </span>
            </button>

            <span className="font-mono text-[11px] text-muted-foreground/80 tabular-nums">
              {formatUploadBytes(item.file.size)}
              {item.compressedSizeBytes
                ? ` → ${formatUploadBytes(item.compressedSizeBytes)}`
                : ""}
            </span>
          </div>

          {item.errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-1.5 text-xs text-destructive"
            >
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{item.errorMessage}</span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Expandable Date/Time & Tag Controls */}
      {detailsOpen && !isLocked ? (
        <div className="mt-3 ml-[108px] space-y-3 border-t border-border pt-3">
          <UploadItemMetaFields
            itemId={item.id}
            idPrefix="card"
            logDate={item.logDate}
            timeValue={item.timeValue}
            tags={item.tags}
            presetTags={presetTags}
            todayManila={todayManila}
            disabled={isLocked}
            variant="card"
            onUpdate={onUpdate}
          />
        </div>
      ) : null}
    </article>
  );
}
