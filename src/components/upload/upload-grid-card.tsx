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
import type { UploadQueueItem } from "@/components/upload/upload-item-card";
import {
  formatUploadBytes,
  UploadItemMetaFields,
} from "@/components/upload/upload-item-meta-fields";
import { getItemDateGate } from "@/components/upload/upload-queue-helpers";
import { isPreOjtDate } from "@/lib/time";
import { cn } from "@/lib/utils";

interface UploadGridCardProps {
  item: UploadQueueItem;
  presetTags?: readonly string[];
  todayManila?: string;
  ojtStartDate?: string | null;
  isBatchRunning?: boolean;
  selected: boolean;
  hasAnySelection: boolean;
  onToggleSelect: (id: string) => void;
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

export function UploadGridCard({
  item,
  presetTags,
  todayManila,
  ojtStartDate = null,
  isBatchRunning = false,
  selected,
  hasAnySelection,
  onToggleSelect,
  onUpdate,
  onEditImage,
  onRemove,
  onRetry,
}: UploadGridCardProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  const isBusy =
    item.status === "compressing" ||
    item.status === "uploading" ||
    item.status === "saving";
  const isUploaded = item.status === "uploaded";
  const isError = item.status === "error";
  const isLocked = isBusy || isBatchRunning || isUploaded;
  const dateGate = getItemDateGate(item);
  const hasDateError = !dateGate.ok;
  const isPreOjt = dateGate.ok && !isUploaded && isPreOjtDate(item.logDate, ojtStartDate);
  const needsDateCheck = dateGate.ok && item.timeSource === "now" && !isUploaded;

  const sizeLabel = item.compressedSizeBytes
    ? `${formatUploadBytes(item.file.size)} → ${formatUploadBytes(item.compressedSizeBytes)}`
    : formatUploadBytes(item.file.size);

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-xl border bg-surface transition-[border-color,box-shadow] duration-120",
        selected
          ? "border-primary ring-1 ring-primary/25"
          : isError || hasDateError
            ? "border-destructive/50"
            : isUploaded
              ? "border-status-success/35"
              : "border-border [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/25",
      )}
    >
      {/* 16:10 Contact-Sheet Photo Stage */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-subtle/70">
        {item.previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.previewUrl}
            alt={item.caption || item.file.name}
            loading="lazy"
            decoding="async"
            className={cn(
              "h-full w-full object-cover transition-transform duration-150 ease-[var(--ease-out)]",
              isBusy && "brightness-75",
            )}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center px-3 text-center font-mono text-xs text-muted-foreground">
            {item.file.name}
          </div>
        )}

        {/* Subtle bottom scrim for timestamp legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-black/35 [mask-image:linear-gradient(to_top,black,transparent)]"
        />

        {/* Top-left: Multi-select checkbox */}
        {!isLocked ? (
          <button
            type="button"
            role="checkbox"
            aria-checked={selected}
            aria-label={`Select ${item.file.name}`}
            onClick={() => onToggleSelect(item.id)}
            className={cn(
              "absolute top-2 left-2 inline-flex h-6 w-6 items-center justify-center rounded-md border text-white transition-[opacity,background-color,border-color,transform] duration-120 active:scale-95 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected
                ? "border-primary bg-primary opacity-100 shadow-sm"
                : hasAnySelection
                  ? "border-white/60 bg-zinc-950/60 opacity-100 backdrop-blur-sm hover:border-white"
                  : "border-white/55 bg-zinc-950/55 opacity-0 backdrop-blur-sm group-hover:opacity-100 group-focus-within:opacity-100 hover:border-white",
            )}
          >
            {selected ? (
              <Check className="h-3.5 w-3.5" strokeWidth={2.75} aria-hidden="true" />
            ) : null}
          </button>
        ) : null}

        {/* Top-right: Status pill or Hover Crop / Remove controls */}
        <div className="absolute top-2 right-2 flex items-center gap-1">
          {isUploaded ? (
            <span className="inline-flex h-6 items-center gap-1 rounded-full bg-status-success px-2 text-[11px] font-semibold text-white shadow-sm">
              <Check className="h-3 w-3" strokeWidth={2.75} aria-hidden="true" />
              Saved
            </span>
          ) : null}

          {!isLocked ? (
            <div className="flex items-center gap-1 opacity-100 transition-opacity duration-120 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within:opacity-100">
              <button
                type="button"
                onClick={() => onEditImage(item.id)}
                aria-label={`Crop or replace ${item.file.name}`}
                title="Crop or replace"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-zinc-950/75 text-white backdrop-blur-sm transition-colors hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Crop className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                aria-label={`Remove ${item.file.name}`}
                title="Remove photo"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-zinc-950/75 text-white backdrop-blur-sm transition-colors hover:bg-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : isUploaded && !isBatchRunning ? (
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              aria-label={`Dismiss ${item.file.name}`}
              title="Dismiss"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950/70 text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:bg-zinc-900"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Active upload scrim */}
        {isBusy ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-zinc-950/55 text-white backdrop-blur-[1px]">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            <span className="font-mono text-[11px] font-medium">
              {item.status === "compressing"
                ? "Sizing…"
                : item.status === "uploading"
                  ? "Uploading…"
                  : "Saving…"}
            </span>
          </div>
        ) : null}

        {/* Bottom metadata bar on photo */}
        {!isBusy ? (
          <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate rounded bg-zinc-950/75 px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-white tabular-nums backdrop-blur-sm">
                {item.logDate} · {item.timeValue}
              </span>
              {hasDateError ? (
                <span className="shrink-0 rounded bg-destructive px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {dateGate.code === "future" ? "Future date" : "Invalid date"}
                </span>
              ) : isPreOjt ? (
                <span className="shrink-0 rounded bg-amber-500/90 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-950">
                  Pre-OJT
                </span>
              ) : needsDateCheck ? (
                <span className="shrink-0 rounded bg-amber-500/90 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-950">
                  Check date
                </span>
              ) : null}
            </div>
            <span className="shrink-0 rounded bg-zinc-950/75 px-1.5 py-0.5 font-mono text-[10.5px] text-white/90 tabular-nums backdrop-blur-sm">
              {sizeLabel}
            </span>
          </div>
        ) : null}
      </div>

      {/* Card Body: Inline Note + Tags/Date Footer */}
      <div className="flex flex-1 flex-col gap-1.5 p-2.5">
        {isUploaded ? (
          <p className="truncate text-[13px] font-medium text-foreground">
            {item.caption || item.file.name}
          </p>
        ) : (
          <div>
            <Label htmlFor={`grid-caption-${item.id}`} className="sr-only">
              Photo note
            </Label>
            <Input
              id={`grid-caption-${item.id}`}
              type="text"
              maxLength={1000}
              disabled={isLocked}
              value={item.caption}
              onChange={(e) => onUpdate(item.id, { caption: e.target.value })}
              placeholder="Note what you did (optional)"
              className="h-8 text-[13px]"
            />
          </div>
        )}

        {/* Tags + Date/Time editor trigger */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
          <div className="flex min-w-0 flex-wrap items-center gap-1">
            {item.tags.length > 0 ? (
              item.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  disabled={isLocked}
                  onClick={() => setDetailsOpen((prev) => !prev)}
                  className="inline-flex h-5 items-center rounded-full border border-border bg-subtle/80 px-2 text-[11px] font-medium text-foreground transition-colors hover:border-foreground/30 disabled:pointer-events-none"
                >
                  {tag}
                </button>
              ))
            ) : !isUploaded ? (
              <button
                type="button"
                disabled={isLocked}
                aria-expanded={detailsOpen}
                onClick={() => setDetailsOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
              >
                <Tag className="h-3 w-3" aria-hidden="true" />
                <span>Add tags</span>
              </button>
            ) : null}
          </div>

          {!isUploaded ? (
            <button
              type="button"
              disabled={isLocked}
              aria-expanded={detailsOpen}
              onClick={() => setDetailsOpen((prev) => !prev)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium transition-colors disabled:opacity-50",
                detailsOpen
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Calendar className="h-3 w-3" aria-hidden="true" />
              <span>{detailsOpen ? "Done" : "Date & time"}</span>
            </button>
          ) : null}
        </div>

        {/* Inline Date Gate Error */}
        {!dateGate.ok ? (
          <p role="alert" className="flex items-center gap-1.5 text-[11.5px] font-medium text-destructive">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{dateGate.message}</span>
          </p>
        ) : null}

        {/* Inline Error + Retry */}
        {item.errorMessage ? (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-md border border-destructive/25 bg-destructive/5 px-2.5 py-1.5 text-xs text-destructive"
          >
            <span className="flex min-w-0 items-start gap-1.5">
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span className="line-clamp-2">{item.errorMessage}</span>
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBatchRunning}
              onClick={() => onRetry(item.id)}
              className="h-7 shrink-0 px-2 text-xs"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : null}

        {/* Expandable Date, Time & Tag Controls */}
        {detailsOpen && !isLocked ? (
          <div className="mt-0.5 space-y-3 border-t border-border pt-3">
            <UploadItemMetaFields
              itemId={item.id}
              idPrefix="grid"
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
      </div>
    </article>
  );
}
