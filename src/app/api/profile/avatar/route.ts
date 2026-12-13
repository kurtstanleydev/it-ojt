import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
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

  const parsed = await parseJsonWithSchema(request, commitAvatarSchema, "Invalid avatar payload.");
  if (!parsed.ok) return parsed.response;
  if (!isOwnedAvatarKey(auth.user.id, parsed.data.avatarKey)) {
    return NextResponse.json(
      { error: "Uploaded avatar key does not match your account." },
      { status: 403 },
    );
  }

  const prev = auth.profile.avatar_url;
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: parsed.data.avatarKey })
    .eq("id", auth.user.id);
  if (error) {
    console.error("Failed saving profile avatar:", error.message);
    await deleteR2Objects([parsed.data.avatarKey]).catch(() => undefined);
    return NextResponse.json({ error: "Unable to save profile photo." }, { status: 500 });
  }
  if (prev && isStoredAvatarKey(prev) && prev !== parsed.data.avatarKey) {
    await deleteR2Objects([prev]).catch(() => undefined);
  }
  return NextResponse.json({ avatarUrl: await resolveAvatarUrl(parsed.data.avatarKey) });
}

export async function DELETE() {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const prev = auth.profile.avatar_url;
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("id", auth.user.id);
  if (error) {
    console.error("Failed removing profile avatar:", error.message);
    return NextResponse.json({ error: "Unable to remove profile photo." }, { status: 500 });
  }
  if (prev && isStoredAvatarKey(prev)) {
    await deleteR2Objects([prev]).catch(() => undefined);
  }
  return NextResponse.json({ avatarUrl: null });
}
