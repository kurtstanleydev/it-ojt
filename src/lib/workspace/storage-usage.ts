import "server-only";
import { getStorageBucketName } from "@/lib/env";
import { deleteR2Objects } from "@/lib/r2/delete";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const SUPABASE_FREE_STORAGE_QUOTA_BYTES = 1024 * 1024 * 1024; // 1 GB
export const DOCS_STORAGE_BUCKET = "ojt-docs";
const PAGE_SIZE = 1000;
const STORAGE_USAGE_CACHE_TTL_MS = 5 * 60_000;
const STORAGE_USAGE_FALLBACK_TTL_MS = 15_000;

let cachedUsage: { data: WorkspaceStorageUsage; expiresAtMs: number } | null =
  null;
let inFlightUsage: Promise<WorkspaceStorageUsage> | null = null;
let usageCacheGeneration = 0;

export interface WorkspaceStorageUsage {
  officialBytes: number;
  officialCount: number;
  feedBytes: number;
  feedCount: number;
  avatarBytes: number;
  avatarCount: number;
  docsBytes: number;
  docsCount: number;
  totalBytes: number;
  quotaBytes: number;
  percentUsed: number;
  isExactStorageAccounting: boolean;
}

export function invalidateStorageUsageCache(): void {
  usageCacheGeneration += 1;
  cachedUsage = null;
}

async function sumTableBytes(
  table: "photos" | "feed_post_media",
): Promise<{ bytes: number; count: number }> {
  const admin = createAdminSupabaseClient();
  let bytes = 0;
  let count = 0;

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await admin
      .from(table)
      .select("size_bytes")
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      console.error(`Failed summing ${table} storage bytes:`, error.message);
      break;
    }

    const batch = data ?? [];
    for (const row of batch) {
      bytes += Number(row.size_bytes) || 0;
      count += 1;
    }
    if (batch.length < PAGE_SIZE) {
      break;
    }
  }

  return { bytes, count };
}

export async function getWorkspaceStorageUsage(): Promise<WorkspaceStorageUsage> {
  const nowMs = Date.now();
  if (cachedUsage && cachedUsage.expiresAtMs > nowMs) {
    return cachedUsage.data;
  }
  if (inFlightUsage) {
    return inFlightUsage;
  }

  const startGeneration = usageCacheGeneration;
  inFlightUsage = (async () => {
    const admin = createAdminSupabaseClient();
    const photosBucket = getStorageBucketName();

    const { data: rpcRows, error: rpcError } = await admin.rpc(
      "get_storage_usage_breakdown",
      {
        p_photos_bucket: photosBucket,
        p_docs_bucket: DOCS_STORAGE_BUCKET,
      },
    );

    if (!rpcError && Array.isArray(rpcRows) && rpcRows[0]) {
      const row = rpcRows[0];
      const officialBytes = Number(row.official_bytes) || 0;
      const feedBytes = Number(row.feed_bytes) || 0;
      const avatarBytes = Number(row.avatar_bytes) || 0;
      const docsBytes = Number(row.docs_bytes) || 0;
      const totalBytes = officialBytes + feedBytes + avatarBytes + docsBytes;
      const percentUsed = Math.min(
        100,
        Math.round((totalBytes / SUPABASE_FREE_STORAGE_QUOTA_BYTES) * 1000) / 10,
      );

      // Each uploaded photo/feed media stores full + thumb (2 objects); divide by 2 for photo count.
      const data: WorkspaceStorageUsage = {
        officialBytes,
        officialCount: Math.ceil((Number(row.official_objects) || 0) / 2),
        feedBytes,
        feedCount: Math.ceil((Number(row.feed_objects) || 0) / 2),
        avatarBytes,
        avatarCount: Number(row.avatar_objects) || 0,
        docsBytes,
        docsCount: Number(row.docs_objects) || 0,
        totalBytes,
        quotaBytes: SUPABASE_FREE_STORAGE_QUOTA_BYTES,
        percentUsed,
        isExactStorageAccounting: true,
      };
      if (usageCacheGeneration === startGeneration) {
        cachedUsage = {
          data,
          expiresAtMs: Date.now() + STORAGE_USAGE_CACHE_TTL_MS,
        };
      }
      return data;
    }

    const [official, feed] = await Promise.all([
      sumTableBytes("photos"),
      sumTableBytes("feed_post_media"),
    ]);

    const totalBytes = official.bytes + feed.bytes;
    const percentUsed = Math.min(
      100,
      Math.round((totalBytes / SUPABASE_FREE_STORAGE_QUOTA_BYTES) * 1000) / 10,
    );

    const data: WorkspaceStorageUsage = {
      officialBytes: official.bytes,
      officialCount: official.count,
      feedBytes: feed.bytes,
      feedCount: feed.count,
      avatarBytes: 0,
      avatarCount: 0,
      docsBytes: 0,
      docsCount: 0,
      totalBytes,
      quotaBytes: SUPABASE_FREE_STORAGE_QUOTA_BYTES,
      percentUsed,
      isExactStorageAccounting: false,
    };
    if (usageCacheGeneration === startGeneration) {
      cachedUsage = {
        data,
        expiresAtMs: Date.now() + STORAGE_USAGE_FALLBACK_TTL_MS,
      };
    }
    return data;
  })().finally(() => {
    inFlightUsage = null;
  });

  return inFlightUsage;
}

