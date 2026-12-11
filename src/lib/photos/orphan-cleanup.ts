import "server-only";
import { deleteR2Objects, listOldInternObjects } from "@/lib/r2/delete";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const QUERY_CHUNK_SIZE = 40;

export interface OrphanCleanupSummary {
  scanned: number;
  orphaned: number;
  deleted: number;
  errorCount: number;
}

export async function cleanupOrphanedR2Objects(
  olderThanHours = 24,
): Promise<OrphanCleanupSummary> {
  const candidateKeys = await listOldInternObjects(olderThanHours);
  if (candidateKeys.length === 0) {
    return { scanned: 0, orphaned: 0, deleted: 0, errorCount: 0 };
  }

  const admin = createAdminSupabaseClient();
  const referencedKeys = new Set<string>();

  // Partition full vs thumbnail keys so each PostgREST GET URI stays under ~5 KB
  // (preventing HTTP 414 Request-URI Too Large) and avoids querying the wrong column.
  const thumbKeys: string[] = [];
  const fullKeys: string[] = [];
  for (const key of candidateKeys) {
    if (key.endsWith("_thumb.webp")) {
      thumbKeys.push(key);
    } else {
      fullKeys.push(key);
    }
  }

  for (let i = 0; i < fullKeys.length; i += QUERY_CHUNK_SIZE) {
    const chunk = fullKeys.slice(i, i + QUERY_CHUNK_SIZE);
    const { data, error } = await admin
      .from("photos")
      .select("r2_key")
      .in("r2_key", chunk);

    if (error) {
      throw new Error(`Failed querying photos.r2_key: ${error.message}`);
    }
    for (const row of data ?? []) {
      referencedKeys.add(row.r2_key);
    }
  }

  for (let i = 0; i < thumbKeys.length; i += QUERY_CHUNK_SIZE) {
    const chunk = thumbKeys.slice(i, i + QUERY_CHUNK_SIZE);
    const { data, error } = await admin
      .from("photos")
      .select("thumb_r2_key")
      .in("thumb_r2_key", chunk);

    if (error) {
      throw new Error(`Failed querying photos.thumb_r2_key: ${error.message}`);
    }
    for (const row of data ?? []) {
      referencedKeys.add(row.thumb_r2_key);
    }
  }

  const orphans = candidateKeys.filter((key) => !referencedKeys.has(key));
  if (orphans.length === 0) {
    return {
      scanned: candidateKeys.length,
      orphaned: 0,
      deleted: 0,
      errorCount: 0,
    };
  }

  const deleteResult = await deleteR2Objects(orphans);
  if (deleteResult.errors.length > 0) {
    console.error("R2 orphan cleanup partial errors:", deleteResult.errors);
  }

  return {
    scanned: candidateKeys.length,
    orphaned: orphans.length,
    deleted: deleteResult.deleted.length,
    errorCount: deleteResult.errors.length,
  };
}
