import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { cache } from "react";
import { hashInviteCodeAsync } from "@/lib/auth/invite";
import { getInviteBootstrapCode } from "@/lib/env";
import { isStoredAvatarKey } from "@/lib/photos/avatar-resolver";
import { deleteR2Objects } from "@/lib/r2/delete";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { ProfileRole } from "@/types/database.types";
import type {
  UpdateWorkspaceMemberInput,
  UpdateWorkspaceSettingsInput,
} from "@/lib/validators/settings";

export type AccentPreset = "cobalt" | "slate" | "emerald" | "amber" | "violet";

export const ACCENT_PRESETS = [
  "cobalt",
  "slate",
  "emerald",
  "amber",
  "violet",
] as const;

export const DEFAULT_PRESET_TAGS = [
  "Development",
  "Testing",
  "Documentation",
  "Meeting",
  "Support",
] as const;

export interface PublicWorkspaceSettings {
  workspace_name: string;
  timezone: string;
  default_required_hours: number;
  default_break_minutes: number;
  preset_tags: string[];
  organization_name: string;
  supervisor_name: string;
  accent_preset: AccentPreset;
}

const PUBLIC_SETTINGS_COLUMNS =
  "workspace_name, timezone, default_required_hours, default_break_minutes, preset_tags, organization_name, supervisor_name, accent_preset" as const;

const DEFAULT_PUBLIC_WORKSPACE_SETTINGS: PublicWorkspaceSettings = {
  workspace_name: "IT OJT Documentation",
  timezone: "Asia/Manila",
  default_required_hours: 486,
  default_break_minutes: 60,
  preset_tags: [...DEFAULT_PRESET_TAGS],
  organization_name: "",
  supervisor_name: "",
  accent_preset: "cobalt",
};

function isAccentPreset(value: unknown): value is AccentPreset {
  return (
    typeof value === "string" &&
    (ACCENT_PRESETS as readonly string[]).includes(value)
  );
}

function normalizePresetTags(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [...DEFAULT_PRESET_TAGS];
  }
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") {
      continue;
    }
    const trimmed = item.trim();
    if (!trimmed) {
      continue;
    }
    const key = trimmed.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    cleaned.push(trimmed);
  }
  return cleaned;
}

function normalizeSettingsRow(
  row: Partial<Record<keyof PublicWorkspaceSettings, unknown>> | null,
): PublicWorkspaceSettings {
  if (!row) {
    return {
      ...DEFAULT_PUBLIC_WORKSPACE_SETTINGS,
      preset_tags: [...DEFAULT_PRESET_TAGS],
    };
  }

  const workspaceName =
    typeof row.workspace_name === "string" && row.workspace_name.trim()
      ? row.workspace_name.trim()
      : DEFAULT_PUBLIC_WORKSPACE_SETTINGS.workspace_name;
  const timezone =
    typeof row.timezone === "string" && row.timezone.trim()
      ? row.timezone.trim()
      : DEFAULT_PUBLIC_WORKSPACE_SETTINGS.timezone;
  const requiredHours = Number(row.default_required_hours);
  const breakMinutes = Number(row.default_break_minutes);

  return {
    workspace_name: workspaceName,
    timezone,
    default_required_hours:
      Number.isFinite(requiredHours) && requiredHours > 0
        ? requiredHours
        : DEFAULT_PUBLIC_WORKSPACE_SETTINGS.default_required_hours,
    default_break_minutes:
      Number.isFinite(breakMinutes) && breakMinutes >= 0 && breakMinutes <= 480
        ? Math.round(breakMinutes)
        : DEFAULT_PUBLIC_WORKSPACE_SETTINGS.default_break_minutes,
    preset_tags:
      row.preset_tags !== undefined
        ? normalizePresetTags(row.preset_tags)
        : [...DEFAULT_PRESET_TAGS],
    organization_name:
      typeof row.organization_name === "string"
        ? row.organization_name.trim()
        : "",
    supervisor_name:
      typeof row.supervisor_name === "string"
        ? row.supervisor_name.trim()
        : "",
    accent_preset: isAccentPreset(row.accent_preset)
      ? row.accent_preset
      : DEFAULT_PUBLIC_WORKSPACE_SETTINGS.accent_preset,
  };
}

const WORKSPACE_SETTINGS_CACHE_TAG = "workspace-settings";
const SETTINGS_FETCH_TIMEOUT_MS = 2_500;
const MEMORY_SETTINGS_TTL_MS = 60_000;

let memorySettingsCache: {
  value: PublicWorkspaceSettings;
  expiresAtMs: number;
} | null = null;

