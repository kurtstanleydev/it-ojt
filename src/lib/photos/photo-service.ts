import "server-only";
import { deleteR2Objects } from "@/lib/r2/delete";
import { arePairedPhotoKeys } from "@/lib/r2/keys";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { MANILA_UTC_OFFSET, toManilaDateParts } from "@/lib/time";
import type { CommitPhotoInput } from "@/lib/validators/media";
import type {
  BulkUpdatePhotosInput,
  UpdatePhotoInput,
} from "@/lib/validators/daily-log";
import type { Database } from "@/types/database.types";

type PhotoRow = Database["public"]["Tables"]["photos"]["Row"];

export type CommitPhotoResult =
  | { ok: true; photo: PhotoRow }
  | { ok: false; status: 400 | 403 | 500; error: string };

export type UpdatePhotoResult =
  | { ok: true; photo: PhotoRow; thumbUrl?: string; fullUrl?: string }
  | { ok: false; status: 400 | 403 | 404 | 500; error: string };

export type DeletePhotoResult =
  | { ok: true; deletedId: string }
  | { ok: false; status: 404 | 500; error: string };

const PHOTO_COLUMNS =
  "id, user_id, r2_key, thumb_r2_key, captured_at, log_date, captured_hour, caption, tags, width, height, size_bytes, mime_type, status, reviewed_by, reviewed_at, review_note, created_at";

export async function commitPhotoRecord(
  userId: string,
  input: CommitPhotoInput,
  isAdmin = false,
): Promise<CommitPhotoResult> {
  if (!arePairedPhotoKeys(userId, input.r2Key, input.thumbR2Key)) {
    return {
      ok: false,
      status: 403,
      error: "Uploaded photo keys do not match your account.",
    };
  }

  const capturedDate = new Date(input.capturedAt);
  if (Number.isNaN(capturedDate.getTime())) {
    return { ok: false, status: 400, error: "Invalid capture timestamp." };
  }

  const { logDate, capturedHour } = toManilaDateParts(capturedDate);
  const supabase = await createServerSupabaseClient();
  const nowIso = new Date().toISOString();

  const { data: photo, error: insertError } = await supabase
    .from("photos")
    .insert({
      user_id: userId,
      r2_key: input.r2Key,
      thumb_r2_key: input.thumbR2Key,
      captured_at: capturedDate.toISOString(),
      log_date: logDate,
      captured_hour: capturedHour,
      caption: input.caption,
      tags: input.tags,
      width: input.width ?? null,
      height: input.height ?? null,
      size_bytes: input.sizeBytes,
      mime_type: input.mimeType,
      status: isAdmin ? "approved" : "pending",
      reviewed_by: isAdmin ? userId : null,
      reviewed_at: isAdmin ? nowIso : null,
      review_note: "",
    })
    .select(PHOTO_COLUMNS)
    .single();

  if (insertError || !photo) {
    // Idempotent retry handling: if the same keys were already committed by this user,
    // never delete live stored images—return the existing record instead.
    if (insertError?.code === "23505") {
      const { data: existingPhoto } = await supabase
        .from("photos")
        .select(PHOTO_COLUMNS)
        .eq("user_id", userId)
        .eq("r2_key", input.r2Key)
        .maybeSingle();

      if (existingPhoto) {
        return { ok: true, photo: existingPhoto };
      }

      return {
        ok: false,
        status: 403,
        error: "This photo has already been saved.",
      };
    }

    console.error("Failed to commit photo record:", insertError?.message);
    try {
      await deleteR2Objects([input.r2Key, input.thumbR2Key]);
    } catch (cleanupError) {
      console.error(
        "Immediate R2 cleanup failed after DB insert error:",
        { r2Key: input.r2Key, thumbR2Key: input.thumbR2Key },
        cleanupError,
      );
    }
    return {
      ok: false,
      status: 500,
      error: "Unable to save photo details. Please retry this upload.",
    };
  }

  return { ok: true, photo };
}

