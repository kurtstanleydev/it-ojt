import "server-only";
import { deleteR2Objects, listOldInternObjects } from "@/lib/r2/delete";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const QUERY_CHUNK_SIZE = 200;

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

  for (let i = 0; i < candidateKeys.length; i += QUERY_CHUNK_SIZE) {
    const chunk = candidateKeys.slice(i, i + QUERY_CHUNK_SIZE);

    const [fullRes, thumbRes] = await Promise.all([
      admin.from("photos").select("r2_key").in("r2_key", chunk),
      admin.from("photos").select("thumb_r2_key").in("thumb_r2_key", chunk),
    ]);

    if (fullRes.error) {
      throw new Error(`Failed querying photos.r2_key: ${fullRes.error.message}`);
    }
    if (thumbRes.error) {
      throw new Error(
        `Failed querying photos.thumb_r2_key: ${thumbRes.error.message}`,
      );
    }

    for (const row of fullRes.data ?? []) {
      referencedKeys.add(row.r2_key);
    }
    for (const row of thumbRes.data ?? []) {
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
