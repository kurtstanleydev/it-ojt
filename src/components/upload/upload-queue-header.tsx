"use client";

import {
  AlertCircle,
  ArrowRight,
  Camera,
  Check,
  Info,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatUploadBytes } from "@/components/upload/upload-item-meta-fields";
import type { UploadViewMode } from "@/components/upload/use-upload-queue";
import { formatDayHeading } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

interface UploadQueueHeaderProps {
  totalCount: number;
  actionableCount: number;
  invalidDateCount: number;
  uploadedCount: number;
  failedCount: number;
  progressPercent: number;
  totalQueueBytes: number;
  queueDateSummary: string | null;
  activeFallbackDate: string | null;
  queueNotice: string | null;
  viewMode: UploadViewMode;
  isBatchPanelOpen: boolean;
  selectedCount: number;
  isRunningBatch: boolean;
  isAdmin: boolean;
  uploadedDates: string[];
  onClearFallbackDate: () => void;
  onDismissQueueNotice: () => void;
  onFixInvalidDates: () => void;
  onViewModeChange: (mode: UploadViewMode) => void;
  onToggleBatchPanel: () => void;
  onAddMore: () => void;
  onOpenMobileCamera: () => void;
  onRetryFailed: () => void;
  onClearUploaded: () => void;
  onClearAll: () => void;
  onUploadPending: () => void;
}

