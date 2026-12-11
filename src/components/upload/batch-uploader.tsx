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
import {
  compressPhotoToWebp,
  isHeicFile,
  UnsupportedImageFormatError,
} from "@/lib/media/compress-webp";
import { createClient } from "@/lib/supabase/client";
import { formatDayHeading } from "@/lib/timeline/grouping";

const UPLOAD_CONCURRENCY = 3;

interface PresignApiResponse {
  bucket: string;
  r2Key: string;
  thumbR2Key: string;
  fullUploadUrl: string;
  thumbUploadUrl: string;
  fullUploadToken: string;
  thumbUploadToken: string;
  error?: string;
}

interface BatchUploaderProps {
  presetTags?: string[];
  fallbackDate?: string | null;
}

function buildManilaCapturedAtIso(logDate: string, timeValue: string): string {
  const safeTime = /^\d{2}:\d{2}$/.test(timeValue) ? timeValue : "00:00";
  const parsed = new Date(`${logDate}T${safeTime}:00+08:00`);
  return Number.isNaN(parsed.getTime())
    ? new Date().toISOString()
    : parsed.toISOString();
}

export function BatchUploader({
  presetTags,
  fallbackDate = null,
}: BatchUploaderProps) {
  const router = useRouter();
  const [items, setItems] = useState<UploadQueueItem[]>([]);
  const [activeFallbackDate, setActiveFallbackDate] = useState<string | null>(
    fallbackDate,
  );
  const [batchDateDraft, setBatchDateDraft] = useState(fallbackDate ?? "");
  const [isRunningBatch, setIsRunningBatch] = useState(false);
  const previewUrlsRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    const urlMap = previewUrlsRef.current;
    return () => {
      for (const url of urlMap.values()) {
        URL.revokeObjectURL(url);
      }
      urlMap.clear();
    };
  }, []);

  async function handleFilesSelected(files: File[]) {
    const { extractPhotoCaptureTime } = await import("@/lib/media/exif");
    const prepared = await Promise.all(
      files.map(async (file): Promise<UploadQueueItem> => {
        const id = crypto.randomUUID();
        const extracted = await extractPhotoCaptureTime(file);
        let previewUrl: string | null = null;

        if (!isHeicFile(file)) {
          previewUrl = URL.createObjectURL(file);
          previewUrlsRef.current.set(id, previewUrl);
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

  async function uploadSingleItem(item: UploadQueueItem): Promise<boolean> {
    updateItem(item.id, { status: "compressing", errorMessage: null });

    try {
      const compressed = await compressPhotoToWebp(item.file);
      updateItem(item.id, {
        status: "uploading",
        compressedSizeBytes: compressed.fullSizeBytes,
      });

      const presignRes = await fetch("/api/uploads/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: item.logDate,
          fullSizeBytes: compressed.fullSizeBytes,
          thumbSizeBytes: compressed.thumbSizeBytes,
          mimeType: "image/webp",
        }),
      });

      const presignData = (await presignRes.json()) as PresignApiResponse;
      if (!presignRes.ok) {
        throw new Error(
          presignData.error ?? "Unable to prepare photo upload.",
        );
      }

      const supabase = createClient();
      const [fullPut, thumbPut] = await Promise.all([
        supabase.storage
          .from(presignData.bucket)
          .uploadToSignedUrl(
            presignData.r2Key,
            presignData.fullUploadToken,
            compressed.fullBlob,
            { contentType: "image/webp" },
          ),
        supabase.storage
          .from(presignData.bucket)
          .uploadToSignedUrl(
            presignData.thumbR2Key,
            presignData.thumbUploadToken,
            compressed.thumbBlob,
            { contentType: "image/webp" },
          ),
      ]);

      if (fullPut.error || thumbPut.error) {
        throw new Error(
          "Photo upload was interrupted. Check your connection and retry.",
        );
      }

      updateItem(item.id, { status: "saving" });

      const commitRes = await fetch("/api/photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          r2Key: presignData.r2Key,
          thumbR2Key: presignData.thumbR2Key,
          capturedAt: buildManilaCapturedAtIso(item.logDate, item.timeValue),
          caption: item.caption.trim(),
          tags: item.tags,
          width: compressed.width,
          height: compressed.height,
          sizeBytes: compressed.fullSizeBytes,
          mimeType: "image/webp",
        }),
      });

      const commitData = (await commitRes.json()) as { error?: string };
      if (!commitRes.ok) {
        throw new Error(
          commitData.error ?? "Unable to save photo details. Please retry.",
        );
      }

      updateItem(item.id, { status: "uploaded", errorMessage: null });
      return true;
    } catch (error) {
      const message =
        error instanceof UnsupportedImageFormatError || error instanceof Error
          ? error.message
          : "Upload failed. Please retry.";
      updateItem(item.id, { status: "error", errorMessage: message });
      return false;
    }
  }

  async function runQueue(targets: UploadQueueItem[]) {
    if (targets.length === 0) {
      return;
    }

    setIsRunningBatch(true);
    let cursor = 0;
    let uploadedAny = false;

    async function worker() {
      while (cursor < targets.length) {
        const current = targets[cursor];
        cursor += 1;
        if (current) {
          const ok = await uploadSingleItem(current);
          if (ok) {
            uploadedAny = true;
          }
        }
      }
    }

    const workerCount = Math.min(UPLOAD_CONCURRENCY, targets.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    setIsRunningBatch(false);
    if (uploadedAny) {
      router.refresh();
    }
  }

  function handleUploadPending() {
    const pending = items.filter(
      (item) => item.status === "ready" || item.status === "error",
    );
    void runQueue(pending);
  }

  function handleRetryFailed() {
    const failed = items.filter((item) => item.status === "error");
    void runQueue(failed);
  }

  function handleRetryOne(id: string) {
    const target = items.find((item) => item.id === id);
    if (target && !isRunningBatch) {
      void runQueue([target]);
    }
  }

  function handleClearUploaded() {
    setItems((prev) => {
      for (const item of prev) {
        if (item.status === "uploaded") {
          const url = previewUrlsRef.current.get(item.id);
          if (url) {
            URL.revokeObjectURL(url);
            previewUrlsRef.current.delete(item.id);
          }
        }
      }
      return prev.filter((item) => item.status !== "uploaded");
    });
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
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-[28px]">
            Upload photos
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Private team documentation · Auto-sorted into your hourly timeline
          </p>
        </div>
        {items.length > 0 ? (
          <p className="font-mono text-xs text-muted-foreground tabular-nums">
            {uploadedCount}/{items.length} saved
            {failedCount > 0 ? ` · ${failedCount} failed` : ""}
          </p>
        ) : null}
      </div>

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
            onClick={() => setActiveFallbackDate(null)}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-muted-foreground hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7"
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
          <div className="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between gap-3 sm:max-w-xs">
                <span className="text-sm font-medium text-foreground tabular-nums">
                  {isRunningBatch
                    ? "Uploading batch…"
                    : actionableCount > 0
                      ? `${actionableCount} ready`
                      : "All saved"}
                </span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {progressPercent}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Batch upload progress"
                aria-valuenow={uploadedCount}
                aria-valuemin={0}
                aria-valuemax={items.length}
                className="h-1.5 w-full overflow-hidden rounded-full bg-secondary sm:max-w-xs"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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
              onBatchDateDraftChange={setBatchDateDraft}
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
                onUpdate={updateItem}
                onRemove={removeItem}
                onRetry={handleRetryOne}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
