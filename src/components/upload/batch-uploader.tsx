"use client";

import {
  ArrowRight,
  Check,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { UploadDropzone } from "@/components/upload/dropzone";
import { BatchApplyBar } from "@/components/upload/batch-apply-bar";
import {
  OJT_TAG_PRESETS,
  UploadItemCard,
  type UploadQueueItem,
} from "@/components/upload/upload-item-card";
import { isHeicFile } from "@/lib/media/compress-webp";
import { executePhotoItemUpload } from "@/lib/media/upload-item";
import { formatDayHeading } from "@/lib/timeline/grouping";
import { cn } from "@/lib/utils";

const UPLOAD_CONCURRENCY = 3;

interface BatchUploaderProps {
  presetTags?: string[];
  fallbackDate?: string | null;
  isAdmin?: boolean;
}

export function BatchUploader({
  presetTags,
  fallbackDate = null,
  isAdmin = false,
}: BatchUploaderProps) {
  const router = useRouter();
  const [items, setItems] = useState<UploadQueueItem[]>([]);
  const [clearedFallbackFor, setClearedFallbackFor] = useState<string | null>(
    null,
  );
  const [batchDateDraftState, setBatchDateDraftState] = useState<{
    forProp: string | null;
    value: string;
  }>({ forProp: fallbackDate, value: fallbackDate ?? "" });
  const [showBatchApply, setShowBatchApply] = useState(false);
  const [isRunningBatch, setIsRunningBatch] = useState(false);
  const previewUrlsRef = useRef<Map<string, string>>(new Map());
  const itemsRef = useRef<UploadQueueItem[]>(items);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  const activeFallbackDate =
    fallbackDate && clearedFallbackFor === fallbackDate ? null : fallbackDate;
  const batchDateDraft =
    batchDateDraftState.forProp === fallbackDate
      ? batchDateDraftState.value
      : (fallbackDate ?? "");

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    isMountedRef.current = true;
    const urlMap = previewUrlsRef.current;
    return () => {
      isMountedRef.current = false;
      abortControllerRef.current?.abort();
      for (const url of urlMap.values()) {
        URL.revokeObjectURL(url);
      }
      urlMap.clear();
    };
  }, []);

  async function handleFilesSelected(files: File[]) {
    const { extractPhotoCaptureTime } = await import("@/lib/media/exif");
    const createdUrls: Array<{ id: string; url: string }> = [];
    const prepared = await Promise.all(
      files.map(async (file): Promise<UploadQueueItem> => {
        const id = crypto.randomUUID();
        const extracted = await extractPhotoCaptureTime(file);
        let previewUrl: string | null = null;

        if (!isHeicFile(file)) {
          previewUrl = URL.createObjectURL(file);
          createdUrls.push({ id, url: previewUrl });
        }

        const useFallbackDate = extracted.source !== "exif" && activeFallbackDate;

        return {
          id,
          file,
          previewUrl,
          logDate: useFallbackDate ? activeFallbackDate : extracted.logDate,
          timeValue: extracted.timeValue,
          timeSource: useFallbackDate ? "manual" : extracted.source,
          caption: "",
          tags: [],
          status: "ready",
          errorMessage: null,
          compressedSizeBytes: null,
        };
      }),
    );

    if (!isMountedRef.current) {
      for (const { url } of createdUrls) {
        URL.revokeObjectURL(url);
      }
      return;
    }

    for (const { id, url } of createdUrls) {
      previewUrlsRef.current.set(id, url);
    }

    setItems((prev) => [...prev, ...prepared]);
  }

  function updateItem(id: string, patch: Partial<UploadQueueItem>) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  function removeItem(id: string) {
    const existingUrl = previewUrlsRef.current.get(id);
    if (existingUrl) {
      URL.revokeObjectURL(existingUrl);
      previewUrlsRef.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  async function runQueue(targetIds: string[]) {
    if (targetIds.length === 0) {
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsRunningBatch(true);
    let cursor = 0;
    let uploadedAny = false;

    async function worker() {
      while (cursor < targetIds.length) {
        if (controller.signal.aborted || !isMountedRef.current) {
          return;
        }
        const targetId = targetIds[cursor];
        cursor += 1;
        if (!targetId) {
          continue;
        }
        const current = itemsRef.current.find((entry) => entry.id === targetId);
        if (!current || current.status === "uploaded") {
          continue;
        }
        const ok = await executePhotoItemUpload({
          item: current,
          signal: controller.signal,
          isMounted: () => isMountedRef.current,
          onPatch: updateItem,
        });
        if (ok) {
          uploadedAny = true;
        }
      }
    }

    const workerCount = Math.min(UPLOAD_CONCURRENCY, targetIds.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    if (!isMountedRef.current) {
      return;
    }
    setIsRunningBatch(false);
    if (uploadedAny) {
      router.refresh();
    }
  }

  function handleUploadPending() {
    const pendingIds = items
      .filter((item) => item.status === "ready" || item.status === "error")
      .map((item) => item.id);
    void runQueue(pendingIds);
  }

  function handleRetryFailed() {
    const failedIds = items
      .filter((item) => item.status === "error")
      .map((item) => item.id);
    void runQueue(failedIds);
  }

  function handleRetryOne(id: string) {
    if (!isRunningBatch && items.some((item) => item.id === id)) {
      void runQueue([id]);
    }
  }

  function handleClearUploaded() {
    const uploadedIds = items
      .filter((item) => item.status === "uploaded")
      .map((item) => item.id);
    for (const id of uploadedIds) {
      const url = previewUrlsRef.current.get(id);
      if (url) {
        URL.revokeObjectURL(url);
        previewUrlsRef.current.delete(id);
      }
    }
    setItems((prev) => prev.filter((item) => item.status !== "uploaded"));
  }

  function handleApplyTagToPending(tag: string) {
    setItems((prev) =>
      prev.map((item) => {
        if (item.status !== "ready" && item.status !== "error") {
          return item;
        }
        if (
          item.tags.length >= 10 ||
          item.tags.some((t) => t.toLowerCase() === tag.toLowerCase())
        ) {
          return item;
        }
        return { ...item, tags: [...item.tags, tag] };
      }),
    );
  }

  function handleApplyDateToPending(nextDate: string) {
    if (!nextDate) {
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.status === "ready" || item.status === "error"
          ? { ...item, logDate: nextDate, timeSource: "manual" }
          : item,
      ),
    );
  }

  const activePresets =
    presetTags && presetTags.length > 0 ? presetTags : OJT_TAG_PRESETS;
  const uploadedCount = items.filter((item) => item.status === "uploaded").length;
  const failedCount = items.filter((item) => item.status === "error").length;
  const actionableCount = items.filter(
    (item) => item.status === "ready" || item.status === "error",
  ).length;
  const progressPercent =
    items.length > 0 ? Math.round((uploadedCount / items.length) * 100) : 0;
  const uploadedDates = [
    ...new Set(
      items
        .filter((item) => item.status === "uploaded")
        .map((item) => item.logDate),
    ),
  ].sort();
  const hasSecondaryBatchActions =
    !isRunningBatch &&
    (actionableCount >= 2 || failedCount > 0 || uploadedCount > 0);

  return (
    <div className="space-y-5">
      <header
        className={cn(
          "flex-wrap items-baseline justify-between gap-2 sm:flex sm:border-b sm:border-border sm:pb-4",
          activeFallbackDate ? "flex" : "hidden",
        )}
      >
        <div className="hidden sm:block">
          <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground sm:text-xl">
            Upload photos
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {isAdmin
              ? "Timestamps are read from camera EXIF in Manila time and compressed on device."
              : "Timestamps are read from camera EXIF in Manila time. Uploads wait for admin approval before appearing in official team docs and reports."}
          </p>
        </div>

        {activeFallbackDate ? (
          <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-subtle px-2.5 py-1 text-xs text-foreground">
            <span className="text-muted-foreground">Fallback date:</span>
            <span className="font-mono font-medium tabular-nums">
              {formatDayHeading(activeFallbackDate)}
            </span>
            <button
              type="button"
              onClick={() => setClearedFallbackFor(fallbackDate)}
              aria-label="Clear fallback date"
              className="ml-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </header>

      <UploadDropzone
        onFilesSelected={(files) => void handleFilesSelected(files)}
        disabled={isRunningBatch}
        compact={items.length > 0}
      />

      {items.length > 0 ? (
        <div>
          {/* Slim Top Batch Bar */}
          <div className="flex flex-col gap-3 border-y border-border py-3 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2 md:justify-start">
                <span className="text-[13px] font-medium text-foreground tabular-nums">
                  {isRunningBatch
                    ? "Uploading…"
                    : actionableCount > 0
                      ? `${actionableCount} queued`
                      : "All saved"}
                </span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {uploadedCount}/{items.length} saved
                  {failedCount > 0 ? ` · ${failedCount} failed` : ""}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Batch upload progress"
                aria-valuenow={uploadedCount}
                aria-valuemin={0}
                aria-valuemax={items.length}
                className="h-1 w-full overflow-hidden rounded-sm bg-border md:max-w-xs"
              >
                <div
                  className="h-full w-full origin-left bg-primary transition-transform duration-200 ease-[var(--ease-out)]"
                  style={{ transform: `scaleX(${progressPercent / 100})` }}
                />
              </div>
            </div>

            <div
              className={cn(
                "flex-wrap items-center gap-1.5",
                hasSecondaryBatchActions ? "flex" : "hidden md:flex",
              )}
            >
              {actionableCount >= 2 && !isRunningBatch ? (
                <Button
                  type="button"
                  variant={showBatchApply ? "secondary" : "outline"}
                  size="sm"
                  aria-expanded={showBatchApply}
                  onClick={() => setShowBatchApply((prev) => !prev)}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Batch edit
                </Button>
              ) : null}

              {failedCount > 0 && !isRunningBatch ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRetryFailed}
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
                  onClick={handleClearUploaded}
                >
                  Clear saved
                </Button>
              ) : null}

              <Button
                type="button"
                size="sm"
                disabled={isRunningBatch || actionableCount === 0}
                onClick={handleUploadPending}
                className="hidden md:inline-flex"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {isRunningBatch
                  ? "Uploading…"
                  : `Upload ${actionableCount} photo${actionableCount === 1 ? "" : "s"}`}
              </Button>
            </div>
          </div>

          {showBatchApply && actionableCount >= 2 && !isRunningBatch ? (
            <BatchApplyBar
              actionableCount={actionableCount}
              presets={activePresets}
              batchDateDraft={batchDateDraft}
              onBatchDateDraftChange={(value) =>
                setBatchDateDraftState({ forProp: fallbackDate, value })
              }
              onApplyTag={handleApplyTagToPending}
              onApplyDate={handleApplyDateToPending}
            />
          ) : null}

          {uploadedDates.length > 0 && !isRunningBatch ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2.5 text-xs">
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
                    className={cn(
                      "inline-flex items-center gap-1 font-mono text-xs font-medium text-foreground underline-offset-4 hover:text-primary hover:underline tabular-nums",
                    )}
                  >
                    {date}
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          {/* Flat Hairline Queue Rows */}
          <div className="divide-y divide-border">
            {items.map((item) => (
              <UploadItemCard
                key={item.id}
                item={item}
                presetTags={presetTags}
                isBatchRunning={isRunningBatch}
                onUpdate={updateItem}
                onRemove={removeItem}
                onRetry={handleRetryOne}
              />
            ))}
          </div>

          {/* Mobile Floating Upload CTA (aligned cleanly above the raised center FAB) */}
          {actionableCount > 0 ? (
            <div className="pointer-events-none sticky bottom-[calc(6rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-[364px] pt-3 md:hidden">
              <Button
                type="button"
                size="lg"
                disabled={isRunningBatch}
                onClick={handleUploadPending}
                className="pointer-events-auto w-full rounded-full shadow-[0_10px_28px_-6px_rgb(9_9_11_/_0.42)] dark:shadow-[0_12px_32px_-4px_rgb(0_0_0_/_0.75)]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {isRunningBatch
                  ? `Uploading (${uploadedCount}/${items.length})…`
                  : `Upload ${actionableCount} photo${actionableCount === 1 ? "" : "s"}`}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
