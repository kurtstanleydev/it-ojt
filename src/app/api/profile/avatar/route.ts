import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  commitProfileAvatar,
  removeProfileAvatar,
} from "@/lib/profile/profile-service";
import { commitAvatarSchema } from "@/lib/validators/settings";

export async function PUT(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    commitAvatarSchema,
    "Invalid avatar payload.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await commitProfileAvatar(
    auth.user.id,
    auth.profile.avatar_url,
    parsed.data.avatarKey,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ avatarUrl: result.avatarUrl });
}

export async function DELETE() {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const result = await removeProfileAvatar(
    auth.user.id,
    auth.profile.avatar_url,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ avatarUrl: null });
}
