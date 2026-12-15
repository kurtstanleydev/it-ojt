import "server-only";
import {
  deleteBucketObjects,
  deleteR2Objects,
  listOldBucketObjectsByPrefix,
  listOldStorageObjectsByPrefix,
} from "@/lib/r2/delete";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  DOCS_STORAGE_BUCKET,
  invalidateStorageUsageCache,
} from "@/lib/workspace/storage-usage";

const QUERY_CHUNK_SIZE = 100;
const QUERY_CONCURRENCY = 5;

async function runChunked<T>(
  items: string[],
  worker: (chunk: string[]) => Promise<T>,
): Promise<T[]> {
  const chunks: string[][] = [];
  for (let i = 0; i < items.length; i += QUERY_CHUNK_SIZE) {
    chunks.push(items.slice(i, i + QUERY_CHUNK_SIZE));
  }
  const results: T[] = [];
  for (let i = 0; i < chunks.length; i += QUERY_CONCURRENCY) {
    const batch = chunks.slice(i, i + QUERY_CONCURRENCY);
    results.push(...(await Promise.all(batch.map(worker))));
  }
  return results;
}

export interface OrphanCleanupSummary {
  scanned: number;
  orphaned: number;
  deleted: number;
  errorCount: number;
}

async function collectReferencedKeys(
  table: "photos" | "feed_post_media",
  keys: string[],
): Promise<Set<string>> {
  const admin = createAdminSupabaseClient();
  const referenced = new Set<string>();

  const thumbKeys: string[] = [];
  const fullKeys: string[] = [];
  for (const key of keys) {
    if (key.endsWith("_thumb.webp")) {
      thumbKeys.push(key);
    } else {
      fullKeys.push(key);
    }
  }

  await Promise.all([
    runChunked(fullKeys, async (chunk) => {
      const { data, error } = await admin
        .from(table)
        .select("r2_key")
        .in("r2_key", chunk);
      if (error) {
        throw new Error(`Failed querying ${table}.r2_key: ${error.message}`);
      }
      for (const row of data ?? []) {
        referenced.add(row.r2_key);
      }
    }),
    runChunked(thumbKeys, async (chunk) => {
      const { data, error } = await admin
        .from(table)
        .select("thumb_r2_key")
        .in("thumb_r2_key", chunk);
      if (error) {
        throw new Error(`Failed querying ${table}.thumb_r2_key: ${error.message}`);
      }
      for (const row of data ?? []) {
        referenced.add(row.thumb_r2_key);
      }
    }),
  ]);

  return referenced;
}

async function collectReferencedAvatarKeys(keys: string[]): Promise<Set<string>> {
  const admin = createAdminSupabaseClient();
  const referenced = new Set<string>();
  await runChunked(keys, async (chunk) => {
    const { data, error } = await admin
      .from("profiles")
      .select("avatar_url")
      .in("avatar_url", chunk);
    if (error) {
      throw new Error(`Failed querying profiles.avatar_url: ${error.message}`);
    }
    for (const row of data ?? []) {
      if (row.avatar_url) referenced.add(row.avatar_url);
    }
  });
  return referenced;
}

async function collectReferencedDocKeys(keys: string[]): Promise<Set<string>> {
  const admin = createAdminSupabaseClient();
  const referenced = new Set<string>();
  let tableMissing = false;
  await runChunked(keys, async (chunk) => {
    if (tableMissing) return;
    const { data, error } = await admin
      .from("ojt_documents")
      .select("storage_key")
      .in("storage_key", chunk);
    if (error) {
      if (error.code === "42P01") {
        tableMissing = true;
        return;
      }
      throw new Error(`Failed querying ojt_documents.storage_key: ${error.message}`);
    }
    for (const row of data ?? []) {
      referenced.add(row.storage_key);
    }
  });
  // Fail safe: if ojt_documents table is unavailable, never delete PDFs as orphans.
  return tableMissing ? new Set(keys) : referenced;
}

export async function cleanupOrphanedR2Objects(
  olderThanHours = 24,
): Promise<OrphanCleanupSummary> {
  const [internKeys, feedKeys, avatarKeys, docKeys] = await Promise.all([
    listOldStorageObjectsByPrefix("interns/", olderThanHours),
    listOldStorageObjectsByPrefix("feed/", olderThanHours),
    listOldStorageObjectsByPrefix("avatars/", olderThanHours),
    listOldBucketObjectsByPrefix(DOCS_STORAGE_BUCKET, "docs/", olderThanHours).catch(
      (err) => {
        console.error("Failed listing ojt-docs objects for orphan sweep:", err);
        return [] as string[];
      },
    ),
  ]);

  const totalScanned =
    internKeys.length + feedKeys.length + avatarKeys.length + docKeys.length;
  if (totalScanned === 0) {
    return { scanned: 0, orphaned: 0, deleted: 0, errorCount: 0 };
  }

  const [referencedIntern, referencedFeed, referencedAvatars, referencedDocs] =
    await Promise.all([
      internKeys.length > 0
        ? collectReferencedKeys("photos", internKeys)
        : Promise.resolve(new Set<string>()),
      feedKeys.length > 0
        ? collectReferencedKeys("feed_post_media", feedKeys)
        : Promise.resolve(new Set<string>()),
      avatarKeys.length > 0
        ? collectReferencedAvatarKeys(avatarKeys)
        : Promise.resolve(new Set<string>()),
      docKeys.length > 0
        ? collectReferencedDocKeys(docKeys)
        : Promise.resolve(new Set<string>()),
    ]);

  const photoOrphans = [
    ...internKeys.filter((key) => !referencedIntern.has(key)),
    ...feedKeys.filter((key) => !referencedFeed.has(key)),
    ...avatarKeys.filter((key) => !referencedAvatars.has(key)),
  ];
  const docOrphans = docKeys.filter((key) => !referencedDocs.has(key));
  const totalOrphans = photoOrphans.length + docOrphans.length;

  if (totalOrphans === 0) {
    return {
      scanned: totalScanned,
      orphaned: 0,
      deleted: 0,
      errorCount: 0,
    };
  }

  const [photoDeleteResult, docDeleteResult] = await Promise.all([
    photoOrphans.length > 0
      ? deleteR2Objects(photoOrphans)
      : Promise.resolve({ deleted: [], errors: [] }),
    docOrphans.length > 0
      ? deleteBucketObjects(DOCS_STORAGE_BUCKET, docOrphans)
      : Promise.resolve({ deleted: [], errors: [] }),
  ]);

  const allErrors = [...photoDeleteResult.errors, ...docDeleteResult.errors];
  if (allErrors.length > 0) {
    console.error("Storage orphan cleanup partial errors:", allErrors);
  }

  const deletedCount =
    photoDeleteResult.deleted.length + docDeleteResult.deleted.length;
  if (deletedCount > 0) {
    invalidateStorageUsageCache();
  }

  return {
    scanned: totalScanned,
    orphaned: totalOrphans,
    deleted: deletedCount,
    errorCount: allErrors.length,
  };
}
