"use client";

import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  RotateCcw,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { UploadDropzone } from "@/components/upload/dropzone";
import {
  BatchApplyBar,
  UploadEmptyHighlights,
} from "@/components/upload/upload-empty-highlights";
import {
  OJT_TAG_PRESETS,
  UploadItemCard,
  type UploadQueueItem,
} from "@/components/upload/upload-item-card";
import { isHeicFile } from "@/lib/media/compress-webp";
import { executePhotoItemUpload } from "@/lib/media/upload-item";
import { formatDayHeading } from "@/lib/timeline/grouping";

const UPLOAD_CONCURRENCY = 3;

interface BatchUploaderProps {
  presetTags?: string[];
  fallbackDate?: string | null;
}

export function BatchUploader({
  presetTags,
  fallbackDate = null,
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
        // Read latest item state from ref so edits/removals are always respected.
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

  return (
    <div className="page-enter space-y-5 sm:space-y-6">
      <h1 className="sr-only">Upload photos</h1>

      {activeFallbackDate ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/20 bg-accent-soft/45 px-3.5 py-2 text-xs">
          <span className="inline-flex min-w-0 items-center gap-2 text-foreground">
            <CalendarDays
              className="h-3.5 w-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="truncate">
              Default date:{" "}
              <strong className="font-semibold">
                {formatDayHeading(activeFallbackDate)}
              </strong>
            </span>
          </span>
          <button
            type="button"
            onClick={() => setClearedFallbackFor(fallbackDate)}
            className="inline-flex h-11 shrink-0 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-muted-foreground hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            Clear
          </button>
        </div>
      ) : null}

      <UploadDropzone
        onFilesSelected={(files) => void handleFilesSelected(files)}
        disabled={isRunningBatch}
        compact={items.length > 0}
      />

      {items.length === 0 ? <UploadEmptyHighlights /> : null}

      {items.length > 0 ? (
        <div className="space-y-4">
          <div className="surface-card flex flex-col gap-2.5 p-3.5 md:flex-row md:items-center md:justify-between md:gap-3 md:p-4">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-2 md:max-w-xs md:flex-nowrap">
                <div className="min-w-0">
                  <span className="text-sm font-medium text-foreground tabular-nums">
                    {isRunningBatch
                      ? "Uploading batch…"
                      : actionableCount > 0
                        ? `${actionableCount} ready`
                        : "All saved"}
                  </span>
                  <span className="ml-2 font-mono text-xs text-muted-foreground tabular-nums">
                    {uploadedCount}/{items.length} saved
                    {failedCount > 0
                      ? ` · ${failedCount} failed`
                      : ` · ${progressPercent}%`}
                  </span>
                </div>

                {/* Compact inline mobile action(s) to avoid orphaned second button row */}
                {(failedCount > 0 || uploadedCount > 0) && !isRunningBatch ? (
                  <div className="flex shrink-0 items-center gap-1.5 md:hidden">
                    {failedCount > 0 ? (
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
                    {uploadedCount > 0 ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleClearUploaded}
                      >
                        Clear saved
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
              <div
                role="progressbar"
                aria-label="Batch upload progress"
                aria-valuenow={uploadedCount}
                aria-valuemin={0}
                aria-valuemax={items.length}
                className="h-1.5 w-full overflow-hidden rounded-full bg-secondary md:max-w-xs"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <div className="hidden flex-wrap items-center gap-2 md:flex">
              {failedCount > 0 && !isRunningBatch ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRetryFailed}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Retry ({failedCount})
                </Button>
              ) : null}

              {uploadedCount > 0 && !isRunningBatch ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClearUploaded}
                >
                  Clear saved
                </Button>
              ) : null}

              <Button
                type="button"
                disabled={isRunningBatch || actionableCount === 0}
                onClick={handleUploadPending}
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {isRunningBatch
                  ? "Uploading…"
                  : `Upload ${actionableCount} photo${actionableCount === 1 ? "" : "s"}`}
              </Button>
            </div>
          </div>

          {actionableCount >= 2 && !isRunningBatch ? (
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
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-status-success/30 bg-status-success/10 px-4 py-3 text-sm">
              <span className="inline-flex items-center gap-2 font-medium text-status-success tabular-nums">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                {uploadedCount} photo{uploadedCount === 1 ? "" : "s"} saved
              </span>
              <div className="flex flex-wrap gap-1.5">
                {uploadedDates.map((date) => (
                  <Button
                    key={date}
                    asChild
                    variant="outline"
                    size="sm"
                    className="min-h-11 sm:min-h-9"
                  >
                    <Link
                      href={`/day/${date}`}
                      className="font-mono tabular-nums"
                    >
                      {date}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-3">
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

          {actionableCount > 0 ? (
            <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 -mx-4 border-t border-border/90 bg-surface/95 px-4 py-2.5 shadow-[0_-4px_16px_-6px_rgb(24_24_27/0.08)] backdrop-blur-md sm:-mx-7 sm:px-7 md:hidden">
              <Button
                type="button"
                disabled={isRunningBatch}
                onClick={handleUploadPending}
                className="w-full"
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
