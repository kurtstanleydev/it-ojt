import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const SUPABASE_FREE_STORAGE_QUOTA_BYTES = 1024 * 1024 * 1024; // 1 GB
const PAGE_SIZE = 1000;
const STORAGE_USAGE_CACHE_TTL_MS = 60_000;

let cachedUsage: { data: WorkspaceStorageUsage; expiresAtMs: number } | null =
  null;
let inFlightUsage: Promise<WorkspaceStorageUsage> | null = null;

export interface WorkspaceStorageUsage {
  officialBytes: number;
  officialCount: number;
  feedBytes: number;
  feedCount: number;
  totalBytes: number;
  quotaBytes: number;
  percentUsed: number;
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

  inFlightUsage = (async () => {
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
      totalBytes,
      quotaBytes: SUPABASE_FREE_STORAGE_QUOTA_BYTES,
      percentUsed,
    };
    cachedUsage = { data, expiresAtMs: Date.now() + STORAGE_USAGE_CACHE_TTL_MS };
    return data;
  })().finally(() => {
    inFlightUsage = null;
  });

  return inFlightUsage;
}