const fetchWorkspaceSettingsCached = unstable_cache(
  async (): Promise<PublicWorkspaceSettings> => {
    const admin = createAdminSupabaseClient();
    const { data, error } = await admin
      .from("workspace_settings")
      .select(PUBLIC_SETTINGS_COLUMNS)
      .eq("id", 1)
      .abortSignal(AbortSignal.timeout(SETTINGS_FETCH_TIMEOUT_MS))
      .maybeSingle();

    if (!error && data) {
      return normalizeSettingsRow(data);
    }

    if (error && error.code === "42703") {
      // Fallback only when customization migration columns are not yet applied.
      const { data: legacyData, error: legacyError } = await admin
        .from("workspace_settings")
        .select("workspace_name, timezone, default_required_hours")
        .eq("id", 1)
        .abortSignal(AbortSignal.timeout(SETTINGS_FETCH_TIMEOUT_MS))
        .maybeSingle();

      if (!legacyError && legacyData) {
        return normalizeSettingsRow(legacyData);
      }
    }

    if (error) {
      // Throw so Next.js Data Cache does not cache transient DB error fallbacks.
      throw new Error(`Failed to load workspace settings: ${error.message}`);
    }

    return normalizeSettingsRow(null);
  },
  ["workspace-settings-v1"],
  {
    tags: [WORKSPACE_SETTINGS_CACHE_TAG],
    revalidate: 3600,
  },
);

export function invalidateWorkspaceSettingsCache(): void {
  memorySettingsCache = null;
  try {
    revalidateTag(WORKSPACE_SETTINGS_CACHE_TAG, "max");
  } catch {
    // No-op outside a Next.js request context (e.g., unit tests).
  }
}

export const getPublicWorkspaceSettings = cache(
  async (): Promise<PublicWorkspaceSettings> => {
    const now = Date.now();
    if (memorySettingsCache && memorySettingsCache.expiresAtMs > now) {
      return memorySettingsCache.value;
    }

    try {
      const value = await fetchWorkspaceSettingsCached();
      memorySettingsCache = {
        value,
        expiresAtMs: Date.now() + MEMORY_SETTINGS_TTL_MS,
      };
      return value;
    } catch (err) {
      console.error("Failed to load workspace settings:", err);
      return memorySettingsCache?.value ?? normalizeSettingsRow(null);
    }
  },
);

export type SettingsMutationResult =
  | { ok: true; settings: PublicWorkspaceSettings }
  | { ok: false; status: 400 | 500; error: string };

export async function updateWorkspaceSettings(
  input: UpdateWorkspaceSettingsInput,
): Promise<SettingsMutationResult> {
  const admin = createAdminSupabaseClient();
  const patch = {
    workspace_name: input.workspaceName,
    organization_name: input.organizationName,
    supervisor_name: input.supervisorName,
    default_required_hours: input.defaultRequiredHours,
    default_break_minutes: input.defaultBreakMinutes,
    accent_preset: input.accentPreset,
    preset_tags: input.presetTags,
  };

  const { data: updated, error } = await admin
    .from("workspace_settings")
    .update(patch)
    .eq("id", 1)
    .select(PUBLIC_SETTINGS_COLUMNS)
    .maybeSingle();

  if (error) {
    console.error("Failed to update workspace settings:", error.message);
    return {
      ok: false,
      status: 500,
      error: "Unable to save workspace settings.",
    };
  }

  if (updated) {
    const normalized = normalizeSettingsRow(updated);
    invalidateWorkspaceSettingsCache();
    return { ok: true, settings: normalized };
  }

  const bootstrapCode = getInviteBootstrapCode();
  if (!bootstrapCode) {
    return {
      ok: false,
      status: 500,
      error: "Workspace configuration has not been initialized yet.",
    };
  }

  const { data: inserted, error: insertError } = await admin
    .from("workspace_settings")
    .insert({
      id: 1,
      invite_code_hash: await hashInviteCodeAsync(bootstrapCode),
      ...patch,
    })
    .select(PUBLIC_SETTINGS_COLUMNS)
    .single();

  if (insertError?.code === "23505") {
    // Row was created concurrently; update settings without touching invite_code_hash.
    const { data: retried, error: retryErr } = await admin
      .from("workspace_settings")
      .update(patch)
      .eq("id", 1)
      .select(PUBLIC_SETTINGS_COLUMNS)
      .single();

    if (retryErr || !retried) {
      console.error("Failed to update workspace settings on retry:", retryErr?.message);
      return {
        ok: false,
        status: 500,
        error: "Unable to save workspace settings.",
      };
    }

    const normalized = normalizeSettingsRow(retried);
    invalidateWorkspaceSettingsCache();
    return { ok: true, settings: normalized };
  }

  if (insertError || !inserted) {
    console.error("Failed to initialize workspace settings:", insertError?.message);
    return {
      ok: false,
      status: 500,
      error: "Unable to save workspace settings.",
    };
  }

  const normalized = normalizeSettingsRow(inserted);
  invalidateWorkspaceSettingsCache();
  return { ok: true, settings: normalized };
}

export interface UpdatedWorkspaceMember {
  id: string;
  full_name: string;
  role: ProfileRole;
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

  if (input.role === "member" && target.role === "admin") {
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
    required_hours?: number;
    ojt_start_date?: string | null;
  } = {};

  if (input.role !== undefined) {
    patch.role = input.role;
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
    .select("id, full_name, role, ojt_start_date, required_hours")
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
      "Profile removed, but failed deleting Supabase Auth user:",
      authDeleteError.message,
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
      await admin.storage.from("ojt-docs").remove(docStorageKeys);
    } catch (docStorageErr) {
      console.error("Failed cleaning up member PDF docs (cron will sweep):", docStorageErr);
    }
  }

  return { ok: true, removedId: memberId, removedName: target.full_name };
}
