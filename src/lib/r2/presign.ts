import "server-only";
import { randomUUID } from "node:crypto";
import { getStorageBucketName } from "@/lib/env";
import { buildPhotoObjectKeys } from "@/lib/r2/keys";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const UPLOAD_PRESIGN_TTL_SECONDS = 300;
export const READ_PRESIGN_TTL_SECONDS = 3600;
export const SIGNING_WINDOW_MINUTES = 15;

export interface PresignUploadRequest {
  userId: string;
  logDate: string;
  fullSizeBytes: number;
  thumbSizeBytes: number;
}

export interface PresignUploadResponse {
  bucket: string;
  photoId: string;
  r2Key: string;
  thumbR2Key: string;
  fullUploadUrl: string;
  thumbUploadUrl: string;
  fullUploadToken: string;
  thumbUploadToken: string;
  expiresInSeconds: number;
}

/**
 * Floors UTC time down to the nearest 15-minute boundary (:00, :15, :30, :45).
 */
export function getFlooredSigningDate(now: Date = new Date()): Date {
  const windowMs = SIGNING_WINDOW_MINUTES * 60 * 1000;
  return new Date(Math.floor(now.getTime() / windowMs) * windowMs);
}

export async function presignPhotoUpload(
  request: PresignUploadRequest,
): Promise<PresignUploadResponse> {
  const bucket = getStorageBucketName();
  const admin = createAdminSupabaseClient();
  const photoId = randomUUID();
  const { r2Key, thumbR2Key } = buildPhotoObjectKeys(
    request.userId,
    request.logDate,
    photoId,
  );

  const [fullRes, thumbRes] = await Promise.all([
    admin.storage.from(bucket).createSignedUploadUrl(r2Key),
    admin.storage.from(bucket).createSignedUploadUrl(thumbR2Key),
  ]);

  if (fullRes.error || !fullRes.data) {
    throw new Error(
      `Failed to create signed upload URL for full image: ${fullRes.error?.message ?? "unknown"}`,
    );
  }
  if (thumbRes.error || !thumbRes.data) {
    throw new Error(
      `Failed to create signed upload URL for thumbnail: ${thumbRes.error?.message ?? "unknown"}`,
    );
  }

  return {
    bucket,
    photoId,
    r2Key,
    thumbR2Key,
    fullUploadUrl: fullRes.data.signedUrl,
    thumbUploadUrl: thumbRes.data.signedUrl,
    fullUploadToken: fullRes.data.token,
    thumbUploadToken: thumbRes.data.token,
    expiresInSeconds: UPLOAD_PRESIGN_TTL_SECONDS,
  };
}

export async function presignPhotoReadBatch(
  keys: string[],
): Promise<Record<string, string>> {
  const uniqueKeys = [...new Set(keys.filter((key) => key.length > 0))];
  if (uniqueKeys.length === 0) {
    return {};
  }

  const bucket = getStorageBucketName();
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrls(uniqueKeys, READ_PRESIGN_TTL_SECONDS);

  if (error || !data) {
    throw new Error(
      `Failed to batch-sign storage URLs: ${error?.message ?? "unknown"}`,
    );
  }

  const signedMap: Record<string, string> = {};
  for (const entry of data) {
    if (entry.path && entry.signedUrl && !entry.error) {
      signedMap[entry.path] = entry.signedUrl;
    }
  }
  return signedMap;
}
