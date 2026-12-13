import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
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
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    uiPreferencesPatchSchema,
    "Invalid UI preferences.",
  );
  if (!parsed.ok) return parsed.response;

  const current = parseUserUiPreferences(auth.profile.ui_preferences);
  const merged = mergeUserUiPreferences(current, parsed.data);

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("profiles")
    .update({ ui_preferences: merged as unknown as Json })
    .eq("id", auth.user.id);

  if (error) {
    if (error.code === "42703") {
      return NextResponse.json({ preferences: merged, persisted: false });
    }
    console.error("Failed to save UI preferences:", error.message);
    return NextResponse.json(
      { error: "Unable to save UI preferences." },
      { status: 500 },
    );
  }

  return NextResponse.json({ preferences: merged, persisted: true });
}
