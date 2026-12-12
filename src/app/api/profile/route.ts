import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { updateProfileSchema } from "@/lib/validators/settings";

export async function PATCH(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid profile data.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  const basePatch = {
    full_name: parsed.data.fullName,
    ojt_start_date: parsed.data.ojtStartDate,
    required_hours: parsed.data.requiredHours,
  };
  const fullPatch = {
    ...basePatch,
    ...(parsed.data.headline !== undefined ? { headline: parsed.data.headline } : {}),
    ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio } : {}),
  };

  let { data: profile, error } = await supabase
    .from("profiles")
    .update(fullPatch)
    .eq("id", auth.user.id)
    .select("*")
    .single();

  if (error?.code === "42703") {
    const fallback = await supabase
      .from("profiles")
      .update(basePatch)
      .eq("id", auth.user.id)
      .select("*")
      .single();
    profile = fallback.data;
    error = fallback.error;
  }

  if (error || !profile) {
    console.error("Failed to update profile:", error?.message);
    return NextResponse.json(
      { error: "Unable to save profile settings." },
      { status: 500 },
    );
  }

  return NextResponse.json({ profile }, { status: 200 });
}
