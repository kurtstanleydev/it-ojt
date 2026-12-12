import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  isOwnedAvatarKey,
  isStoredAvatarKey,
  resolveAvatarUrl,
} from "@/lib/photos/avatar-resolver";
import { deleteR2Objects } from "@/lib/r2/delete";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { commitAvatarSchema } from "@/lib/validators/settings";

export async function PUT(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = commitAvatarSchema.safeParse(body);
  if (!parsed.success || !isOwnedAvatarKey(auth.user.id, parsed.data.avatarKey)) {
    return NextResponse.json(
      { error: "Uploaded avatar key does not match your account." },
      { status: 403 },
    );
  }

  const previousAvatar = auth.profile.avatar_url;
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: parsed.data.avatarKey })
    .eq("id", auth.user.id);

  if (error) {
    console.error("Failed saving profile avatar:", error.message);
    await deleteR2Objects([parsed.data.avatarKey]).catch(() => undefined);
    return NextResponse.json(
      { error: "Unable to save profile photo." },
      { status: 500 },
    );
  }

  if (
    previousAvatar &&
    isStoredAvatarKey(previousAvatar) &&
    previousAvatar !== parsed.data.avatarKey
  ) {
    await deleteR2Objects([previousAvatar]).catch(() => undefined);
  }

  const signedUrl = await resolveAvatarUrl(parsed.data.avatarKey);
  return NextResponse.json({ avatarUrl: signedUrl }, { status: 200 });
}

export async function DELETE() {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const previousAvatar = auth.profile.avatar_url;
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: null })
    .eq("id", auth.user.id);

  if (error) {
    console.error("Failed removing profile avatar:", error.message);
    return NextResponse.json(
      { error: "Unable to remove profile photo." },
      { status: 500 },
    );
  }

  if (previousAvatar && isStoredAvatarKey(previousAvatar)) {
    await deleteR2Objects([previousAvatar]).catch(() => undefined);
  }

  return NextResponse.json({ avatarUrl: null }, { status: 200 });
}
