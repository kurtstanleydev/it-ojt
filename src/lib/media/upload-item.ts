import {
  compressPhotoToWebp,
  isHeicFile,
  UnsupportedImageFormatError,
  type CompressedPhotoVariants,
} from "@/lib/media/compress-webp";
import { loadBrowserSupabaseClient } from "@/lib/supabase/lazy-client";
import type { UploadQueueItem } from "@/components/upload/upload-item-card";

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

export async function executePhotoItemUpload(params: {
  item: UploadQueueItem;
  signal: AbortSignal;
  isMounted: () => boolean;
  onPatch: (id: string, patch: Partial<UploadQueueItem>) => void;
}): Promise<boolean> {
  const { item, signal, isMounted, onPatch } = params;
  if (!isMounted() || signal.aborted) {
    return false;
  }

  onPatch(item.id, { status: "compressing", errorMessage: null });

  try {
    const compressed =
      item.precompressedVariants ?? (await compressPhotoToWebp(item.file));
    if (!isMounted() || signal.aborted) {
      return false;
    }

    onPatch(item.id, {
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
      signal,
    });

    const presignData = (await presignRes.json()) as PresignApiResponse;
    if (!presignRes.ok) {
      throw new Error(presignData.error ?? "Unable to prepare photo upload.");
    }

    if (signal.aborted) {
      return false;
    }

    const supabase = await loadBrowserSupabaseClient();
    const [fullPut, thumbPut] = await Promise.all([
      supabase.storage
        .from(presignData.bucket)
        .uploadToSignedUrl(
          presignData.r2Key,
          presignData.fullUploadToken,
          compressed.fullBlob,
          { contentType: "image/webp", cacheControl: "31536000" },
        ),
      supabase.storage
        .from(presignData.bucket)
        .uploadToSignedUrl(
          presignData.thumbR2Key,
          presignData.thumbUploadToken,
          compressed.thumbBlob,
          { contentType: "image/webp", cacheControl: "31536000" },
        ),
    ]);

    if (fullPut.error || thumbPut.error) {
      throw new Error(
        "Photo upload was interrupted. Check your connection and retry.",
      );
    }

    if (!isMounted() || signal.aborted) {
      return false;
    }

    onPatch(item.id, { status: "saving" });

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
      signal,
    });

    const commitData = (await commitRes.json()) as { error?: string };
    if (!commitRes.ok) {
      throw new Error(
        commitData.error ?? "Unable to save photo details. Please retry.",
      );
    }

    if (isMounted()) {
      onPatch(item.id, { status: "uploaded", errorMessage: null });
    }
    return true;
  } catch (error) {
    if (signal.aborted || !isMounted()) {
      return false;
    }
    const message =
      error instanceof UnsupportedImageFormatError || error instanceof Error
        ? error.message
        : "Upload failed. Please retry.";
    onPatch(item.id, { status: "error", errorMessage: message });
    return false;
  }
}

export interface UploadedPhotoReplacement {
  r2Key: string;
  thumbR2Key: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: "image/webp";
}

export async function uploadPhotoReplacement(params: {
  file: File;
  logDate: string;
  precompressed?: CompressedPhotoVariants;
  signal?: AbortSignal;
}): Promise<UploadedPhotoReplacement> {
  const { file, logDate, precompressed, signal } = params;
  const compressed = precompressed ?? (await compressPhotoToWebp(file));
  if (signal?.aborted) {
    throw new Error("Photo upload cancelled.");
  }

  const presignRes = await fetch("/api/uploads/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      logDate,
      fullSizeBytes: compressed.fullSizeBytes,
      thumbSizeBytes: compressed.thumbSizeBytes,
      mimeType: "image/webp",
    }),
    signal,
  });

  const presignData = (await presignRes.json()) as PresignApiResponse;
  if (!presignRes.ok) {
    throw new Error(presignData.error ?? "Unable to prepare photo upload.");
  }

  if (signal?.aborted) {
    throw new Error("Photo upload cancelled.");
  }

  const supabase = await loadBrowserSupabaseClient();
  const [fullPut, thumbPut] = await Promise.all([
    supabase.storage
      .from(presignData.bucket)
      .uploadToSignedUrl(
        presignData.r2Key,
        presignData.fullUploadToken,
        compressed.fullBlob,
        { contentType: "image/webp", cacheControl: "31536000" },
      ),
    supabase.storage
      .from(presignData.bucket)
      .uploadToSignedUrl(
        presignData.thumbR2Key,
        presignData.thumbUploadToken,
        compressed.thumbBlob,
        { contentType: "image/webp", cacheControl: "31536000" },
      ),
  ]);

  if (fullPut.error || thumbPut.error) {
    throw new Error(
      "Photo upload was interrupted. Check your connection and retry.",
    );
  }

  return {
    r2Key: presignData.r2Key,
    thumbR2Key: presignData.thumbR2Key,
    width: compressed.width,
    height: compressed.height,
    sizeBytes: compressed.fullSizeBytes,
    mimeType: "image/webp",
  };
}

export async function prepareUploadQueueItems(
  files: File[],
  fallbackDate: string | null,
): Promise<{
  prepared: UploadQueueItem[];
  createdUrls: Array<{ id: string; url: string }>;
}> {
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
      const useFallbackDate = extracted.source !== "exif" && fallbackDate;
      return {
        id,
        file,
        previewUrl,
        logDate: useFallbackDate ? fallbackDate : extracted.logDate,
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
  return { prepared, createdUrls };
}
