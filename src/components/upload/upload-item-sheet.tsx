"use client";

import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crop,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MobileSheet } from "@/components/ui/mobile-sheet";
import {
  OJT_TAG_PRESETS,
  type UploadQueueItem,
} from "@/components/upload/upload-item-card";
import { cn } from "@/lib/utils";

interface UploadItemSheetProps {
  item: UploadQueueItem | null;
  itemIndex: number;
  totalCount: number;
  actionableCount: number;
  presetTags?: readonly string[];
  isBatchRunning: boolean;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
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
  onCopyNoteToAll: (caption: string) => void;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function UploadItemSheet({
  item,
  itemIndex,
  totalCount,
  actionableCount,
  presetTags,
  isBatchRunning,
  onClose,
  onNavigate,
  onUpdate,
  onEditImage,
  onCopyNoteToAll,
  onRemove,
  onRetry,
}: UploadItemSheetProps) {
  const [customTagState, setCustomTagState] = useState<{
    forId: string | null;
    value: string;
  }>({ forId: null, value: "" });
  const [copiedForId, setCopiedForId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const currentId = item?.id ?? null;
  const customTag = customTagState.forId === currentId ? customTagState.value : "";
  const copiedNote = currentId !== null && copiedForId === currentId;

  function setCustomTag(value: string) {
    setCustomTagState({ forId: currentId, value });
  }

  const activePresets =
    presetTags && presetTags.length > 0 ? presetTags : OJT_TAG_PRESETS;
  const isBusy =
    item?.status === "compressing" ||
    item?.status === "uploading" ||
    item?.status === "saving";
  const isLocked =
    !item || isBusy || isBatchRunning || item.status === "uploaded";

  function toggleTag(tag: string) {
    if (!item || isLocked) return;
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
    if (item.tags.length >= 10) return;
    onUpdate(item.id, { tags: [...item.tags, tag] });
  }

  function addCustomTag() {
    if (!item || isLocked) return;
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
    if (event.key !== "Enter" && event.key !== ",") return;
    event.preventDefault();
    addCustomTag();
  }

  function handleCopyAll() {
    if (!item || !item.caption.trim()) return;
    onCopyNoteToAll(item.caption.trim());
    setCopiedForId(item.id);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedForId(null), 1600);
  }

  const customTags = item
    ? item.tags.filter(
        (tag) =>
          !activePresets.some(
            (preset) => preset.toLowerCase() === tag.toLowerCase(),
          ),
      )
    : [];

  const canGoPrev = itemIndex > 0;
  const canGoNext = itemIndex >= 0 && itemIndex < totalCount - 1;

  const sizeLabel = item
    ? item.compressedSizeBytes
      ? `${formatBytes(item.file.size)} → ${formatBytes(item.compressedSizeBytes)}`
      : formatBytes(item.file.size)
    : "";

  return (
    <MobileSheet
      open={Boolean(item)}
      onClose={onClose}
      title={item ? `Photo ${itemIndex + 1} of ${totalCount}` : "Photo details"}
      subtitle={
        item ? `${item.logDate} · ${item.timeValue} PHT · ${sizeLabel}` : undefined
      }
      headerAction={
        totalCount > 1 ? (
          <div className="mr-1 inline-flex items-center rounded-full border border-border bg-subtle/60 p-0.5">
            <button
              type="button"
              disabled={!canGoPrev}
              onClick={() => onNavigate(itemIndex - 1)}
              aria-label="Previous photo"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-foreground transition-colors active:bg-subtle disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!canGoNext}
              onClick={() => onNavigate(itemIndex + 1)}
              aria-label="Next photo"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-foreground transition-colors active:bg-subtle disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null
      }
      footer={
        item ? (
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isBusy || isBatchRunning}
              onClick={() => {
                onRemove(item.id);
              }}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </Button>

            <div className="flex items-center gap-2">
              {canGoNext ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onNavigate(itemIndex + 1)}
                >
                  Next photo
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              ) : (
                <Button type="button" size="sm" onClick={onClose}>
                  Done
                </Button>
              )}
            </div>
          </div>
        ) : null
      }
    >
      {item ? (
        <div className="space-y-4">
          {/* Compact 16:10 visual header */}
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-subtle ring-1 ring-inset ring-black/6 dark:ring-white/10">
            {item.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.previewUrl}
                alt={item.caption || item.file.name}
                className="h-full w-full object-contain bg-zinc-950/90"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                No preview available
              </div>
            )}

            {item.status === "uploaded" ? (
              <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-status-success px-2.5 py-1 text-[11px] font-semibold text-white">
                <Check className="h-3 w-3" aria-hidden="true" />
                Saved
              </span>
            ) : !isLocked ? (
              <button
                type="button"
                onClick={() => onEditImage(item.id)}
                className="absolute right-2 bottom-2 inline-flex h-8 items-center gap-1.5 rounded-full border border-white/20 bg-zinc-950/75 px-3 text-xs font-medium text-white backdrop-blur-md transition-opacity active:opacity-80"
              >
                <Crop className="h-3.5 w-3.5" aria-hidden="true" />
                Edit photo
              </button>
            ) : null}
          </div>

          {item.errorMessage ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs text-destructive"
            >
              <span className="flex items-start gap-1.5">
                <AlertCircle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{item.errorMessage}</span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBatchRunning}
                onClick={() => onRetry(item.id)}
                className="h-8 shrink-0"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Retry
              </Button>
            </div>
          ) : null}

          {/* Caption / Photo note */}
          <div className="space-y-1.5">
            <Label htmlFor={`sheet-caption-${item.id}`}>Photo note</Label>
            <Input
              id={`sheet-caption-${item.id}`}
              type="text"
              maxLength={1000}
              disabled={isLocked}
              value={item.caption}
              onChange={(e) => onUpdate(item.id, { caption: e.target.value })}
              placeholder="Note what you did in this photo (optional)"
              className="h-10 text-base"
            />
            {!isLocked && actionableCount >= 2 && item.caption.trim() ? (
              <button
                type="button"
                onClick={handleCopyAll}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary active:opacity-75"
              >
                {copiedNote ? (
                  <Check
                    className="h-3.5 w-3.5 text-status-success"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copiedNote
                  ? `Copied to all ${actionableCount} photos`
                  : `Copy note to all ${actionableCount} photos`}
              </button>
            ) : null}
          </div>

          {/* EXIF / Manual Date & Time */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="min-w-0 space-y-1">
              <Label htmlFor={`sheet-date-${item.id}`}>Date</Label>
              <Input
                id={`sheet-date-${item.id}`}
                type="date"
                value={item.logDate}
                disabled={isLocked}
                onChange={(e) =>
                  onUpdate(item.id, {
                    logDate: e.target.value,
                    timeSource: "manual",
                  })
                }
                className="h-10 px-2.5 font-mono text-base tabular-nums"
              />
            </div>

            <div className="min-w-0 space-y-1">
              <Label htmlFor={`sheet-time-${item.id}`}>Time (PHT)</Label>
              <Input
                id={`sheet-time-${item.id}`}
                type="time"
                value={item.timeValue}
                disabled={isLocked}
                onChange={(e) =>
                  onUpdate(item.id, {
                    timeValue: e.target.value,
                    timeSource: "manual",
                  })
                }
                className="h-10 px-2.5 font-mono text-base tabular-nums"
              />
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-muted-foreground">
              Tags
            </span>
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
                      "inline-flex h-9 items-center rounded-full border px-3 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-canvas text-muted-foreground active:bg-subtle",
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
                  className="inline-flex h-9 max-w-full items-center gap-1 rounded-full border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground"
                >
                  <span className="min-w-0 truncate">{custom}</span>
                  <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>

            {!isLocked ? (
              <div className="flex items-center gap-1.5 pt-0.5">
                <Input
                  type="text"
                  value={customTag}
                  onChange={(e) => setCustomTag(e.target.value)}
                  onKeyDown={handleCustomTagKeyDown}
                  placeholder="Custom tag…"
                  className="h-9 text-base"
                  aria-label="Add custom tag"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={customTag.trim().length === 0}
                  onClick={addCustomTag}
                  className="h-9 shrink-0"
                  aria-label="Add tag"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </MobileSheet>
  );
}
