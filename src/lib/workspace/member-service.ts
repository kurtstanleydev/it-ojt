import "server-only";
import { isStoredAvatarKey } from "@/lib/photos/avatar-resolver";
import { deleteBucketObjects, deleteR2Objects } from "@/lib/r2/delete";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { UpdateWorkspaceMemberInput } from "@/lib/validators/settings";
import {
  DOCS_STORAGE_BUCKET,
  invalidateStorageUsageCache,
} from "@/lib/workspace/storage-usage";
import type { ProfileRole } from "@/types/database.types";

export interface UpdatedWorkspaceMember {
  id: string;
  full_name: string;
  role: ProfileRole;
  enabled_modules: string[] | null;
  ojt_start_date: string | null;
  required_hours: number;
}

export type MemberMutationResult =
  | { ok: true; member: UpdatedWorkspaceMember }
  | { ok: false; status: 400 | 404 | 500; error: string };

export async function updateWorkspaceMemberByAdmin(
  memberId: string,
  input: UpdateWorkspaceMemberInput,
): Promise<MemberMutationResult> {
  const admin = createAdminSupabaseClient();

  const { data: target, error: targetError } = await admin
    .from("profiles")
    .select("id, full_name, role, ojt_start_date, required_hours")
    .eq("id", memberId)
    .maybeSingle();

  if (targetError) {
    console.error("Failed to look up member profile:", targetError.message);
    return { ok: false, status: 500, error: "Unable to look up teammate." };
  }

  if (!target) {
    return { ok: false, status: 404, error: "Teammate not found." };
  }

  if (
    input.role !== undefined &&
    input.role !== "admin" &&
    target.role === "admin"
  ) {
    const { count: adminCount, error: countError } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin");

    if (countError) {
      console.error("Failed to count workspace admins:", countError.message);
      return { ok: false, status: 500, error: "Unable to verify admin count." };
    }

    if ((adminCount ?? 0) <= 1) {
      return {
        ok: false,
        status: 400,
        error:
          "Cannot demote the last remaining admin. Promote another teammate first.",
      };
    }
  }

  const patch: {
    role?: ProfileRole;
    enabled_modules?: string[] | null;
    required_hours?: number;
    ojt_start_date?: string | null;
  } = {};

  if (input.role !== undefined) {
    patch.role = input.role;
  }
  if (input.enabledModules !== undefined) {
    patch.enabled_modules = input.enabledModules;
  }
  if (input.requiredHours !== undefined) {
    patch.required_hours = input.requiredHours;
  }
  if (input.ojtStartDate !== undefined) {
    patch.ojt_start_date = input.ojtStartDate;
  }

  const { data: updated, error: updateError } = await admin
    .from("profiles")
    .update(patch)
    .eq("id", memberId)
    .select("id, full_name, role, enabled_modules, ojt_start_date, required_hours")
    .single();

  if (updateError || !updated) {
    console.error("Failed to update workspace member:", updateError?.message);
    return { ok: false, status: 500, error: "Unable to update teammate." };
  }

  return {
    ok: true,
    member: {
      id: updated.id,
      full_name: updated.full_name,
      role: updated.role,
      enabled_modules: updated.enabled_modules ?? null,
      ojt_start_date: updated.ojt_start_date,
      required_hours: Number(updated.required_hours),
    },
  };
}

export type MemberRemoveResult =
  | { ok: true; removedId: string; removedName?: string }
  | { ok: false; status: 400 | 404 | 500; error: string };

async function listMemberStorageKeys(memberId: string): Promise<string[]> {
  const admin = createAdminSupabaseClient();
  const keys: string[] = [];

  async function collect(table: "photos" | "feed_post_media") {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await admin
        .from(table)
        .select("r2_key, thumb_r2_key")
        .eq("user_id", memberId)
        .order("id", { ascending: true })
        .range(from, from + 999);
      if (error) {
        console.error(
          `Failed collecting ${table} keys for member removal:`,
          error.message,
        );
        break;
      }
      const batch = data ?? [];
      for (const row of batch) {
        keys.push(row.r2_key, row.thumb_r2_key);
      }
      if (batch.length < 1000) break;
    }
  }

  await Promise.all([collect("photos"), collect("feed_post_media")]);
  return keys;
}

