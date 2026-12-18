import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceAdmin } from "@/lib/auth/session";
import { rotateGuestInviteCodeSchema } from "@/lib/validators/settings";
import { recordAuditLog } from "@/lib/workspace/audit-log";
import {
  clearWorkspaceGuestInviteCode,
  rotateWorkspaceGuestInviteCode,
} from "@/lib/workspace/guest-invite-code-service";

export async function PATCH(request: Request) {
  const auth = await requireApiWorkspaceAdmin();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    rotateGuestInviteCodeSchema,
    "Invalid guest invite code.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await rotateWorkspaceGuestInviteCode({
    adminUserId: auth.user.id,
    adminFullName: auth.profile.full_name,
    newInviteCode: parsed.data.newInviteCode,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  await recordAuditLog({
    actorId: auth.user.id,
    actorName: auth.profile.full_name,
    action: "guest_invite_code.rotated",
    targetType: "workspace",
    targetLabel: "Guest invite code",
  });
  return NextResponse.json({ inviteStatus: result.inviteStatus });
}

export async function DELETE() {
  const auth = await requireApiWorkspaceAdmin();
  if (!auth.ok) return auth.response;

  const result = await clearWorkspaceGuestInviteCode();
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  await recordAuditLog({
    actorId: auth.user.id,
    actorName: auth.profile.full_name,
    action: "guest_invite_code.cleared",
    targetType: "workspace",
    targetLabel: "Guest invite code",
  });
  return NextResponse.json({ inviteStatus: result.inviteStatus });
}
