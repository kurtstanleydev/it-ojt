"use client";

import { ArrowRight, CheckCircle2, RotateCcw, Upload } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { UploadDropzone } from "@/components/upload/dropzone";
import {
  UploadItemCard,
  type UploadQueueItem,
} from "@/components/upload/upload-item-card";
import {
  compressPhotoToWebp,
  isHeicFile,
  UnsupportedImageFormatError,
} from "@/lib/media/compress-webp";
import { extractPhotoCaptureTime } from "@/lib/media/exif";
import { createClient } from "@/lib/supabase/client";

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

function buildManilaCapturedAtIso(logDate: string, timeValue: string): string {
  const safeTime = /^\d{2}:\d{2}$/.test(timeValue) ? timeValue : "00:00";
  const parsed = new Date(`${logDate}T${safeTime}:00+08:00`);
  return Number.isNaN(parsed.getTime())
    ? new Date().toISOString()
    : parsed.toISOString();
}

export function BatchUploader() {
  const [items, setItems] = useState<UploadQueueItem[]>([]);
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
    const prepared = await Promise.all(
      files.map(async (file): Promise<UploadQueueItem> => {
        const id = crypto.randomUUID();
        const extracted = await extractPhotoCaptureTime(file);
        let previewUrl: string | null = null;

        if (!isHeicFile(file)) {
          previewUrl = URL.createObjectURL(file);
          previewUrlsRef.current.set(id, previewUrl);
        }

        return {
          id,
          file,
          previewUrl,
          logDate: extracted.logDate,
          timeValue: extracted.timeValue,
          timeSource: extracted.source,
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

  async function uploadSingleItem(item: UploadQueueItem): Promise<void> {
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
    } catch (error) {
      const message =
        error instanceof UnsupportedImageFormatError || error instanceof Error
          ? error.message
          : "Upload failed. Please retry.";
      updateItem(item.id, { status: "error", errorMessage: message });
    }
  }

  async function runQueue(targets: UploadQueueItem[]) {
    if (targets.length === 0) {
      return;
    }

    setIsRunningBatch(true);
    let cursor = 0;

    async function worker() {
      while (cursor < targets.length) {
        const current = targets[cursor];
        cursor += 1;
        if (current) {
          await uploadSingleItem(current);
        }
      }
    }

    const workerCount = Math.min(UPLOAD_CONCURRENCY, targets.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    setIsRunningBatch(false);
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

  const uploadedCount = items.filter((item) => item.status === "uploaded").length;
  const failedCount = items.filter((item) => item.status === "error").length;
  const actionableCount = items.filter(
    (item) => item.status === "ready" || item.status === "error",
  ).length;
  const uploadedDates = [
    ...new Set(
      items
        .filter((item) => item.status === "uploaded")
        .map((item) => item.logDate),
    ),
  ].sort();

  return (
    <div className="space-y-6">
      <UploadDropzone
        onFilesSelected={(files) => void handleFilesSelected(files)}
        disabled={isRunningBatch}
      />

      {items.length > 0 ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-foreground tabular-nums">
                {uploadedCount} of {items.length} uploaded
                {failedCount > 0 ? ` · ${failedCount} need attention` : ""}
              </p>
              <progress
                value={uploadedCount}
                max={items.length}
                aria-label="Batch upload progress"
                className="h-2 w-full max-w-xs overflow-hidden rounded-full accent-primary sm:w-64"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {failedCount > 0 && !isRunningBatch ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRetryFailed}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Retry failed ({failedCount})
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
                  ? "Uploading..."
                  : `Upload ${actionableCount} photo${actionableCount === 1 ? "" : "s"}`}
              </Button>
            </div>
          </div>

          {uploadedDates.length > 0 && !isRunningBatch ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-status-success/30 bg-status-success/10 px-4 py-3 text-sm">
              <span className="inline-flex items-center gap-2 font-medium text-status-success">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {uploadedCount} photo{uploadedCount === 1 ? "" : "s"} saved to
                your OJT timeline.
              </span>
              <div className="flex flex-wrap gap-2">
                {uploadedDates.map((date) => (
                  <Button key={date} asChild variant="outline" size="sm">
                    <Link href={`/day/${date}`} className="font-mono tabular-nums">
                      Open {date}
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
