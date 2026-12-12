import "server-only";
import {
  decryptInviteCode,
  encryptInviteCode,
  hashInviteCodeAsync,
  maskInviteCode,
  normalizeInviteCode,
  verifyInviteCodeAsync,
} from "@/lib/auth/invite";
import { getInviteBootstrapCode, getSupabaseServiceEnv } from "@/lib/env";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { invalidateWorkspaceSettingsCache } from "@/lib/workspace/settings";
import type { Database } from "@/types/database.types";

export type InviteCodeSource =
  | "custom"
  | "bootstrap"
  | "legacy_hidden"
  | "none";

export interface AdminInviteCodeStatus {
  hasCode: boolean;
  source: InviteCodeSource;
  maskedCode: string | null;
  activeCode: string | null;
  updatedAt: string | null;
  updatedById?: string | null;
  updatedByName: string | null;
}

interface RawInviteSettingsRow {
  invite_code_hash: string;
  invite_code_ciphertext: string | null;
  invite_code_hint: string | null;
  invite_code_updated_at: string | null;
  invite_code_updated_by: string | null;
  updated_at: string;
}

function getCipherSecret(): string {
  return getSupabaseServiceEnv().SUPABASE_SERVICE_ROLE_KEY;
}

export async function getAdminInviteCodeStatus(): Promise<AdminInviteCodeStatus> {
  const admin = createAdminSupabaseClient();
  const bootstrapCode = getInviteBootstrapCode();

  const { data, error } = await admin
    .from("workspace_settings")
    .select(
      "invite_code_hash, invite_code_ciphertext, invite_code_hint, invite_code_updated_at, invite_code_updated_by, updated_at",
    )
    .eq("id", 1)
    .maybeSingle();

  let row: RawInviteSettingsRow | null = data as RawInviteSettingsRow | null;

  if (error?.code === "42703") {
    const legacy = await admin
      .from("workspace_settings")
      .select("invite_code_hash, updated_at")
      .eq("id", 1)
      .maybeSingle();
    if (legacy.error) {
      console.error(
        "Failed reading legacy invite code status:",
        legacy.error.message,
      );
      return {
        hasCode: Boolean(bootstrapCode),
        source: bootstrapCode ? "bootstrap" : "none",
        maskedCode: bootstrapCode ? maskInviteCode(bootstrapCode) : null,
        activeCode: bootstrapCode,
        updatedAt: null,
        updatedByName: null,
      };
    }
    row = legacy.data
      ? {
          invite_code_hash: legacy.data.invite_code_hash,
          invite_code_ciphertext: null,
          invite_code_hint: null,
          invite_code_updated_at: null,
          invite_code_updated_by: null,
          updated_at: legacy.data.updated_at,
        }
      : null;
  } else if (error) {
    console.error("Failed reading invite code status:", error.message);
    return {
      hasCode: Boolean(bootstrapCode),
      source: bootstrapCode ? "bootstrap" : "none",
      maskedCode: bootstrapCode ? maskInviteCode(bootstrapCode) : null,
      activeCode: bootstrapCode,
      updatedAt: null,
      updatedByName: null,
    };
  }

  if (!row || !row.invite_code_hash.trim()) {
    if (bootstrapCode) {
      return {
        hasCode: true,
        source: "bootstrap",
        maskedCode: maskInviteCode(bootstrapCode),
        activeCode: bootstrapCode,
        updatedAt: null,
        updatedByName: null,
      };
    }
    return {
      hasCode: false,
      source: "none",
      maskedCode: null,
      activeCode: null,
      updatedAt: null,
      updatedByName: null,
    };
  }

  const updatedById = row.invite_code_updated_by ?? null;

  const decrypted = decryptInviteCode(
    row.invite_code_ciphertext,
    getCipherSecret(),
  );
  if (decrypted) {
    return {
      hasCode: true,
      source: "custom",
      maskedCode: row.invite_code_hint ?? maskInviteCode(decrypted),
      activeCode: decrypted,
      updatedAt: row.invite_code_updated_at ?? row.updated_at,
      updatedById,
      updatedByName: null,
    };
  }

  if (
    bootstrapCode &&
    (await verifyInviteCodeAsync(bootstrapCode, row.invite_code_hash))
  ) {
    return {
      hasCode: true,
      source: "bootstrap",
      maskedCode: maskInviteCode(bootstrapCode),
      activeCode: bootstrapCode,
      updatedAt: row.invite_code_updated_at ?? row.updated_at,
      updatedById,
      updatedByName: null,
    };
  }

  return {
    hasCode: true,
    source: "legacy_hidden",
    maskedCode: row.invite_code_hint ?? null,
    activeCode: null,
    updatedAt: row.invite_code_updated_at ?? row.updated_at,
    updatedById,
    updatedByName: null,
  };
}

