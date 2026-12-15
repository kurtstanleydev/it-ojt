import "server-only";
import { randomUUID } from "node:crypto";
import { getStorageBucketName } from "@/lib/env";
import {
  buildFeedObjectKeys,
  buildPhotoObjectKeys,
} from "@/lib/r2/keys";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const UPLOAD_PRESIGN_TTL_SECONDS = 300;
export const READ_PRESIGN_TTL_SECONDS = 86_400;

const SIGNED_URL_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const SIGNED_URL_MIN_MARGIN_SEC = 600;
const SIGNED_URL_CACHE_MAX_ENTRIES = 2500;
const SIGN_BATCH_CHUNK_SIZE = 100;
const SIGN_BATCH_TIMEOUT_MS = 6_000;
const signedUrlCache = new Map<string, { url: string; expiresAtMs: number }>();
const inFlightSigning = new Map<string, Promise<string | null>>();
let signedUrlCacheGeneration = 0;

export function isSignedUrlStillFresh(
  signedUrl: string,
  nowMs: number = Date.now(),
  minMarginSec: number = SIGNED_URL_MIN_MARGIN_SEC,
): boolean {
  let token: string | null = null;
  try {
    token = new URL(signedUrl).searchParams.get("token");
  } catch {
    return false;
  }
  if (!token) return false;
  try {
    const parts = token.split(".");
    if (parts.length < 2 || !parts[1]) return false;
    const payloadJson = Buffer.from(parts[1], "base64url").toString("utf8");
    const payload = JSON.parse(payloadJson) as { exp?: unknown };
    if (typeof payload.exp !== "number") return false;
    return payload.exp - nowMs / 1000 > minMarginSec;
  } catch {
    return false;
  }
}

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
  signedUrlCacheGeneration += 1;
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
  if (entry.expiresAtMs <= nowMs || !isSignedUrlStillFresh(entry.url, nowMs)) {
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
  if (signedUrlCache.has(cacheKey)) {
    signedUrlCache.delete(cacheKey);
  } else if (signedUrlCache.size >= SIGNED_URL_CACHE_MAX_ENTRIES) {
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

export async function presignFeedMediaUpload(request: {
  userId: string;
  yearMonth: string;
}): Promise<PresignUploadResponse> {
  const bucket = getStorageBucketName();
  const admin = createAdminSupabaseClient();
  const mediaId = randomUUID();
  const { r2Key, thumbR2Key } = buildFeedObjectKeys(
    request.userId,
    request.yearMonth,
    mediaId,
  );

  const [fullRes, thumbRes] = await Promise.all([
    admin.storage.from(bucket).createSignedUploadUrl(r2Key),
    admin.storage.from(bucket).createSignedUploadUrl(thumbR2Key),
  ]);

  if (fullRes.error || !fullRes.data) {
    throw new Error(
      `Failed to create signed upload URL for feed image: ${fullRes.error?.message ?? "unknown"}`,
    );
  }
  if (thumbRes.error || !thumbRes.data) {
    throw new Error(
      `Failed to create signed upload URL for feed thumbnail: ${thumbRes.error?.message ?? "unknown"}`,
    );
  }

  return {
    bucket,
    photoId: mediaId,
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
  const keysToFetch: string[] = [];
  const awaitedInFlight: Array<{ key: string; promise: Promise<string | null> }> = [];

  for (const key of uniqueKeys) {
    const cacheKey = `${bucket}:${key}`;
    const cached = readCachedSignedUrl(cacheKey, nowMs);
    if (cached) {
      signedMap[key] = cached;
      continue;
    }
    const existingPromise = inFlightSigning.get(cacheKey);
    if (existingPromise) {
      awaitedInFlight.push({ key, promise: existingPromise });
      continue;
    }
    keysToFetch.push(key);
  }

  const fetchNewKeysPromise = (async () => {
    if (keysToFetch.length === 0) {
      return;
    }

    const admin = createAdminSupabaseClient();
    const chunks: string[][] = [];
    for (let i = 0; i < keysToFetch.length; i += SIGN_BATCH_CHUNK_SIZE) {
      chunks.push(keysToFetch.slice(i, i + SIGN_BATCH_CHUNK_SIZE));
    }

    const resolvers = new Map<string, (url: string | null) => void>();
    for (const key of keysToFetch) {
      const cacheKey = `${bucket}:${key}`;
      const p = new Promise<string | null>((resolve) => {
        resolvers.set(key, resolve);
      });
      inFlightSigning.set(cacheKey, p);
    }

    const startGeneration = signedUrlCacheGeneration;
    try {
      await Promise.allSettled(
        chunks.map(async (chunk) => {
          try {
            const { data, error } = await withTimeout(
              admin.storage
                .from(bucket)
                .createSignedUrls(chunk, READ_PRESIGN_TTL_SECONDS),
              SIGN_BATCH_TIMEOUT_MS,
            );
            if (error || !data) {
              console.error(
                `Failed to batch-sign storage URLs: ${error?.message ?? "unknown"}`,
              );
              return;
            }
            for (const entry of data) {
              if (entry.path && entry.signedUrl && !entry.error) {
                signedMap[entry.path] = entry.signedUrl;
                if (signedUrlCacheGeneration === startGeneration) {
                  writeCachedSignedUrl(
                    `${bucket}:${entry.path}`,
                    entry.signedUrl,
                    nowMs,
                  );
                }
                resolvers.get(entry.path)?.(entry.signedUrl);
                resolvers.delete(entry.path);
              }
            }
          } catch (reason) {
            console.error("Storage signed URL chunk failed:", reason);
          } finally {
            for (const key of chunk) {
              const pendingResolve = resolvers.get(key);
              if (pendingResolve) {
                pendingResolve(null);
                resolvers.delete(key);
              }
              inFlightSigning.delete(`${bucket}:${key}`);
            }
          }
        }),
      );
    } finally {
      for (const [key, resolve] of resolvers.entries()) {
        resolve(null);
        inFlightSigning.delete(`${bucket}:${key}`);
      }
      for (const key of keysToFetch) {
        inFlightSigning.delete(`${bucket}:${key}`);
      }
    }
  })();

  const awaitExistingPromise = (async () => {
    if (awaitedInFlight.length === 0) {
      return;
    }
    const settled = await Promise.all(
      awaitedInFlight.map(async ({ key, promise }) => ({
        key,
        url: await promise,
      })),
    );
    for (const { key, url } of settled) {
      if (url) {
        signedMap[key] = url;
      }
    }
  })();

  await Promise.all([fetchNewKeysPromise, awaitExistingPromise]);

  return signedMap;
}
