import "server-only";
import type { User } from "@supabase/supabase-js";
import {
  getDefaultLandingPath,
  GUEST_DEFAULT_MODULES,
} from "@/lib/auth/modules";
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
  | { status: 200; alreadyMember: true; profile: ProfileRow; landingPath: string }
  | { status: 201; alreadyMember: false; profile: ProfileRow; landingPath: string }
  | { status: 400 | 403 | 500; error: string };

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
  "id, full_name, avatar_url, headline, bio, school_name, program_section, student_id, adviser_name, role, enabled_modules, ojt_start_date, required_hours, ui_preferences, created_at";
const LEGACY_PROFILE_COLUMNS =
  "id, full_name, avatar_url, headline, bio, role, ojt_start_date, required_hours, ui_preferences, created_at";

const EMPTY_PRACTICUM = {
  school_name: "",
  program_section: "",
  student_id: "",
  adviser_name: "",
  enabled_modules: null as string[] | null,
} as const;

export async function completeInviteOnboarding(
  user: User,
  input: VerifyInviteInput,
): Promise<OnboardingResult> {
  const admin = createAdminSupabaseClient();

  let existingProfile: ProfileRow | null = null;
  let existingErr: { code?: string; message: string } | null = null;
  const existingPrimary = await admin
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", user.id)
    .maybeSingle();
  if (existingPrimary.error?.code === "42703") {
    const legacy = await admin
      .from("profiles")
      .select(LEGACY_PROFILE_COLUMNS)
      .eq("id", user.id)
      .maybeSingle();
    existingProfile = legacy.data ? { ...legacy.data, ...EMPTY_PRACTICUM } : null;
    existingErr = legacy.error;
  } else {
    existingProfile = existingPrimary.data;
    existingErr = existingPrimary.error;
  }

  if (existingErr) {
    console.error("Failed to check existing profile:", existingErr.message);
    return { status: 500, error: "Unable to verify workspace membership." };
  }

  if (existingProfile) {
    return {
      status: 200,
      alreadyMember: true,
      profile: existingProfile,
      landingPath: getDefaultLandingPath(
        existingProfile.role,
        existingProfile.enabled_modules,
      ),
    };
  }

  let settings: {
    id: number;
    invite_code_hash: string;
    guest_invite_code_hash: string | null;
    default_required_hours: number;
  } | null = null;
  let settingsErr: { code?: string; message: string } | null = null;

  const settingsPrimary = await admin
    .from("workspace_settings")
    .select(
      "id, invite_code_hash, guest_invite_code_hash, default_required_hours",
    )
    .eq("id", 1)
    .maybeSingle();

  if (settingsPrimary.error?.code === "42703") {
    const legacySettings = await admin
      .from("workspace_settings")
      .select("id, invite_code_hash, default_required_hours")
      .eq("id", 1)
      .maybeSingle();
    settings = legacySettings.data
      ? { ...legacySettings.data, guest_invite_code_hash: null }
      : null;
    settingsErr = legacySettings.error;
  } else {
    settings = settingsPrimary.data;
    settingsErr = settingsPrimary.error;
  }

  if (settingsErr) {
    console.error("Failed to read workspace settings:", settingsErr.message);
    return { status: 500, error: "Unable to load workspace configuration." };
  }

  let isGuestInvite = false;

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
  } else {
    const matchesGuest =
      Boolean(settings.guest_invite_code_hash?.trim()) &&
      (await verifyInviteCodeAsync(
        input.inviteCode,
        settings.guest_invite_code_hash!,
      ));
    if (matchesGuest) {
      isGuestInvite = true;
    } else if (
      !(await verifyInviteCodeAsync(input.inviteCode, settings.invite_code_hash))
    ) {
      return {
        status: 403,
        error: "Invalid invite code. Check with your OJT team admin.",
      };
    }
  }

  const { count: existingCount, error: countErr } = await admin
    .from("profiles")
    .select("id", { count: "exact", head: true });

  if (countErr) {
    console.error("Failed to count workspace members:", countErr.message);
    return { status: 500, error: "Unable to complete onboarding." };
  }

  const assignedRole: ProfileRole =
    !isGuestInvite && (existingCount ?? 0) === 0 ? "admin" : "member";
  const assignedModules: string[] | null = isGuestInvite
    ? [...GUEST_DEFAULT_MODULES]
    : null;

  if (!isGuestInvite) {
    const missing: string[] = [];
    if (!input.ojtStartDate) missing.push("OJT start date");
    if ((input.schoolName ?? "").trim().length < 2) missing.push("School");
    if ((input.programSection ?? "").trim().length < 2) {
      missing.push("Program / Section");
    }
    if ((input.studentId ?? "").trim().length < 2) missing.push("Student ID");
    if (missing.length > 0) {
      return {
        status: 400,
        error: `Please fill in your required OJT details: ${missing.join(", ")}.`,
      };
    }
  }

  let createdProfile: ProfileRow | null = null;
  let insertErr: { code?: string; message: string } | null = null;
  const insertPrimary = await admin
    .from("profiles")
    .insert({
      id: user.id,
      full_name: input.fullName,
      avatar_url: extractAvatarUrl(user),
      role: assignedRole,
      enabled_modules: assignedModules,
      headline: isGuestInvite ? "Guest" : "",
      school_name: isGuestInvite ? "" : (input.schoolName ?? "").trim(),
      program_section: isGuestInvite ? "" : (input.programSection ?? "").trim(),
      student_id: isGuestInvite ? "" : (input.studentId ?? "").trim(),
      ojt_start_date: isGuestInvite ? null : input.ojtStartDate,
      required_hours:
        input.requiredHours ?? settings?.default_required_hours ?? 486,
    })
    .select(PROFILE_COLUMNS)
    .single();
  if (insertPrimary.error?.code === "42703") {
    const legacyInsert = await admin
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
      .select(LEGACY_PROFILE_COLUMNS)
      .single();
    createdProfile = legacyInsert.data
      ? { ...legacyInsert.data, ...EMPTY_PRACTICUM }
      : null;
    insertErr = legacyInsert.error;
  } else {
    createdProfile = insertPrimary.data;
    insertErr = insertPrimary.error;
  }

  if (insertErr || !createdProfile) {
    if (insertErr?.code === "23505") {
      const racedPrimary = await admin
        .from("profiles")
        .select(PROFILE_COLUMNS)
        .eq("id", user.id)
        .maybeSingle();
      const racedProfile: ProfileRow | null =
        racedPrimary.error?.code === "42703"
          ? await admin
              .from("profiles")
              .select(LEGACY_PROFILE_COLUMNS)
              .eq("id", user.id)
              .maybeSingle()
              .then((r) => (r.data ? { ...r.data, ...EMPTY_PRACTICUM } : null))
          : racedPrimary.data;
      if (racedProfile) {
        return {
          status: 200,
          alreadyMember: true,
          profile: racedProfile,
          landingPath: getDefaultLandingPath(
            racedProfile.role,
            racedProfile.enabled_modules,
          ),
        };
      }
    }
    console.error("Failed to create profile:", insertErr?.message);
    return { status: 500, error: "Unable to save your intern profile." };
  }

  return {
    status: 201,
    alreadyMember: false,
    profile: createdProfile,
    landingPath: getDefaultLandingPath(
      createdProfile.role,
      createdProfile.enabled_modules,
    ),
  };
}
