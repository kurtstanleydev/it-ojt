import "server-only";
import { getStorageBucketName } from "@/lib/env";
import { invalidateSignedUrlCache } from "@/lib/r2/presign";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const DELETE_BATCH_LIMIT = 1000;

export interface R2DeleteResult {
  deleted: string[];
  errors: Array<{ key: string; message: string }>;
}

export async function deleteBucketObjects(
  bucket: string,
  keys: string[],
): Promise<R2DeleteResult> {
  const uniqueKeys = [...new Set(keys.filter((key) => key.length > 0))];
  if (uniqueKeys.length === 0) {
    return { deleted: [], errors: [] };
  }

  if (bucket === getStorageBucketName()) {
    invalidateSignedUrlCache(uniqueKeys);
  }

  const admin = createAdminSupabaseClient();
  const deleted: string[] = [];
  const errors: Array<{ key: string; message: string }> = [];

  for (let i = 0; i < uniqueKeys.length; i += DELETE_BATCH_LIMIT) {
    const chunk = uniqueKeys.slice(i, i + DELETE_BATCH_LIMIT);
    const { data, error } = await admin.storage.from(bucket).remove(chunk);

    if (error) {
      for (const key of chunk) {
        errors.push({ key, message: error.message });
      }
      continue;
    }

    for (const item of data ?? []) {
      if (item.name) {
        deleted.push(item.name);
      }
    }
  }

  return { deleted, errors };
}

export async function deleteR2Objects(keys: string[]): Promise<R2DeleteResult> {
  return deleteBucketObjects(getStorageBucketName(), keys);
}

export async function listOldBucketObjectsByPrefix(
  bucket: string,
  prefix: string,
  olderThanHours = 24,
  now: Date = new Date(),
): Promise<string[]> {
  const admin = createAdminSupabaseClient();
  const cutoffMs = now.getTime() - olderThanHours * 60 * 60 * 1000;
  const oldKeys: string[] = [];

  let cursor: string | undefined;

  while (true) {
    const { data, error } = await admin.storage.from(bucket).listV2({
      prefix,
      limit: 1000,
      cursor,
    });

    if (error || !data) {
      throw new Error(
        `Failed to list storage objects (${bucket}/${prefix}) for cleanup: ${error?.message ?? "unknown"}`,
      );
    }

    for (const obj of data.objects) {
      const timestamp = obj.updated_at ?? obj.created_at;
      if (obj.name && timestamp && Date.parse(timestamp) < cutoffMs) {
        oldKeys.push(obj.name);
      }
    }

    if (!data.hasNext || !data.nextCursor) {
      break;
    }
    cursor = data.nextCursor;
  }

  return oldKeys;
}

export async function listOldStorageObjectsByPrefix(
  prefix: "interns/" | "feed/" | "avatars/",
  olderThanHours = 24,
  now: Date = new Date(),
): Promise<string[]> {
  return listOldBucketObjectsByPrefix(
    getStorageBucketName(),
    prefix,
    olderThanHours,
    now,
  );
}

export async function listOldInternObjects(
  olderThanHours = 24,
  now: Date = new Date(),
): Promise<string[]> {
  return listOldStorageObjectsByPrefix("interns/", olderThanHours, now);
}
