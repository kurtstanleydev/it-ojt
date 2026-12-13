import { compressPhotoToWebp } from "@/lib/media/compress-webp";
import { loadBrowserSupabaseClient } from "@/lib/supabase/lazy-client";
import type { FeedMediaAttachmentInput } from "@/lib/validators/feed";

interface PresignFeedResponse {
  bucket: string;
  r2Key: string;
  thumbR2Key: string;
  fullUploadToken: string;
  thumbUploadToken: string;
  error?: string;
}

const FEED_UPLOAD_CONCURRENCY = 3;

export async function uploadFeedDraftFiles(
  files: File[],
  onProgress?: (label: string) => void,
): Promise<FeedMediaAttachmentInput[]> {
  if (files.length === 0) {
    return [];
  }

  const supabase = await loadBrowserSupabaseClient();
  const results = new Array<FeedMediaAttachmentInput>(files.length);
  let nextIndex = 0;
  let completed = 0;

  onProgress?.(
    files.length === 1 ? "Uploading photo…" : `Uploading 0/${files.length}…`,
  );

  async function worker() {
    while (nextIndex < files.length) {
      const current = nextIndex;
      nextIndex += 1;
      const file = files[current];
      if (!file) continue;

      const compressed = await compressPhotoToWebp(file);
      const presignRes = await fetch("/api/feed/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullSizeBytes: compressed.fullSizeBytes,
          thumbSizeBytes: compressed.thumbSizeBytes,
          mimeType: "image/webp",
        }),
      });
      const presignData = (await presignRes.json()) as PresignFeedResponse;
      if (!presignRes.ok) {
        throw new Error(presignData.error ?? "Unable to prepare photo upload.");
      }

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
        throw new Error("Photo upload failed. Check your connection.");
      }

      results[current] = {
        r2Key: presignData.r2Key,
        thumbR2Key: presignData.thumbR2Key,
        width: compressed.width,
        height: compressed.height,
        sizeBytes: compressed.fullSizeBytes,
        mimeType: "image/webp",
      };

      completed += 1;
      onProgress?.(
        files.length === 1
          ? "Uploaded photo…"
          : `Uploaded ${completed}/${files.length}…`,
      );
    }
  }

  const workerCount = Math.min(FEED_UPLOAD_CONCURRENCY, files.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}
