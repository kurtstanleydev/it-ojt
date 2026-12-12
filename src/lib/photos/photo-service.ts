import "server-only";
import { deleteR2Objects } from "@/lib/r2/delete";
import { arePairedPhotoKeys } from "@/lib/r2/keys";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { toManilaDateParts } from "@/lib/time";
import type { CommitPhotoInput } from "@/lib/validators/media";
import type { UpdatePhotoInput } from "@/lib/validators/daily-log";
import type { Database } from "@/types/database.types";

type PhotoRow = Database["public"]["Tables"]["photos"]["Row"];

export type CommitPhotoResult =
  | { ok: true; photo: PhotoRow }
  | { ok: false; status: 400 | 403 | 500; error: string };

export type UpdatePhotoResult =
  | { ok: true; photo: PhotoRow }
  | { ok: false; status: 400 | 404 | 500; error: string };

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
    .select("*")
    .single();

  if (insertError || !photo) {
    // Idempotent retry handling: if the same keys were already committed by this user,
    // never delete live stored images—return the existing record instead.
    if (insertError?.code === "23505") {
      const { data: existingPhoto } = await supabase
        .from("photos")
        .select("*")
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
  const { data: updated, error } = await query.select("*").maybeSingle();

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