export function UploadQueueHeader({
  totalCount,
  actionableCount,
  invalidDateCount,
  uploadedCount,
  failedCount,
  progressPercent,
  totalQueueBytes,
  queueDateSummary,
  activeFallbackDate,
  queueNotice,
  viewMode,
  isBatchPanelOpen,
  selectedCount,
  isRunningBatch,
  isAdmin,
  uploadedDates,
  onClearFallbackDate,
  onDismissQueueNotice,
  onFixInvalidDates,
  onViewModeChange,
  onToggleBatchPanel,
  onAddMore,
  onOpenMobileCamera,
  onRetryFailed,
  onClearUploaded,
  onClearAll,
  onUploadPending,
}: UploadQueueHeaderProps) {
  const hasItems = totalCount > 0;
  const showProgressBar = hasItems && (isRunningBatch || uploadedCount > 0);

  return (
    <>
      <header
        className={cn(
          "relative border-b border-border bg-canvas/95 backdrop-blur-md transition-colors",
          hasItems
            ? "md:sticky md:top-0 md:z-20 md:-mx-8 md:-mt-6 md:px-8 md:pt-5 md:pb-3.5"
            : "hidden pb-4 sm:block",
          !hasItems && activeFallbackDate && "block pb-3",
        )}
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Left: Title + live mono summary */}
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="hidden text-[20px] font-semibold tracking-[-0.025em] text-foreground sm:block">
              Upload photos
            </h1>

            {hasItems ? (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                <span className="font-medium text-foreground tabular-nums">
                  {isRunningBatch
                    ? `Uploading ${uploadedCount}/${totalCount}`
                    : actionableCount > 0
                      ? `${actionableCount} queued`
                      : `${uploadedCount} saved`}
                </span>
                <span aria-hidden="true" className="text-muted-foreground/45">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  {formatUploadBytes(totalQueueBytes)}
                </span>
                {queueDateSummary ? (
                  <>
                    <span aria-hidden="true" className="text-muted-foreground/45">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">
                      {queueDateSummary}
                    </span>
                  </>
                ) : null}
                {uploadedCount > 0 && actionableCount > 0 ? (
                  <>
                    <span aria-hidden="true" className="text-muted-foreground/45">
                      ·
                    </span>
                    <span className="font-mono text-status-success tabular-nums">
                      {uploadedCount} saved
                    </span>
                  </>
                ) : null}
                {failedCount > 0 ? (
                  <>
                    <span aria-hidden="true" className="text-muted-foreground/45">
                      ·
                    </span>
                    <span className="font-mono text-destructive tabular-nums">
                      {failedCount} failed
                    </span>
                  </>
                ) : null}
              </div>
            ) : null}

            {activeFallbackDate ? (
              <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-subtle px-2 py-0.5 text-xs text-foreground">
                <span className="text-muted-foreground">Default date</span>
                <span className="font-mono font-medium tabular-nums">
                  {formatDayHeading(activeFallbackDate)}
                </span>
                <button
                  type="button"
                  onClick={onClearFallbackDate}
                  aria-label="Clear fallback date"
                  className="ml-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>

          {/* Right: Actions when items are queued */}
          {hasItems ? (
            <div className="flex flex-wrap items-center gap-1.5 pb-3 md:pb-0">
              {/* Mobile Camera shortcut */}
              {!isRunningBatch ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onOpenMobileCamera}
                  className="h-8 md:hidden"
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  Camera
                </Button>
              ) : null}

              {/* Batch edit toggle */}
              {actionableCount > 0 && !isRunningBatch ? (
                <Button
                  type="button"
                  variant={isBatchPanelOpen ? "secondary" : "outline"}
                  size="sm"
                  aria-pressed={isBatchPanelOpen}
                  onClick={onToggleBatchPanel}
                  className={cn(
                    "h-8",
                    selectedCount > 0 &&
                      "border-primary/40 bg-accent-soft text-primary",
                  )}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {selectedCount > 0 ? `Batch (${selectedCount})` : "Batch"}
                  </span>
                </Button>
              ) : null}

              {/* Desktop Cards | List view switch */}
              <div
                role="group"
                aria-label="Queue layout"
                className="hidden h-8 items-center rounded-md border border-border bg-subtle/60 p-0.5 md:inline-flex"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === "cards"}
                  aria-label="Card grid view"
                  title="Card grid"
                  onClick={() => onViewModeChange("cards")}
                  className={cn(
                    "inline-flex h-full items-center gap-1 rounded px-2 text-xs font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    viewMode === "cards"
                      ? "seg-active"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden lg:inline">Cards</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === "list"}
                  aria-label="Compact list view"
                  title="Compact list"
                  onClick={() => onViewModeChange("list")}
                  className={cn(
                    "inline-flex h-full items-center gap-1 rounded px-2 text-xs font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    viewMode === "list"
                      ? "seg-active"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden lg:inline">List</span>
                </button>
              </div>

              {/* Desktop + Add photos (preserves walkthrough target) */}
              {!isRunningBatch ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-tour="upload-dropzone"
                  onClick={onAddMore}
                  className="hidden h-8 md:inline-flex"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add
                </Button>
              ) : null}

              {failedCount > 0 && !isRunningBatch ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onRetryFailed}
                  className="h-8"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry ({failedCount})
                </Button>
              ) : null}

              {uploadedCount > 0 && !isRunningBatch ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onClearUploaded}
                  className="h-8 text-muted-foreground hover:text-foreground"
                >
                  Clear saved
                </Button>
              ) : !isRunningBatch ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onClearAll}
                  className="ml-auto h-8 text-muted-foreground hover:text-destructive md:ml-0"
                  aria-label="Clear upload queue"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Clear</span>
                </Button>
              ) : null}

              {/* Primary Desktop Upload CTA */}
              <Button
                type="button"
                size="sm"
                disabled={
                  isRunningBatch || actionableCount === 0 || invalidDateCount > 0
                }
                onClick={onUploadPending}
                className="hidden h-8 md:inline-flex"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {isRunningBatch
                  ? `Uploading (${uploadedCount}/${totalCount})…`
                  : `Upload ${actionableCount} photo${actionableCount === 1 ? "" : "s"}`}
              </Button>
            </div>
          ) : null}
        </div>

        {/* Hairline progress bar flush on header bottom edge — visible only during/after upload */}
        {showProgressBar ? (
          <div
            role="progressbar"
            aria-label="Batch upload progress"
            aria-valuenow={uploadedCount}
            aria-valuemin={0}
            aria-valuemax={totalCount}
            className="absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-border/60"
          >
            <div
              className={cn(
                "h-full w-full origin-left transition-transform duration-200 ease-[var(--ease-out)]",
                uploadedCount === totalCount && failedCount === 0
                  ? "bg-status-success"
                  : "bg-primary",
              )}
              style={{ transform: `scaleX(${progressPercent / 100})` }}
            />
          </div>
        ) : null}
      </header>

      {invalidDateCount > 0 && !isRunningBatch ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/6 px-3.5 py-2.5 text-xs"
        >
          <span className="inline-flex items-center gap-1.5 font-medium text-destructive">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {invalidDateCount} {invalidDateCount === 1 ? "photo has" : "photos have"} a future or invalid date — fix before uploading.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onFixInvalidDates}
            className="h-7 shrink-0 border-destructive/35 bg-surface px-2.5 text-xs text-foreground hover:bg-subtle"
          >
            Set {invalidDateCount === 1 ? "date" : "all"} to today
          </Button>
        </div>
      ) : null}

      {queueNotice ? (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-subtle/50 px-3.5 py-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>{queueNotice}</span>
          </span>
          <button
            type="button"
            onClick={onDismissQueueNotice}
            aria-label="Dismiss notice"
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {uploadedDates.length > 0 && !isRunningBatch ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-status-success/25 bg-status-success/6 px-3.5 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-status-success tabular-nums">
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {uploadedCount} photo{uploadedCount === 1 ? "" : "s"}{" "}
            {isAdmin ? "saved" : "submitted for approval"}
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            {uploadedDates.map((date) => (
              <Link
                key={date}
                href={`/day/${date}`}
                className="inline-flex items-center gap-1 font-mono text-xs font-medium text-foreground underline-offset-4 hover:text-primary hover:underline tabular-nums"
              >
                {date}
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}
