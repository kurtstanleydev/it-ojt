import { NextResponse } from "next/server";
import { hashInviteCodeAsync } from "@/lib/auth/invite";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { rotateInviteCodeSchema } from "@/lib/validators/settings";
import { invalidateWorkspaceSettingsCache } from "@/lib/workspace/settings";

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }
  if (auth.profile.role !== "admin") {
    return NextResponse.json(
      { error: "Only workspace admins can rotate the invite code." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = rotateInviteCodeSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.message ?? "Invalid invite update.";
    return NextResponse.json({ error: issue }, { status: 400 });
  }

  const patch: { workspace_name?: string; invite_code_hash?: string } = {};
  if (parsed.data.workspaceName) patch.workspace_name = parsed.data.workspaceName;
  if (parsed.data.newInviteCode) {
    patch.invite_code_hash = await hashInviteCodeAsync(parsed.data.newInviteCode);
  }

  const admin = createAdminSupabaseClient();
  const { data: updated, error } = await admin
    .from("workspace_settings")
    .update(patch)
    .eq("id", 1)
    .select("workspace_name, timezone, default_required_hours, updated_at")
    .single();

  if (error || !updated) {
    console.error("Failed to rotate invite code:", error?.message);
    return NextResponse.json({ error: "Unable to update invite code." }, { status: 500 });
  }

  invalidateWorkspaceSettingsCache();

  return NextResponse.json({
    workspace: updated,
    inviteCodeRotated: Boolean(parsed.data.newInviteCode),
  });
}