export async function rotateWorkspaceInviteCode(params: {
  adminUserId: string;
  adminFullName: string;
  workspaceName?: string;
  newInviteCode?: string;
}): Promise<
  | {
      ok: true;
      workspace: {
        workspace_name: string;
        timezone: string;
        default_required_hours: number;
        updated_at: string;
      };
      inviteCodeRotated: boolean;
      inviteStatus?: AdminInviteCodeStatus;
    }
  | { ok: false; status: 500; error: string }
> {
  const admin = createAdminSupabaseClient();
  const normalizedCode = params.newInviteCode
    ? normalizeInviteCode(params.newInviteCode)
    : null;
  const nowIso = new Date().toISOString();

  const fullPatch: Database["public"]["Tables"]["workspace_settings"]["Update"] =
    {};
  const legacyPatch: Database["public"]["Tables"]["workspace_settings"]["Update"] =
    {};

  if (params.workspaceName) {
    fullPatch.workspace_name = params.workspaceName;
    legacyPatch.workspace_name = params.workspaceName;
  }

  let hashedCode: string | null = null;
  let maskedCode: string | null = null;
  if (normalizedCode) {
    hashedCode = await hashInviteCodeAsync(normalizedCode);
    maskedCode = maskInviteCode(normalizedCode);
    fullPatch.invite_code_hash = hashedCode;
    fullPatch.invite_code_ciphertext = encryptInviteCode(
      normalizedCode,
      getCipherSecret(),
    );
    fullPatch.invite_code_hint = maskedCode;
    fullPatch.invite_code_updated_at = nowIso;
    fullPatch.invite_code_updated_by = params.adminUserId;
    legacyPatch.invite_code_hash = hashedCode;
  }

  let { data: updated, error } = await admin
    .from("workspace_settings")
    .update(fullPatch)
    .eq("id", 1)
    .select("workspace_name, timezone, default_required_hours, updated_at")
    .maybeSingle();

  if (error?.code === "42703") {
    const legacyUpdate = await admin
      .from("workspace_settings")
      .update(legacyPatch)
      .eq("id", 1)
      .select("workspace_name, timezone, default_required_hours, updated_at")
      .maybeSingle();
    updated = legacyUpdate.data;
    error = legacyUpdate.error;
  }

  if (error) {
    console.error("Failed to rotate invite code:", error.message);
    return { ok: false, status: 500, error: "Unable to update invite code." };
  }

  // If workspace_settings singleton row hasn't been initialized yet, create it cleanly.
  if (!updated) {
    const fallbackBootstrap = getInviteBootstrapCode();
    const initialHash =
      hashedCode ??
      (fallbackBootstrap ? await hashInviteCodeAsync(fallbackBootstrap) : null);
    if (!initialHash) {
      return {
        ok: false,
        status: 500,
        error: "Unable to initialize workspace invite code.",
      };
    }

    const insertRow: Database["public"]["Tables"]["workspace_settings"]["Insert"] =
      {
        id: 1,
        invite_code_hash: initialHash,
        ...fullPatch,
      };
    const inserted = await admin
      .from("workspace_settings")
      .insert(insertRow)
      .select("workspace_name, timezone, default_required_hours, updated_at")
      .single();

    if (inserted.error?.code === "42703") {
      const legacyInsert = await admin
        .from("workspace_settings")
        .insert({
          id: 1,
          invite_code_hash: initialHash,
          ...legacyPatch,
        })
        .select("workspace_name, timezone, default_required_hours, updated_at")
        .single();
      updated = legacyInsert.data;
      error = legacyInsert.error;
    } else if (inserted.error?.code === "23505") {
      const retry = await admin
        .from("workspace_settings")
        .update(fullPatch)
        .eq("id", 1)
        .select("workspace_name, timezone, default_required_hours, updated_at")
        .single();
      updated = retry.data;
      error = retry.error;
    } else {
      updated = inserted.data;
      error = inserted.error;
    }
  }

  if (error || !updated) {
    console.error("Failed saving workspace invite code:", error?.message);
    return { ok: false, status: 500, error: "Unable to update invite code." };
  }

  invalidateWorkspaceSettingsCache();

  return {
    ok: true,
    workspace: updated,
    inviteCodeRotated: Boolean(normalizedCode),
    inviteStatus: normalizedCode
      ? {
          hasCode: true,
          source: "custom",
          maskedCode,
          activeCode: normalizedCode,
          updatedAt: nowIso,
          updatedByName: params.adminFullName,
        }
      : undefined,
  };
}