export async function removeWorkspaceMemberByAdmin(
  adminUserId: string,
  memberId: string,
): Promise<MemberRemoveResult> {
  if (memberId === adminUserId) {
    return {
      ok: false,
      status: 400,
      error: "You cannot remove your own account.",
    };
  }

  const admin = createAdminSupabaseClient();
  const { data: target, error: targetError } = await admin
    .from("profiles")
    .select("id, full_name, role, avatar_url")
    .eq("id", memberId)
    .maybeSingle();

  if (targetError) {
    console.error("Failed looking up member for removal:", targetError.message);
    return { ok: false, status: 500, error: "Unable to look up teammate." };
  }

  if (!target) {
    return { ok: false, status: 404, error: "Teammate not found." };
  }

  if (target.role === "admin") {
    const { count: adminCount, error: countError } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin");

    if (countError) {
      console.error("Failed counting admins before removal:", countError.message);
      return { ok: false, status: 500, error: "Unable to verify admin count." };
    }

    if ((adminCount ?? 0) <= 1) {
      return {
        ok: false,
        status: 400,
        error: "Cannot remove the last remaining workspace admin.",
      };
    }
  }

  const [storageKeys, docKeysRes] = await Promise.all([
    listMemberStorageKeys(memberId),
    admin.from("ojt_documents").select("storage_key").eq("user_id", memberId),
  ]);
  const docStorageKeys =
    docKeysRes.error?.code === "42P01"
      ? []
      : (docKeysRes.data ?? []).map((row) => row.storage_key);
  if (target.avatar_url && isStoredAvatarKey(target.avatar_url)) {
    storageKeys.push(target.avatar_url);
  }

  // Delete profile first so workspace access and cascading DB rows are revoked immediately.
  const { error: deleteProfileError } = await admin
    .from("profiles")
    .delete()
    .eq("id", memberId);

  if (deleteProfileError) {
    console.error("Failed deleting member profile:", deleteProfileError.message);
    return { ok: false, status: 500, error: "Unable to remove teammate." };
  }

  // Delete Supabase Auth account so existing sessions are terminated cleanly.
  const { error: authDeleteError } = await admin.auth.admin.deleteUser(memberId);
  if (authDeleteError) {
    console.error(
      "Profile removed, but failed deleting Supabase Auth user (applying fallback ban):",
      authDeleteError.message,
    );
    await admin.auth.admin
      .updateUserById(memberId, { ban_duration: "876000h" })
      .catch((banErr) =>
        console.error("Fallback auth user ban failed:", banErr),
      );
  }

  if (storageKeys.length > 0) {
    try {
      const storageRes = await deleteR2Objects(storageKeys);
      if (storageRes.errors.length > 0) {
        console.error(
          "Partial storage cleanup failure after member removal (daily cron will sweep):",
          storageRes.errors,
        );
      }
    } catch (storageError) {
      console.error(
        "Storage cleanup failed after member removal (daily cron will sweep):",
        storageError,
      );
    }
  }

  if (docStorageKeys.length > 0) {
    try {
      const docRes = await deleteBucketObjects(DOCS_STORAGE_BUCKET, docStorageKeys);
      if (docRes.errors.length > 0) {
        console.error("Partial member PDF doc cleanup errors:", docRes.errors);
      }
    } catch (docStorageErr) {
      console.error("Failed cleaning up member PDF docs (cron will sweep):", docStorageErr);
    }
  }

  if (storageKeys.length > 0 || docStorageKeys.length > 0) {
    invalidateStorageUsageCache();
  }

  return { ok: true, removedId: memberId, removedName: target.full_name };
}