export async function updatePhotoRecord(
  userId: string,
  photoId: string,
  input: UpdatePhotoInput,
  isAdmin = false,
): Promise<UpdatePhotoResult> {
  const patch: Database["public"]["Tables"]["photos"]["Update"] = {};

  if (input.caption !== undefined) {
    patch.caption = input.caption;
  }
  if (input.tags !== undefined) {
    patch.tags = input.tags;
  }
  if (input.capturedAt !== undefined) {
    const parsedDate = new Date(input.capturedAt);
    if (Number.isNaN(parsedDate.getTime())) {
      return { ok: false, status: 400, error: "Invalid capture timestamp." };
    }
    const { logDate, capturedHour } = toManilaDateParts(parsedDate);
    patch.captured_at = parsedDate.toISOString();
    patch.log_date = logDate;
    patch.captured_hour = capturedHour;
  }

  if (input.replacement) {
    const { r2Key, thumbR2Key, width, height, sizeBytes, mimeType } =
      input.replacement;

    if (!arePairedPhotoKeys(userId, r2Key, thumbR2Key)) {
      return {
        ok: false,
        status: 403,
        error: "Replacement photo keys do not match your account.",
      };
    }

    const supabase = await createServerSupabaseClient();
    const { data: existing, error: fetchError } = await supabase
      .from("photos")
      .select("id, r2_key, thumb_r2_key, status")
      .eq("id", photoId)
      .eq("user_id", userId)
      .maybeSingle();

    if (fetchError) {
      console.error("Failed loading photo for replacement:", fetchError.message);
      await deleteR2Objects([r2Key, thumbR2Key]).catch(() => undefined);
      return { ok: false, status: 500, error: "Unable to update photo details." };
    }

    if (!existing) {
      await deleteR2Objects([r2Key, thumbR2Key]).catch(() => undefined);
      return {
        ok: false,
        status: 404,
        error: "Photo not found or you do not have permission to edit it.",
      };
    }

    const nowIso = new Date().toISOString();
    patch.r2_key = r2Key;
    patch.thumb_r2_key = thumbR2Key;
    patch.width = width ?? null;
    patch.height = height ?? null;
    patch.size_bytes = sizeBytes;
    patch.mime_type = mimeType;
    patch.status = isAdmin ? "approved" : "pending";
    patch.reviewed_by = isAdmin ? userId : null;
    patch.reviewed_at = isAdmin ? nowIso : null;
    patch.review_note = "";

    const admin = createAdminSupabaseClient();
    const { data: updated, error: updateError } = await admin
      .from("photos")
      .update(patch)
      .eq("id", photoId)
      .eq("user_id", userId)
      .select(PHOTO_COLUMNS)
      .maybeSingle();

    if (updateError || !updated) {
      console.error("Failed replacing photo record:", updateError?.message);
      if (updateError?.code !== "23505") {
        await deleteR2Objects([r2Key, thumbR2Key]).catch(() => undefined);
      }
      return {
        ok: false,
        status: updateError ? 500 : 404,
        error: updateError
          ? "Unable to save replacement photo."
          : "Photo not found or you do not have permission to edit it.",
      };
    }

    const oldKeys = [existing.r2_key, existing.thumb_r2_key].filter(
      (key) => key !== updated.r2_key && key !== updated.thumb_r2_key,
    );
    if (oldKeys.length > 0) {
      try {
        await deleteR2Objects(oldKeys);
      } catch (cleanupError) {
        console.error(
          "Old storage object cleanup failed after photo replacement (will be swept by daily cron):",
          cleanupError,
        );
      }
    }

    let thumbUrl: string | undefined;
    let fullUrl: string | undefined;
    try {
      const signed = await presignPhotoReadBatch([
        updated.thumb_r2_key,
        updated.r2_key,
      ]);
      thumbUrl = signed[updated.thumb_r2_key];
      fullUrl = signed[updated.r2_key];
    } catch (signError) {
      console.error("Failed signing replacement photo URLs:", signError);
    }

    return { ok: true, photo: updated, thumbUrl, fullUrl };
  }

  if (input.resubmit) {
    patch.status = "pending";
    patch.review_note = "";
    patch.reviewed_by = null;
    patch.reviewed_at = null;
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, status: 400, error: "No changes provided." };
  }

  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("photos")
    .update(patch)
    .eq("id", photoId)
    .eq("user_id", userId);
  if (input.resubmit) {
    query = query.eq("status", "rejected");
  }
  const { data: updated, error } = await query.select(PHOTO_COLUMNS).maybeSingle();

  if (error) {
    console.error("Failed to update photo record:", error.message);
    return { ok: false, status: 500, error: "Unable to update photo details." };
  }

  if (!updated) {
    return {
      ok: false,
      status: 404,
      error: "Photo not found or you do not have permission to edit it.",
    };
  }

  return { ok: true, photo: updated };
}

export async function deletePhotoRecord(
  userId: string,
  photoId: string,
): Promise<DeletePhotoResult> {
  const supabase = await createServerSupabaseClient();

  // Delete Postgres row first to immediately revoke gallery & signed URL visibility.
  const { data: deletedRow, error: deleteError } = await supabase
    .from("photos")
    .delete()
    .eq("id", photoId)
    .eq("user_id", userId)
    .select("id, r2_key, thumb_r2_key")
    .maybeSingle();

  if (deleteError) {
    console.error("Failed to delete photo record:", deleteError.message);
    return {
      ok: false,
      status: 500,
      error: "Unable to delete photo right now.",
    };
  }

  if (!deletedRow) {
    return {
      ok: false,
      status: 404,
      error: "Photo not found or you do not have permission to delete it.",
    };
  }

  try {
    const r2Result = await deleteR2Objects([
      deletedRow.r2_key,
      deletedRow.thumb_r2_key,
    ]);
    if (r2Result.errors.length > 0) {
      console.error(
        "Partial R2 object deletion failure (will be swept by daily cron):",
        r2Result.errors,
      );
    }
  } catch (r2Error) {
    console.error(
      "R2 deletion failed after Postgres delete (will be swept by daily cron):",
      { r2Key: deletedRow.r2_key, thumbR2Key: deletedRow.thumb_r2_key },
      r2Error,
    );
  }

  return { ok: true, deletedId: deletedRow.id };
}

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

  return { ok: true, deletedIds: rows.map((row) => row.id) };
}
