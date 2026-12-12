"use client";

import { ArrowRight, Camera, Check, RotateCcw, Upload } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface UploadQueueHeaderProps {
  totalCount: number;
  actionableCount: number;
  uploadedCount: number;
  failedCount: number;
  progressPercent: number;
  isRunningBatch: boolean;
  isAdmin: boolean;
  uploadedDates: string[];
  onOpenMobileCamera: () => void;
  onRetryFailed: () => void;
  onClearUploaded: () => void;
  onUploadPending: () => void;
}

export function UploadQueueHeader({
  totalCount,
  actionableCount,
  uploadedCount,
  failedCount,
  progressPercent,
  isRunningBatch,
  isAdmin,
  uploadedDates,
  onOpenMobileCamera,
  onRetryFailed,
  onClearUploaded,
  onUploadPending,
}: UploadQueueHeaderProps) {
  return (
    <>
      {/* Top Queue Progress & Action Strip */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface px-3.5 py-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2 md:justify-start">
            <span className="text-[13px] font-semibold text-foreground tabular-nums">
              {isRunningBatch
                ? "Uploading…"
                : actionableCount > 0
                  ? `${actionableCount} photo${actionableCount === 1 ? "" : "s"} queued`
                  : "All saved"}
            </span>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {uploadedCount}/{totalCount} saved
              {failedCount > 0 ? ` · ${failedCount} failed` : ""}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Batch upload progress"
            aria-valuenow={uploadedCount}
            aria-valuemin={0}
            aria-valuemax={totalCount}
            className="h-1 w-full overflow-hidden rounded-full bg-border md:max-w-xs"
          >
            <div
              className="h-full w-full origin-left bg-primary transition-transform duration-200 ease-[var(--ease-out)]"
              style={{ transform: `scaleX(${progressPercent / 100})` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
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
              className="h-8"
            >
              Clear saved
            </Button>
          ) : null}

          <Button
            type="button"
            size="sm"
            disabled={isRunningBatch || actionableCount === 0}
            onClick={onUploadPending}
            className="hidden md:inline-flex"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {isRunningBatch
              ? "Uploading…"
              : `Upload ${actionableCount} photo${actionableCount === 1 ? "" : "s"}`}
          </Button>
        </div>
      </div>

      {uploadedDates.length > 0 && !isRunningBatch ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-status-success/25 bg-status-success/6 px-3.5 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-status-success tabular-nums">
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {uploadedCount} photo{uploadedCount === 1 ? "" : "s"}{" "}
            {isAdmin ? "saved" : "submitted for approval"}
          </span>
          <div className="flex flex-wrap items-center gap-2">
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
