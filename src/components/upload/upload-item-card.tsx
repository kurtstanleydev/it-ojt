"use client";

import {
  AlertCircle,
  Calendar,
  Check,
  Crop,
  Loader2,
  Plus,
  RotateCcw,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CaptureTimeSource } from "@/lib/media/exif";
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
  isBatchRunning?: boolean;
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

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(0)} KB`;
  }
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function UploadItemCard({
  item,
  presetTags,
  isBatchRunning = false,
  onUpdate,
  onEditImage,
  onRemove,
  onRetry,
}: UploadItemCardProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [customTag, setCustomTag] = useState("");
  const activePresets =
    presetTags && presetTags.length > 0 ? presetTags : OJT_TAG_PRESETS;
  const isBusy =
    item.status === "compressing" ||
    item.status === "uploading" ||
    item.status === "saving";
  const isLocked = isBusy || isBatchRunning || item.status === "uploaded";

  function toggleTag(tag: string) {
    if (isLocked) {
      return;
    }
    const exists = item.tags.some(
      (existing) => existing.toLowerCase() === tag.toLowerCase(),
    );
    if (exists) {
      onUpdate(item.id, {
        tags: item.tags.filter(
          (existing) => existing.toLowerCase() !== tag.toLowerCase(),
        ),
      });
      return;
    }
    if (item.tags.length >= 10) {
      return;
    }
    onUpdate(item.id, { tags: [...item.tags, tag] });
  }

  function addCustomTag() {
    if (isLocked) {
      return;
    }
    const cleaned = customTag.trim().replace(/,+$/, "");
    if (!cleaned || item.tags.length >= 10) {
      setCustomTag("");
      return;
    }
    if (
      !item.tags.some(
        (existing) => existing.toLowerCase() === cleaned.toLowerCase(),
      )
    ) {
      onUpdate(item.id, { tags: [...item.tags, cleaned.slice(0, 32)] });
    }
    setCustomTag("");
  }

  function handleCustomTagKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" && event.key !== ",") {
      return;
    }
    event.preventDefault();
    addCustomTag();
  }

  const customTags = item.tags.filter(
    (tag) =>
      !activePresets.some(
        (preset) => preset.toLowerCase() === tag.toLowerCase(),
      ),
  );

  if (item.status === "uploaded") {
    return (
      <article className="flex items-center gap-3 py-2.5">
        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-md border border-border bg-subtle">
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
              ? ` · ${formatBytes(item.compressedSizeBytes)}`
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
    <article className="py-3">
      <div className="flex items-start gap-3">
        {/* Compact Thumbnail (click to crop/adjust/replace) */}
        <button
          type="button"
          disabled={isLocked}
          onClick={() => onEditImage(item.id)}
          aria-label={`Edit or replace ${item.file.name}`}
          title="Edit or replace photo"
          className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-md border border-border bg-subtle transition-colors hover:border-foreground/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none sm:h-16 sm:w-16"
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
              <Crop className="h-4 w-4" />
            </span>
          ) : null}
        </button>

        {/* Inline Caption + Expandable Meta */}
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
              className="h-9 text-base sm:h-8 sm:text-[13px]"
            />

            <div className="flex shrink-0 items-center gap-1">
              {isBusy ? (
                <span className="inline-flex h-8 items-center gap-1.5 px-2 font-mono text-xs text-muted-foreground">
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin text-primary"
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">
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

              {!isLocked ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onEditImage(item.id)}
                  aria-label={`Edit or replace ${item.file.name}`}
                  title="Edit or replace photo"
                  className="h-9 w-9 text-muted-foreground hover:text-foreground sm:h-8 sm:w-8"
                >
                  <Crop className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              ) : null}

              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isBusy || isBatchRunning}
                onClick={() => onRemove(item.id)}
                aria-label={`Remove ${item.file.name}`}
                className="h-9 w-9 text-muted-foreground active:text-destructive sm:h-8 sm:w-8 [@media(hover:hover)_and_(pointer:fine)]:hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:gap-x-3 sm:gap-y-1">
            <button
              type="button"
              disabled={isLocked}
              aria-expanded={detailsOpen}
              onClick={() => setDetailsOpen((prev) => !prev)}
              className="inline-flex min-h-8 items-center gap-1 rounded-md bg-subtle/75 px-2 py-1 font-mono text-[11px] text-muted-foreground transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 tabular-nums sm:min-h-0 sm:bg-transparent sm:p-0 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              <Calendar className="h-3 w-3" aria-hidden="true" />
              <span>
                {item.logDate} · {item.timeValue}
              </span>
            </button>

            <button
              type="button"
              disabled={isLocked}
              aria-expanded={detailsOpen}
              onClick={() => setDetailsOpen((prev) => !prev)}
              className={cn(
                "inline-flex min-h-8 items-center gap-1 rounded-md bg-subtle/75 px-2 py-1 text-[11px] transition-colors duration-120 active:bg-subtle active:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:min-h-0 sm:bg-transparent sm:p-0 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                item.tags.length > 0 ? "font-medium text-foreground" : "text-muted-foreground",
              )}
            >
              <Tag className="h-3 w-3" aria-hidden="true" />
              <span className="max-w-[160px] truncate sm:max-w-none">
                {item.tags.length > 0 ? item.tags.join(", ") : "Add tags"}
              </span>
            </button>

            <span className="font-mono text-[11px] text-muted-foreground/80 tabular-nums">
              {formatBytes(item.file.size)}
              {item.compressedSizeBytes
                ? ` → ${formatBytes(item.compressedSizeBytes)}`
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

      {/* Full-Width Expandable Date/Time & Tag Controls */}
      {detailsOpen && !isLocked ? (
        <div className="mt-3 space-y-3 border-t border-border pt-3 sm:ml-[76px]">
          <div className="grid grid-cols-2 gap-2.5 sm:max-w-sm">
            <div className="min-w-0 space-y-1">
              <Label htmlFor={`date-${item.id}`}>Date</Label>
              <Input
                id={`date-${item.id}`}
                type="date"
                value={item.logDate}
                disabled={isLocked}
                onChange={(e) =>
                  onUpdate(item.id, {
                    logDate: e.target.value,
                    timeSource: "manual",
                  })
                }
                className="h-10 px-2.5 font-mono text-base tabular-nums sm:h-8 sm:text-xs"
              />
            </div>

            <div className="min-w-0 space-y-1">
              <Label htmlFor={`time-${item.id}`}>Time (PHT)</Label>
              <Input
                id={`time-${item.id}`}
                type="time"
                value={item.timeValue}
                disabled={isLocked}
                onChange={(e) =>
                  onUpdate(item.id, {
                    timeValue: e.target.value,
                    timeSource: "manual",
                  })
                }
                className="h-10 px-2.5 font-mono text-base tabular-nums sm:h-8 sm:text-xs"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {activePresets.map((preset) => {
                const selected = item.tags.some(
                  (tag) => tag.toLowerCase() === preset.toLowerCase(),
                );
                return (
                  <button
                    key={preset}
                    type="button"
                    disabled={isLocked}
                    aria-pressed={selected}
                    onClick={() => toggleTag(preset)}
                    className={cn(
                      "inline-flex h-9 items-center rounded-md border px-2.5 text-xs font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:h-7 sm:px-2",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-canvas text-muted-foreground active:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                    )}
                  >
                    {preset}
                  </button>
                );
              })}

              {customTags.map((custom) => (
                <button
                  key={custom}
                  type="button"
                  disabled={isLocked}
                  onClick={() => toggleTag(custom)}
                  aria-label={`Remove tag ${custom}`}
                  className="inline-flex h-9 max-w-full items-center gap-1 rounded-md border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:px-2"
                >
                  <span className="min-w-0 truncate">{custom}</span>
                  <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 sm:max-w-xs">
              <Input
                type="text"
                value={customTag}
                onChange={(e) => setCustomTag(e.target.value)}
                onKeyDown={handleCustomTagKeyDown}
                placeholder="Custom tag…"
                className="h-9 text-base sm:h-8 sm:text-xs"
                aria-label="Add custom tag"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={customTag.trim().length === 0}
                onClick={addCustomTag}
                className="h-9 shrink-0 sm:h-8"
                aria-label="Add tag"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
}
