import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { updateProfileSchema } from "@/lib/validators/settings";

const PROFILE_COLUMNS =
  "id, full_name, avatar_url, headline, bio, school_name, program_section, student_id, adviser_name, role, ojt_start_date, required_hours, ui_preferences, created_at";
const PROFILE_FALLBACK_COLUMNS =
  "id, full_name, avatar_url, headline, bio, role, ojt_start_date, required_hours, created_at";

export async function PATCH(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(request, updateProfileSchema, "Invalid profile data.");
  if (!parsed.ok) return parsed.response;

  const d = parsed.data;
  const supabase = await createServerSupabaseClient();
  const prevPatch = {
    full_name: d.fullName,
    ojt_start_date: d.ojtStartDate,
    required_hours: d.requiredHours,
    ...(d.headline !== undefined ? { headline: d.headline } : {}),
    ...(d.bio !== undefined ? { bio: d.bio } : {}),
  };
  const fullPatch = {
    ...prevPatch,
    ...(d.schoolName !== undefined ? { school_name: d.schoolName } : {}),
    ...(d.programSection !== undefined ? { program_section: d.programSection } : {}),
    ...(d.studentId !== undefined ? { student_id: d.studentId } : {}),
    ...(d.adviserName !== undefined ? { adviser_name: d.adviserName } : {}),
  };

  const { data: profile, error } = await supabase
    .from("profiles")
    .update(fullPatch)
    .eq("id", auth.user.id)
    .select(PROFILE_COLUMNS)
    .single();

  if (error?.code === "42703") {
    const fallback = await supabase
      .from("profiles")
      .update(prevPatch)
      .eq("id", auth.user.id)
      .select(PROFILE_FALLBACK_COLUMNS)
      .single();
    if (!fallback.error && fallback.data) return NextResponse.json({ profile: fallback.data });
    console.error("Failed to update profile:", fallback.error?.message);
    return NextResponse.json({ error: "Unable to save profile settings." }, { status: 500 });
  }

  if (error || !profile) {
    console.error("Failed to update profile:", error?.message);
    return NextResponse.json({ error: "Unable to save profile settings." }, { status: 500 });
  }
  return NextResponse.json({ profile });
}
