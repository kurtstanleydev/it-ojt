import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { uiPreferencesPatchSchema } from "@/lib/preferences/ui-preferences";
import { updateProfileUiPreferences } from "@/lib/profile/profile-service";

export async function PATCH(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    uiPreferencesPatchSchema,
    "Invalid UI preferences.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await updateProfileUiPreferences(
    auth.user.id,
    auth.profile.ui_preferences,
    parsed.data,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({
    preferences: result.preferences,
    persisted: result.persisted,
  });
}