export interface PrunableFeedMediaPreview {
  olderThanDays: number;
  mediaCount: number;
  estimatedBytes: number;
}

export async function previewPrunableFeedMedia(
  olderThanDays: number,
): Promise<PrunableFeedMediaPreview> {
  const cutoffIso = new Date(
    Date.now() - olderThanDays * 24 * 60 * 60 * 1000,
  ).toISOString();
  const admin = createAdminSupabaseClient();

  let mediaCount = 0;
  let estimatedBytes = 0;

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await admin
      .from("feed_post_media")
      .select("size_bytes")
      .lt("created_at", cutoffIso)
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      console.error("Failed previewing prunable feed media:", error.message);
      break;
    }
    const batch = data ?? [];
    for (const row of batch) {
      mediaCount += 1;
      estimatedBytes += Number(row.size_bytes) || 0;
    }
    if (batch.length < PAGE_SIZE) break;
  }

  return { olderThanDays, mediaCount, estimatedBytes };
}

export interface PruneFeedMediaResult {
  ok: true;
  deletedCount: number;
  freedBytes: number;
}

export async function pruneOldFeedMedia(
  olderThanDays: number,
): Promise<PruneFeedMediaResult | { ok: false; error: string }> {
  const cutoffIso = new Date(
    Date.now() - olderThanDays * 24 * 60 * 60 * 1000,
  ).toISOString();
  const admin = createAdminSupabaseClient();

  const targets: Array<{
    id: string;
    r2_key: string;
    thumb_r2_key: string;
    size_bytes: number;
  }> = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await admin
      .from("feed_post_media")
      .select("id, r2_key, thumb_r2_key, size_bytes")
      .lt("created_at", cutoffIso)
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      console.error("Failed selecting feed media to prune:", error.message);
      return { ok: false, error: "Unable to query old feed media right now." };
    }
    const batch = data ?? [];
    targets.push(...batch);
    if (batch.length < PAGE_SIZE) break;
  }

  if (targets.length === 0) {
    return { ok: true, deletedCount: 0, freedBytes: 0 };
  }

  // Delete Postgres rows first so references are revoked immediately, then remove objects.
  const deletedTargets: typeof targets = [];
  let deleteFailed = false;
  for (let i = 0; i < targets.length; i += 200) {
    const slice = targets.slice(i, i + 200);
    const { error: deleteErr } = await admin
      .from("feed_post_media")
      .delete()
      .in(
        "id",
        slice.map((t) => t.id),
      );
    if (deleteErr) {
      console.error("Failed deleting feed_post_media rows:", deleteErr.message);
      deleteFailed = true;
      break;
    }
    deletedTargets.push(...slice);
  }

  if (deletedTargets.length > 0) {
    const keys = deletedTargets.flatMap((t) => [t.r2_key, t.thumb_r2_key]);
    try {
      const delRes = await deleteR2Objects(keys);
      if (delRes.errors.length > 0) {
        console.error("Partial storage delete errors during feed prune:", delRes.errors);
      }
    } catch (err) {
      console.error("Storage delete failed during feed prune (cron will sweep):", err);
    }
    invalidateStorageUsageCache();
  }

  if (deleteFailed) {
    return { ok: false, error: "Unable to prune all old feed media." };
  }

  const freedBytes = deletedTargets.reduce(
    (sum, t) => sum + (Number(t.size_bytes) || 0),
    0,
  );
  return { ok: true, deletedCount: deletedTargets.length, freedBytes };
}
