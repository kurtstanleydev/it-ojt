import "server-only";
import { getStorageBucketName } from "@/lib/env";
import {
  buildAvatarStorageKey,
  isOwnedAvatarKey,
  isStoredAvatarKey,
  resolveAvatarUrl,
} from "@/lib/photos/avatar-resolver";
import {
  mergeUserUiPreferences,
  parseUserUiPreferences,
  type UiPreferencesPatch,
  type UserUiPreferences,
} from "@/lib/preferences/ui-preferences";
import { deleteR2Objects } from "@/lib/r2/delete";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { UpdateProfileInput } from "@/lib/validators/settings";
import { invalidateStorageUsageCache } from "@/lib/workspace/storage-usage";
import type { Json } from "@/types/database.types";

const PROFILE_COLUMNS =
  "id, full_name, avatar_url, headline, bio, school_name, program_section, student_id, adviser_name, role, ojt_start_date, required_hours, ui_preferences, created_at";
const PROFILE_FALLBACK_COLUMNS =
  "id, full_name, avatar_url, headline, bio, role, ojt_start_date, required_hours, created_at";

export async function updateProfileSettings(
  userId: string,
  input: UpdateProfileInput,
): Promise<
  | { ok: true; profile: Record<string, unknown> }
  | { ok: false; status: 500; error: string }
> {
  const supabase = await createServerSupabaseClient();
  const prevPatch = {
    full_name: input.fullName,
    ojt_start_date: input.ojtStartDate,
    required_hours: input.requiredHours,
    ...(input.headline !== undefined ? { headline: input.headline } : {}),
    ...(input.bio !== undefined ? { bio: input.bio } : {}),
  };
  const fullPatch = {
    ...prevPatch,
    ...(input.schoolName !== undefined ? { school_name: input.schoolName } : {}),
    ...(input.programSection !== undefined
      ? { program_section: input.programSection }
      : {}),
    ...(input.studentId !== undefined ? { student_id: input.studentId } : {}),
    ...(input.adviserName !== undefined ? { adviser_name: input.adviserName } : {}),
  };

  const { data: profile, error } = await supabase
    .from("profiles")
    .update(fullPatch)
    .eq("id", userId)
    .select(PROFILE_COLUMNS)
    .single();

  if (error?.code === "42703") {
    const fallback = await supabase
      .from("profiles")
      .update(prevPatch)
      .eq("id", userId)
      .select(PROFILE_FALLBACK_COLUMNS)
      .single();
    if (!fallback.error && fallback.data) {
      return { ok: true, profile: fallback.data as Record<string, unknown> };
    }
    console.error("Failed to update profile:", fallback.error?.message);
    return { ok: false, status: 500, error: "Unable to save profile settings." };
  }

  if (error || !profile) {
    console.error("Failed to update profile:", error?.message);
    return { ok: false, status: 500, error: "Unable to save profile settings." };
  }
  return { ok: true, profile: profile as Record<string, unknown> };
}

export async function presignProfileAvatarUpload(
  userId: string,
): Promise<
  | { ok: true; bucket: string; key: string; token: string }
  | { ok: false; status: 500; error: string }
> {
  const bucket = getStorageBucketName();
  const key = buildAvatarStorageKey(userId);
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUploadUrl(key);

  if (error || !data?.token) {
    console.error("Failed presigning avatar upload:", error?.message);
    return {
      ok: false,
      status: 500,
      error: "Unable to prepare avatar upload right now.",
    };
  }
  return { ok: true, bucket, key, token: data.token };
}

export async function commitProfileAvatar(
  userId: string,
  previousAvatarUrl: string | null,
  avatarKey: string,
): Promise<
  | { ok: true; avatarUrl: string | null }
  | { ok: false; status: 403 | 500; error: string }
> {
  if (!isOwnedAvatarKey(userId, avatarKey)) {
    return {
      ok: false,
      status: 403,
      error: "Uploaded avatar key does not match your account.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: avatarKey })
    .eq("id", userId);
  if (error) {
    console.error("Failed saving profile avatar:", error.message);
    await deleteR2Objects([avatarKey]).catch(() => undefined);
    return { ok: false, status: 500, error: "Unable to save profile photo." };
  }
  if (
    previousAvatarUrl &&
    isStoredAvatarKey(previousAvatarUrl) &&
    previousAvatarUrl !== avatarKey
  ) {
    await deleteR2Objects([previousAvatarUrl]).catch(() => undefined);
  }
  invalidateStorageUsageCache();
  return { ok: true, avatarUrl: await resolveAvatarUrl(avatarKey) };
}

export async function removeProfileAvatar(
  userId: string,
  previousAvatarUrl: string | null,
): Promise<{ ok: true } | { ok: false; status: 500; error: string }> {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: null })
    .eq("id", userId);
  if (error) {
    console.error("Failed removing profile avatar:", error.message);
    return { ok: false, status: 500, error: "Unable to remove profile photo." };
  }
  if (previousAvatarUrl && isStoredAvatarKey(previousAvatarUrl)) {
    await deleteR2Objects([previousAvatarUrl]).catch(() => undefined);
    invalidateStorageUsageCache();
  }
  return { ok: true };
}

export async function updateProfileUiPreferences(
  userId: string,
  rawCurrentPreferences: unknown,
  patch: UiPreferencesPatch,
): Promise<
  | { ok: true; preferences: UserUiPreferences; persisted: boolean }
  | { ok: false; status: 500; error: string }
> {
  const current = parseUserUiPreferences(rawCurrentPreferences);
  const merged = mergeUserUiPreferences(current, patch);

  const supabase = await createServerSupabaseClient();
  // Prefer atomic PostgreSQL JSONB || merge RPC to avoid concurrent lost updates.
  const { data: atomicData, error: rpcError } = await supabase.rpc(
    "merge_user_ui_preferences",
    { p_patch: patch as unknown as Json },
  );

  if (!rpcError && atomicData && typeof atomicData === "object") {
    return {
      ok: true,
      preferences: parseUserUiPreferences(atomicData),
      persisted: true,
    };
  }

  // Graceful fallback when migration defining merge_user_ui_preferences isn't applied yet.
  const { error } = await supabase
    .from("profiles")
    .update({ ui_preferences: merged as unknown as Json })
    .eq("id", userId);

  if (error) {
    if (error.code === "42703") {
      return { ok: true, preferences: merged, persisted: false };
    }
    console.error("Failed to save UI preferences:", error.message);
    return { ok: false, status: 500, error: "Unable to save UI preferences." };
  }
  return { ok: true, preferences: merged, persisted: true };
}
