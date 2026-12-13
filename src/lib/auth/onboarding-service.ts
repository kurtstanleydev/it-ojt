import "server-only";
import type { User } from "@supabase/supabase-js";
import {
  hashInviteCodeAsync,
  verifyInviteCodeAsync,
  verifyPlaintextSecret,
} from "@/lib/auth/invite";
import { getInviteBootstrapCode } from "@/lib/env";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { VerifyInviteInput } from "@/lib/validators/auth";
import type { Database, ProfileRole } from "@/types/database.types";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export type OnboardingResult =
  | { status: 200; alreadyMember: true; profile: ProfileRow }
  | { status: 201; alreadyMember: false; profile: ProfileRow }
  | { status: 403 | 500; error: string };

function extractAvatarUrl(user: User): string | null {
  const meta = user.user_metadata;
  if (!meta || typeof meta !== "object") {
    return null;
  }
  const candidate = meta.avatar_url ?? meta.picture;
  return typeof candidate === "string" && candidate.startsWith("https://")
    ? candidate
    : null;
}

const PROFILE_COLUMNS =
  "id, full_name, avatar_url, headline, bio, role, ojt_start_date, required_hours, ui_preferences, created_at";

export async function completeInviteOnboarding(
  user: User,
  input: VerifyInviteInput,
): Promise<OnboardingResult> {
  const admin = createAdminSupabaseClient();

  const { data: existingProfile, error: existingErr } = await admin
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", user.id)
    .maybeSingle();

  if (existingErr) {
    console.error("Failed to check existing profile:", existingErr.message);
    return { status: 500, error: "Unable to verify workspace membership." };
  }

  if (existingProfile) {
    return { status: 200, alreadyMember: true, profile: existingProfile };
  }

  const { data: settings, error: settingsErr } = await admin
    .from("workspace_settings")
    .select("id, invite_code_hash, default_required_hours")
    .eq("id", 1)
    .maybeSingle();

  if (settingsErr) {
    console.error("Failed to read workspace settings:", settingsErr.message);
    return { status: 500, error: "Unable to load workspace configuration." };
  }

  if (!settings) {
    const bootstrapCode = getInviteBootstrapCode();
    if (!bootstrapCode) {
      return {
        status: 500,
        error: "Workspace invite code has not been configured yet.",
      };
    }

    if (!verifyPlaintextSecret(input.inviteCode, bootstrapCode)) {
      return {
        status: 403,
        error: "Invalid invite code. Check with your OJT team admin.",
      };
    }

    const { error: seedErr } = await admin.from("workspace_settings").upsert(
      {
        id: 1,
        invite_code_hash: await hashInviteCodeAsync(bootstrapCode),
      },
      { onConflict: "id", ignoreDuplicates: true },
    );

    if (seedErr) {
      console.error("Failed to seed workspace settings:", seedErr.message);
      return { status: 500, error: "Unable to initialize workspace settings." };
    }
  } else if (
    !(await verifyInviteCodeAsync(input.inviteCode, settings.invite_code_hash))
  ) {
    return {
      status: 403,
      error: "Invalid invite code. Check with your OJT team admin.",
    };
  }

  const { count: existingCount, error: countErr } = await admin
    .from("profiles")
    .select("id", { count: "exact", head: true });

  if (countErr) {
    console.error("Failed to count workspace members:", countErr.message);
    return { status: 500, error: "Unable to complete onboarding." };
  }

  const assignedRole: ProfileRole =
    (existingCount ?? 0) === 0 ? "admin" : "member";

  const { data: createdProfile, error: insertErr } = await admin
    .from("profiles")
    .insert({
      id: user.id,
      full_name: input.fullName,
      avatar_url: extractAvatarUrl(user),
      role: assignedRole,
      ojt_start_date: input.ojtStartDate,
      required_hours:
        input.requiredHours ?? settings?.default_required_hours ?? 486,
    })
    .select(PROFILE_COLUMNS)
    .single();

  if (insertErr || !createdProfile) {
    if (insertErr?.code === "23505") {
      const { data: racedProfile } = await admin
        .from("profiles")
        .select(PROFILE_COLUMNS)
        .eq("id", user.id)
        .maybeSingle();
      if (racedProfile) {
        return { status: 200, alreadyMember: true, profile: racedProfile };
      }
    }
    console.error("Failed to create profile:", insertErr?.message);
    return { status: 500, error: "Unable to save your intern profile." };
  }

  return { status: 201, alreadyMember: false, profile: createdProfile };
}
