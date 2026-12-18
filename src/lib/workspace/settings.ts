import "server-only";
import { randomUUID } from "node:crypto";
import { revalidateTag, unstable_cache } from "next/cache";
import { cache } from "react";
import { hashInviteCodeAsync } from "@/lib/auth/invite";
import { getInviteBootstrapCode } from "@/lib/env";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type {
  UpdateWorkspaceAnnouncementInput,
  UpdateWorkspaceSettingsInput,
} from "@/lib/validators/settings";
import {
  normalizeAnnouncementFromRow,
  type WorkspaceAnnouncement,
} from "@/lib/workspace/announcement";

export {
  removeWorkspaceMemberByAdmin,
  updateWorkspaceMemberByAdmin,
  type MemberMutationResult,
  type MemberRemoveResult,
  type UpdatedWorkspaceMember,
} from "@/lib/workspace/member-service";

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
  announcement: WorkspaceAnnouncement | null;
}

const PUBLIC_SETTINGS_BASE_COLUMNS =
  "workspace_name, timezone, default_required_hours, default_break_minutes, preset_tags, organization_name, supervisor_name, accent_preset" as const;

const PUBLIC_SETTINGS_COLUMNS =
  `${PUBLIC_SETTINGS_BASE_COLUMNS}, announcement_id, announcement_title, announcement_message, announcement_tone, announcement_expires_at, announcement_updated_at` as const;

const DEFAULT_PUBLIC_WORKSPACE_SETTINGS: PublicWorkspaceSettings = {
  workspace_name: "IT OJT Documentation",
  timezone: "Asia/Manila",
  default_required_hours: 486,
  default_break_minutes: 60,
  preset_tags: [...DEFAULT_PRESET_TAGS],
  organization_name: "",
  supervisor_name: "",
  accent_preset: "cobalt",
  announcement: null,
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
  row: Record<string, unknown> | null,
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
    announcement: normalizeAnnouncementFromRow(row),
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
      // Fallback when newer columns (announcement or customization) are not yet applied.
      const { data: baseData, error: baseError } = await admin
        .from("workspace_settings")
        .select(PUBLIC_SETTINGS_BASE_COLUMNS)
        .eq("id", 1)
        .abortSignal(AbortSignal.timeout(SETTINGS_FETCH_TIMEOUT_MS))
        .maybeSingle();

      if (!baseError && baseData) {
        return normalizeSettingsRow(baseData);
      }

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

export function invalidateWorkspaceSettingsCache(
  nextValue?: PublicWorkspaceSettings,
): void {
  memorySettingsCache = nextValue
    ? { value: nextValue, expiresAtMs: Date.now() + MEMORY_SETTINGS_TTL_MS }
    : null;
  try {
    revalidateTag(WORKSPACE_SETTINGS_CACHE_TAG, { expire: 0 });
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
    invalidateWorkspaceSettingsCache(normalized);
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
    invalidateWorkspaceSettingsCache(normalized);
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
  invalidateWorkspaceSettingsCache(normalized);
  return { ok: true, settings: normalized };
}

export async function updateWorkspaceAnnouncement(
  input: UpdateWorkspaceAnnouncementInput,
): Promise<SettingsMutationResult> {
  const admin = createAdminSupabaseClient();
  const nowIso = new Date().toISOString();
  const { data, error } = await admin
    .from("workspace_settings")
    .update({
      announcement_id: randomUUID(),
      announcement_title: input.title,
      announcement_message: input.message,
      announcement_tone: input.tone,
      announcement_expires_at: input.expiresAt,
      announcement_updated_at: nowIso,
    })
    .eq("id", 1)
    .select(PUBLIC_SETTINGS_COLUMNS)
    .maybeSingle();

  if (error || !data) {
    console.error("Failed to publish announcement:", error?.message);
    return {
      ok: false,
      status: 500,
      error: "Unable to publish announcement right now.",
    };
  }

  const normalized = normalizeSettingsRow(data);
  invalidateWorkspaceSettingsCache(normalized);
  return { ok: true, settings: normalized };
}

export async function clearWorkspaceAnnouncement(): Promise<SettingsMutationResult> {
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("workspace_settings")
    .update({
      announcement_id: null,
      announcement_title: "",
      announcement_message: "",
      announcement_tone: "info",
      announcement_expires_at: null,
      announcement_updated_at: new Date().toISOString(),
    })
    .eq("id", 1)
    .select(PUBLIC_SETTINGS_COLUMNS)
    .maybeSingle();

  if (error || !data) {
    console.error("Failed to clear announcement:", error?.message);
    return {
      ok: false,
      status: 500,
      error: "Unable to clear announcement right now.",
    };
  }

  const normalized = normalizeSettingsRow(data);
  invalidateWorkspaceSettingsCache(normalized);
  return { ok: true, settings: normalized };
}
