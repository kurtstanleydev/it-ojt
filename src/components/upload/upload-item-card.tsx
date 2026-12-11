"use client";

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  RotateCcw,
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

function sourceBadgeLabel(source: UploadQueueItem["timeSource"]): string {
  switch (source) {
    case "exif":
      return "Camera";
    case "file":
      return "File";
    case "manual":
      return "Edited";
    default:
      return "Now";
  }
}

export function UploadItemCard({
  item,
  presetTags,
  isBatchRunning = false,
  onUpdate,
  onRemove,
  onRetry,
}: UploadItemCardProps) {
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
      <article className="surface-card flex items-center gap-3 border-status-success/35 p-3 transition-colors duration-150 sm:p-3.5">
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border/80 bg-subtle">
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
            <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
              WebP
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 truncate text-sm font-medium text-foreground">
              {item.caption || item.file.name}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={isBatchRunning}
              onClick={() => onRemove(item.id)}
              aria-label={`Remove ${item.file.name}`}
              className="-my-2 -mr-1.5 h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive active:scale-[0.97] md:my-0 md:mr-0 md:h-9 md:w-9"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md border border-status-success/30 bg-status-success/10 px-1.5 text-[11px] font-medium text-status-success">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Saved
            </span>
            <span className="whitespace-nowrap font-mono text-[11px] text-muted-foreground tabular-nums">
              {item.logDate.slice(5)} · {item.timeValue}
              {item.compressedSizeBytes
                ? ` · ${formatBytes(item.compressedSizeBytes)}`
                : ""}
            </span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "surface-card p-3.5 transition-colors duration-150 sm:p-4",
        item.status === "error" ? "border-destructive/45" : undefined,
      )}
    >
      <div className="flex flex-col gap-3.5 sm:flex-row">
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl border border-border/80 bg-subtle sm:aspect-auto sm:h-28 sm:w-28">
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
            <div className="flex h-full w-full items-center justify-center px-2 text-center text-xs text-muted-foreground">
              No preview
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {item.file.name}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <span className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-foreground">
                  {sourceBadgeLabel(item.timeSource)}
                </span>
                <span className="font-mono tabular-nums">
                  {formatBytes(item.file.size)}
                  {item.compressedSizeBytes
                    ? ` → ${formatBytes(item.compressedSizeBytes)}`
                    : ""}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {isBusy ? (
                <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-secondary px-2 text-xs font-medium text-foreground">
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin text-primary"
                    aria-hidden="true"
                  />
                  {item.status === "compressing"
                    ? "Optimizing"
                    : item.status === "uploading"
                      ? "Uploading"
                      : "Saving"}
                </span>
              ) : null}

              {item.status === "error" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onRetry(item.id)}
                  className="min-h-11 active:scale-[0.97] sm:min-h-9"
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
                className="h-11 w-11 text-muted-foreground hover:text-destructive active:scale-[0.97] sm:h-9 sm:w-9"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          {item.errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
            >
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{item.errorMessage}</span>
            </div>
          ) : null}

          <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-2 sm:grid-cols-2 sm:gap-2.5">
            <div className="min-w-0 space-y-1">
              <Label
                htmlFor={`date-${item.id}`}
                className="text-xs text-muted-foreground"
              >
                Date
              </Label>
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
                className="h-11 px-2.5 text-base tabular-nums sm:h-9 sm:px-3 sm:font-mono sm:text-xs"
              />
            </div>

            <div className="min-w-0 space-y-1">
              <Label
                htmlFor={`time-${item.id}`}
                className="text-xs text-muted-foreground"
              >
                Time (PHT)
              </Label>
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
                className="h-11 px-2.5 text-base tabular-nums sm:h-9 sm:px-3 sm:font-mono sm:text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor={`caption-${item.id}`} className="sr-only">
              Caption
            </Label>
            <Input
              id={`caption-${item.id}`}
              type="text"
              maxLength={500}
              disabled={isLocked}
              value={item.caption}
              onChange={(e) => onUpdate(item.id, { caption: e.target.value })}
              placeholder="Caption (optional)"
              className="h-11 text-base sm:h-9 sm:text-sm"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="-mt-1 flex flex-wrap gap-x-1.5 gap-y-0">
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
                    className="group inline-flex min-h-11 items-center py-1.5 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 sm:min-h-8 sm:py-0"
                  >
                    <span
                      className={cn(
                        "inline-flex h-8 items-center rounded-lg border px-2.5 text-xs font-medium transition-[transform,color,background-color,border-color] duration-150 group-active:scale-[0.97] group-focus-visible:ring-2 group-focus-visible:ring-ring",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-subtle text-muted-foreground group-hover:text-foreground",
                      )}
                    >
                      {preset}
                    </span>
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
                  className="group inline-flex min-h-11 max-w-full items-center py-1.5 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 sm:min-h-8 sm:py-0"
                >
                  <span className="inline-flex h-8 max-w-full items-center gap-1 rounded-lg border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-[transform,opacity] duration-150 group-active:scale-[0.97] group-focus-visible:ring-2 group-focus-visible:ring-ring">
                    <span className="min-w-0 truncate">{custom}</span>
                    <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>

            {!isLocked ? (
              <div className="flex items-center gap-1.5">
                <Input
                  type="text"
                  value={customTag}
                  onChange={(e) => setCustomTag(e.target.value)}
                  onKeyDown={handleCustomTagKeyDown}
                  placeholder="Custom tag…"
                  className="h-11 text-base sm:h-8 sm:text-xs"
                  aria-label="Add custom tag"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={customTag.trim().length === 0}
                  onClick={addCustomTag}
                  className="h-11 shrink-0 px-3 sm:h-8"
                  aria-label="Add tag"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
