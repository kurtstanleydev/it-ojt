import "server-only";
import {
  deleteR2Objects,
  listOldStorageObjectsByPrefix,
} from "@/lib/r2/delete";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const QUERY_CHUNK_SIZE = 40;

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

  for (let i = 0; i < fullKeys.length; i += QUERY_CHUNK_SIZE) {
    const chunk = fullKeys.slice(i, i + QUERY_CHUNK_SIZE);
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
  }

  for (let i = 0; i < thumbKeys.length; i += QUERY_CHUNK_SIZE) {
    const chunk = thumbKeys.slice(i, i + QUERY_CHUNK_SIZE);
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
  }

  return referenced;
}

async function collectReferencedAvatarKeys(keys: string[]): Promise<Set<string>> {
  const admin = createAdminSupabaseClient();
  const referenced = new Set<string>();
  for (let i = 0; i < keys.length; i += QUERY_CHUNK_SIZE) {
    const chunk = keys.slice(i, i + QUERY_CHUNK_SIZE);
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
  }
  return referenced;
}

export async function cleanupOrphanedR2Objects(
  olderThanHours = 24,
): Promise<OrphanCleanupSummary> {
  const [internKeys, feedKeys, avatarKeys] = await Promise.all([
    listOldStorageObjectsByPrefix("interns/", olderThanHours),
    listOldStorageObjectsByPrefix("feed/", olderThanHours),
    listOldStorageObjectsByPrefix("avatars/", olderThanHours),
  ]);

  const totalScanned = internKeys.length + feedKeys.length + avatarKeys.length;
  if (totalScanned === 0) {
    return { scanned: 0, orphaned: 0, deleted: 0, errorCount: 0 };
  }

  const [referencedIntern, referencedFeed, referencedAvatars] =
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
    ]);

  const orphans = [
    ...internKeys.filter((key) => !referencedIntern.has(key)),
    ...feedKeys.filter((key) => !referencedFeed.has(key)),
    ...avatarKeys.filter((key) => !referencedAvatars.has(key)),
  ];

  if (orphans.length === 0) {
    return {
      scanned: totalScanned,
      orphaned: 0,
      deleted: 0,
      errorCount: 0,
    };
  }

  const deleteResult = await deleteR2Objects(orphans);
  if (deleteResult.errors.length > 0) {
    console.error("Storage orphan cleanup partial errors:", deleteResult.errors);
  }

  return {
    scanned: totalScanned,
    orphaned: orphans.length,
    deleted: deleteResult.deleted.length,
    errorCount: deleteResult.errors.length,
  };
}
