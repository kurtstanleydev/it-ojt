import "server-only";
import {
  decryptInviteCode,
  encryptInviteCode,
  hashInviteCodeAsync,
  maskInviteCode,
  normalizeInviteCode,
} from "@/lib/auth/invite";
import { getSupabaseServiceEnv } from "@/lib/env";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { AdminInviteCodeStatus } from "@/lib/workspace/invite-code-service";
import { invalidateWorkspaceSettingsCache } from "@/lib/workspace/settings";

function getCipherSecret(): string {
  return getSupabaseServiceEnv().SUPABASE_SERVICE_ROLE_KEY;
}

export async function getAdminGuestInviteCodeStatus(): Promise<AdminInviteCodeStatus> {
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("workspace_settings")
    .select(
      "guest_invite_code_hash, guest_invite_code_ciphertext, guest_invite_code_hint, guest_invite_code_updated_at, guest_invite_code_updated_by",
    )
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    if (error.code !== "42703") {
      console.error("Failed reading guest invite code status:", error.message);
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

  if (!data || !data.guest_invite_code_hash?.trim()) {
    return {
      hasCode: false,
      source: "none",
      maskedCode: null,
      activeCode: null,
      updatedAt: null,
      updatedByName: null,
    };
  }

  const decrypted = decryptInviteCode(
    data.guest_invite_code_ciphertext,
    getCipherSecret(),
  );
  return {
    hasCode: true,
    source: decrypted ? "custom" : "legacy_hidden",
    maskedCode:
      data.guest_invite_code_hint ??
      (decrypted ? maskInviteCode(decrypted) : null),
    activeCode: decrypted,
    updatedAt: data.guest_invite_code_updated_at,
    updatedById: data.guest_invite_code_updated_by,
    updatedByName: null,
  };
}

export type GuestInviteMutationResult =
  | { ok: true; inviteStatus: AdminInviteCodeStatus }
  | { ok: false; status: 400 | 500; error: string };

export async function rotateWorkspaceGuestInviteCode(params: {
  adminUserId: string;
  adminFullName: string;
  newInviteCode: string;
}): Promise<GuestInviteMutationResult> {
  const normalizedCode = normalizeInviteCode(params.newInviteCode);
  if (normalizedCode.length < 6) {
    return {
      ok: false,
      status: 400,
      error: "Guest invite code must be at least 6 characters.",
    };
  }

  const admin = createAdminSupabaseClient();
  const nowIso = new Date().toISOString();
  const maskedCode = maskInviteCode(normalizedCode);
  const { error } = await admin
    .from("workspace_settings")
    .update({
      guest_invite_code_hash: await hashInviteCodeAsync(normalizedCode),
      guest_invite_code_ciphertext: encryptInviteCode(
        normalizedCode,
        getCipherSecret(),
      ),
      guest_invite_code_hint: maskedCode,
      guest_invite_code_updated_at: nowIso,
      guest_invite_code_updated_by: params.adminUserId,
    })
    .eq("id", 1);

  if (error) {
    console.error("Failed updating guest invite code:", error.message);
    return {
      ok: false,
      status: 500,
      error: "Unable to save guest invite code.",
    };
  }

  invalidateWorkspaceSettingsCache();
  return {
    ok: true,
    inviteStatus: {
      hasCode: true,
      source: "custom",
      maskedCode,
      activeCode: normalizedCode,
      updatedAt: nowIso,
      updatedById: params.adminUserId,
      updatedByName: params.adminFullName,
    },
  };
}

export async function clearWorkspaceGuestInviteCode(): Promise<GuestInviteMutationResult> {
  const admin = createAdminSupabaseClient();
  const { error } = await admin
    .from("workspace_settings")
    .update({
      guest_invite_code_hash: null,
      guest_invite_code_ciphertext: null,
      guest_invite_code_hint: null,
      guest_invite_code_updated_at: null,
      guest_invite_code_updated_by: null,
    })
    .eq("id", 1);

  if (error) {
    console.error("Failed clearing guest invite code:", error.message);
    return {
      ok: false,
      status: 500,
      error: "Unable to disable guest invite code.",
    };
  }

  invalidateWorkspaceSettingsCache();
  return {
    ok: true,
    inviteStatus: {
      hasCode: false,
      source: "none",
      maskedCode: null,
      activeCode: null,
      updatedAt: null,
      updatedByName: null,
    },
  };
}
