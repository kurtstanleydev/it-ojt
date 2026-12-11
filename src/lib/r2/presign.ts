import "server-only";
import { randomUUID } from "node:crypto";
import { getStorageBucketName } from "@/lib/env";
import { buildPhotoObjectKeys } from "@/lib/r2/keys";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const UPLOAD_PRESIGN_TTL_SECONDS = 300;
export const READ_PRESIGN_TTL_SECONDS = 3600;
export const SIGNING_WINDOW_MINUTES = 15;

const SIGNED_URL_CACHE_TTL_MS = 30 * 60 * 1000;
const SIGNED_URL_CACHE_MAX_ENTRIES = 1000;
const SIGN_BATCH_CHUNK_SIZE = 100;
const SIGN_BATCH_TIMEOUT_MS = 6_000;
const signedUrlCache = new Map<string, { url: string; expiresAtMs: number }>();

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return new Promise<T>((resolve, reject) => {
    timer = setTimeout(
      () => reject(new Error(`Storage signing timed out after ${timeoutMs}ms`)),
      timeoutMs,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err: unknown) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export function invalidateSignedUrlCache(keys: string[]): void {
  if (keys.length === 0) {
    return;
  }
  const bucket = getStorageBucketName();
  for (const key of keys) {
    if (key.length > 0) {
      signedUrlCache.delete(`${bucket}:${key}`);
    }
  }
}

function readCachedSignedUrl(cacheKey: string, nowMs: number): string | null {
  const entry = signedUrlCache.get(cacheKey);
  if (!entry) {
    return null;
  }
  if (entry.expiresAtMs <= nowMs) {
    signedUrlCache.delete(cacheKey);
    return null;
  }
  // Refresh Map insertion order for true LRU retention of frequently viewed photos.
  signedUrlCache.delete(cacheKey);
  signedUrlCache.set(cacheKey, entry);
  return entry.url;
}

function writeCachedSignedUrl(
  cacheKey: string,
  url: string,
  nowMs: number,
): void {
  if (signedUrlCache.size >= SIGNED_URL_CACHE_MAX_ENTRIES) {
    const oldestKey = signedUrlCache.keys().next().value;
    if (oldestKey) {
      signedUrlCache.delete(oldestKey);
    }
  }
  signedUrlCache.set(cacheKey, {
    url,
    expiresAtMs: nowMs + SIGNED_URL_CACHE_TTL_MS,
  });
}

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
  const nowMs = Date.now();
  const signedMap: Record<string, string> = {};
  const missingKeys: string[] = [];

  for (const key of uniqueKeys) {
    const cached = readCachedSignedUrl(`${bucket}:${key}`, nowMs);
    if (cached) {
      signedMap[key] = cached;
    } else {
      missingKeys.push(key);
    }
  }

  if (missingKeys.length === 0) {
    return signedMap;
  }

  const admin = createAdminSupabaseClient();
  const chunks: string[][] = [];
  for (let i = 0; i < missingKeys.length; i += SIGN_BATCH_CHUNK_SIZE) {
    chunks.push(missingKeys.slice(i, i + SIGN_BATCH_CHUNK_SIZE));
  }

  const chunkResults = await Promise.allSettled(
    chunks.map((chunk) =>
      withTimeout(
        admin.storage
          .from(bucket)
          .createSignedUrls(chunk, READ_PRESIGN_TTL_SECONDS),
        SIGN_BATCH_TIMEOUT_MS,
      ),
    ),
  );

  for (const outcome of chunkResults) {
    if (outcome.status === "rejected") {
      console.error("Storage signed URL chunk failed:", outcome.reason);
      continue;
    }
    const { data, error } = outcome.value;
    if (error || !data) {
      console.error(
        `Failed to batch-sign storage URLs: ${error?.message ?? "unknown"}`,
      );
      continue;
    }

    for (const entry of data) {
      if (entry.path && entry.signedUrl && !entry.error) {
        signedMap[entry.path] = entry.signedUrl;
        writeCachedSignedUrl(`${bucket}:${entry.path}`, entry.signedUrl, nowMs);
      }
    }
  }
  return signedMap;
}
