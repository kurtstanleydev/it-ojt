import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { updateProfileSettings } from "@/lib/profile/profile-service";
import { updateProfileSchema } from "@/lib/validators/settings";

export async function PATCH(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    updateProfileSchema,
    "Invalid profile data.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await updateProfileSettings(auth.user.id, parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ profile: result.profile });
}
