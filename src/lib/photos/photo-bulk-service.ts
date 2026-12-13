import "server-only";
import { deleteR2Objects } from "@/lib/r2/delete";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { MANILA_UTC_OFFSET, toManilaDateParts } from "@/lib/time";
import type { BulkUpdatePhotosInput } from "@/lib/validators/daily-log";
import { invalidateStorageUsageCache } from "@/lib/workspace/storage-usage";
import type { Database } from "@/types/database.types";

type PhotoRow = Database["public"]["Tables"]["photos"]["Row"];

export const PHOTO_COLUMNS =
  "id, user_id, r2_key, thumb_r2_key, captured_at, log_date, captured_hour, caption, tags, width, height, size_bytes, mime_type, status, reviewed_by, reviewed_at, review_note, created_at";

const MAX_PHOTO_TAGS = 10;
const BULK_UPDATE_CONCURRENCY = 8;

export function mergePhotoTags(
  existing: readonly string[],
  incoming: readonly string[],
  mode: "add" | "replace",
): string[] {
  const source = mode === "replace" ? incoming : [...existing, ...incoming];
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const raw of source) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(trimmed);
    if (merged.length >= MAX_PHOTO_TAGS) break;
  }
  return merged;
}

export function shiftTimestampToManilaDate(
  isoTimestamp: string,
  targetDate: string,
): { capturedAtIso: string; logDate: string; capturedHour: number } {
  const existing = new Date(isoTimestamp);
  const { timeHHmm } = toManilaDateParts(existing);
  const seconds = String(existing.getUTCSeconds()).padStart(2, "0");
  const hh = timeHHmm.slice(0, 2);
  const mm = timeHHmm.slice(2, 4);
  const shifted = new Date(
    `${targetDate}T${hh}:${mm}:${seconds}${MANILA_UTC_OFFSET}`,
  );
  const parts = toManilaDateParts(shifted);
  return {
    capturedAtIso: shifted.toISOString(),
    logDate: parts.logDate,
    capturedHour: parts.capturedHour,
  };
}

export type BulkUpdatePhotosResult =
  | { ok: true; photos: PhotoRow[] }
  | { ok: false; status: 400 | 404 | 500; error: string };

export type BulkDeletePhotosResult =
  | { ok: true; deletedIds: string[] }
  | { ok: false; status: 404 | 500; error: string };

export async function bulkUpdatePhotoRecords(
  userId: string,
  input: BulkUpdatePhotosInput,
): Promise<BulkUpdatePhotosResult> {
  const uniqueIds = [...new Set(input.photoIds)];
  const supabase = await createServerSupabaseClient();

  // Fast path: replace tags only across all owned photos in a single DB query.
  if (input.tagMode === "replace" && input.tags !== undefined && !input.targetDate) {
    const cleaned = mergePhotoTags([], input.tags, "replace");
    const { data, error } = await supabase
      .from("photos")
      .update({ tags: cleaned })
      .in("id", uniqueIds)
      .eq("user_id", userId)
      .select(PHOTO_COLUMNS);

    if (error) {
      console.error("Failed bulk tag replace:", error.message);
      return { ok: false, status: 500, error: "Unable to update photos." };
    }
    const updated = data ?? [];
    if (updated.length === 0) {
      return {
        ok: false,
        status: 404,
        error: "No owned photos matched your selection.",
      };
    }
    return { ok: true, photos: updated };
  }

  const { data: ownedRows, error: fetchError } = await supabase
    .from("photos")
    .select("id, captured_at, tags")
    .in("id", uniqueIds)
    .eq("user_id", userId);

  if (fetchError) {
    console.error("Failed loading photos for bulk update:", fetchError.message);
    return { ok: false, status: 500, error: "Unable to load selected photos." };
  }

  const rows = ownedRows ?? [];
  if (rows.length === 0) {
    return {
      ok: false,
      status: 404,
      error: "No owned photos matched your selection.",
    };
  }

  const updatedPhotos: PhotoRow[] = [];
  for (let i = 0; i < rows.length; i += BULK_UPDATE_CONCURRENCY) {
    const chunk = rows.slice(i, i + BULK_UPDATE_CONCURRENCY);
    const results = await Promise.all(
      chunk.map(async (row) => {
        const patch: Database["public"]["Tables"]["photos"]["Update"] = {};
        if (input.tagMode && input.tags !== undefined) {
          patch.tags = mergePhotoTags(row.tags, input.tags, input.tagMode);
        }
        if (input.targetDate) {
          const shifted = shiftTimestampToManilaDate(
            row.captured_at,
            input.targetDate,
          );
          patch.captured_at = shifted.capturedAtIso;
          patch.log_date = shifted.logDate;
          patch.captured_hour = shifted.capturedHour;
        }
        const { data, error } = await supabase
          .from("photos")
          .update(patch)
          .eq("id", row.id)
          .eq("user_id", userId)
          .select(PHOTO_COLUMNS)
          .maybeSingle();
        if (error) {
          console.error(`Failed bulk update on photo ${row.id}:`, error.message);
          return null;
        }
        return data;
      }),
    );

    for (const item of results) {
      if (item) updatedPhotos.push(item);
    }
  }

  if (updatedPhotos.length === 0) {
    return { ok: false, status: 500, error: "Unable to update selected photos." };
  }

  return { ok: true, photos: updatedPhotos };
}

export async function bulkDeletePhotoRecords(
  userId: string,
  photoIds: string[],
): Promise<BulkDeletePhotosResult> {
  const uniqueIds = [...new Set(photoIds)];
  const supabase = await createServerSupabaseClient();

  // Delete Postgres rows first to immediately revoke visibility & signed URL issuance.
  const { data: deletedRows, error: deleteError } = await supabase
    .from("photos")
    .delete()
    .in("id", uniqueIds)
    .eq("user_id", userId)
    .select("id, r2_key, thumb_r2_key");

  if (deleteError) {
    console.error("Failed bulk photo delete:", deleteError.message);
    return { ok: false, status: 500, error: "Unable to delete selected photos." };
  }

  const rows = deletedRows ?? [];
  if (rows.length === 0) {
    return {
      ok: false,
      status: 404,
      error: "No owned photos matched your selection.",
    };
  }

  const keysToDelete = rows.flatMap((row) => [row.r2_key, row.thumb_r2_key]);
  try {
    const storageRes = await deleteR2Objects(keysToDelete);
    if (storageRes.errors.length > 0) {
      console.error(
        "Partial storage deletion failure during bulk delete (will be swept by daily cron):",
        storageRes.errors,
      );
    }
  } catch (storageError) {
    console.error(
      "Storage deletion failed after bulk Postgres delete (will be swept by daily cron):",
      storageError,
    );
  }
  invalidateStorageUsageCache();

  return { ok: true, deletedIds: rows.map((row) => row.id) };
}
