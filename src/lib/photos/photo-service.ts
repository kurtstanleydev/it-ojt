import "server-only";
import { PHOTO_COLUMNS } from "@/lib/photos/photo-bulk-service";
import { deleteR2Objects } from "@/lib/r2/delete";
import { arePairedPhotoKeys } from "@/lib/r2/keys";
import { presignPhotoReadBatch } from "@/lib/r2/presign";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { toManilaDateParts } from "@/lib/time";
import type { CommitPhotoInput } from "@/lib/validators/media";
import type { UpdatePhotoInput } from "@/lib/validators/daily-log";
import { invalidateStorageUsageCache } from "@/lib/workspace/storage-usage";
import type { Database } from "@/types/database.types";

export {
  bulkDeletePhotoRecords,
  bulkUpdatePhotoRecords,
  mergePhotoTags,
  shiftTimestampToManilaDate,
  type BulkDeletePhotosResult,
  type BulkUpdatePhotosResult,
} from "@/lib/photos/photo-bulk-service";

type PhotoRow = Database["public"]["Tables"]["photos"]["Row"];

export type CommitPhotoResult =
  | { ok: true; photo: PhotoRow }
  | { ok: false; status: 400 | 403 | 500; error: string };

export type UpdatePhotoResult =
  | { ok: true; photo: PhotoRow; thumbUrl?: string; fullUrl?: string }
  | { ok: false; status: 400 | 403 | 404 | 409 | 500; error: string };

export type DeletePhotoResult =
  | { ok: true; deletedId: string }
  | { ok: false; status: 404 | 500; error: string };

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

  invalidateStorageUsageCache();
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

    const admin = createAdminSupabaseClient();
    const safeDeleteUnreferenced = async () => {
      const { data: refs } = await admin
        .from("photos")
        .select("r2_key, thumb_r2_key")
        .or(`r2_key.eq.${r2Key},thumb_r2_key.eq.${thumbR2Key}`)
        .limit(2);
      const referenced = new Set(
        (refs ?? []).flatMap((r) => [r.r2_key, r.thumb_r2_key]),
      );
      const unreferenced = [r2Key, thumbR2Key].filter((k) => !referenced.has(k));
      if (unreferenced.length === 0) return;
      const cleanup = await deleteR2Objects(unreferenced).catch((err) => {
        console.error("Failed cleaning replacement photo keys:", err);
        return null;
      });
      if (cleanup && cleanup.errors.length > 0) {
        console.error("Partial replacement photo cleanup errors:", cleanup.errors);
      }
    };

    const supabase = await createServerSupabaseClient();
    const { data: existing, error: fetchError } = await supabase
      .from("photos")
      .select("id, r2_key, thumb_r2_key, status")
      .eq("id", photoId)
      .eq("user_id", userId)
      .maybeSingle();

    if (fetchError) {
      console.error("Failed loading photo for replacement:", fetchError.message);
      await safeDeleteUnreferenced();
      return { ok: false, status: 500, error: "Unable to update photo details." };
    }

    if (!existing) {
      await safeDeleteUnreferenced();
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

    const { data: updated, error: updateError } = await admin
      .from("photos")
      .update(patch)
      .eq("id", photoId)
      .eq("user_id", userId)
      .eq("r2_key", existing.r2_key)
      .select(PHOTO_COLUMNS)
      .maybeSingle();

    if (updateError || !updated) {
      console.error("Failed replacing photo record:", updateError?.message);
      if (updateError?.code !== "23505") {
        await safeDeleteUnreferenced();
      }
      if (updateError?.code === "23505") {
        return {
          ok: false,
          status: 409,
          error: "Replacement photo keys are already in use.",
        };
      }
      return {
        ok: false,
        status: updateError ? 500 : 409,
        error: updateError
          ? "Unable to save replacement photo."
          : "This photo was modified concurrently. Please refresh and try again.",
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
    invalidateStorageUsageCache();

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
  invalidateStorageUsageCache();

  return { ok: true, deletedId: deletedRow.id };
}
