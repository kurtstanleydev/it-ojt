import { NextResponse } from "next/server";
import { enforcePresignRateLimit } from "@/lib/api/rate-limit";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { presignProfileAvatarUpload } from "@/lib/profile/profile-service";
import { presignAvatarSchema } from "@/lib/validators/settings";

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;
  const limited = await enforcePresignRateLimit("avatar", auth.user.id, 30);
  if (limited) return limited;

  const parsed = await parseJsonWithSchema(
    request,
    presignAvatarSchema,
    "Invalid avatar metadata.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await presignProfileAvatarUpload(auth.user.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({
    bucket: result.bucket,
    key: result.key,
    token: result.token,
  });
}
