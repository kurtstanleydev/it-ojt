import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  mergeUserUiPreferences,
  parseUserUiPreferences,
  uiPreferencesPatchSchema,
} from "@/lib/preferences/ui-preferences";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database.types";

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

  const parsed = uiPreferencesPatchSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message ?? "Invalid UI preferences.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const current = parseUserUiPreferences(auth.profile.ui_preferences);
  const merged = mergeUserUiPreferences(current, parsed.data);

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("profiles")
    .update({ ui_preferences: merged as unknown as Json })
    .eq("id", auth.user.id);

  if (error) {
    if (error.code === "42703") {
      // Migration not yet applied on this database; fail soft so UI never errors.
      return NextResponse.json(
        { preferences: merged, persisted: false },
        { status: 200 },
      );
    }
    console.error("Failed to save UI preferences:", error.message);
    return NextResponse.json(
      { error: "Unable to save UI preferences." },
      { status: 500 },
    );
  }

  return NextResponse.json(
    { preferences: merged, persisted: true },
    { status: 200 },
  );
}
