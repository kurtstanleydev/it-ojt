import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceAdmin } from "@/lib/auth/session";
import { rotateInviteCodeSchema } from "@/lib/validators/settings";
import { recordAuditLog } from "@/lib/workspace/audit-log";
import { rotateWorkspaceInviteCode } from "@/lib/workspace/invite-code-service";

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceAdmin();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    rotateInviteCodeSchema,
    "Invalid invite update.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await rotateWorkspaceInviteCode({
    adminUserId: auth.user.id,
    adminFullName: auth.profile.full_name,
    workspaceName: parsed.data.workspaceName,
    newInviteCode: parsed.data.newInviteCode,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  if (result.inviteCodeRotated) {
    await recordAuditLog({
      actorId: auth.user.id,
      actorName: auth.profile.full_name,
      action: "invite_code.rotated",
      targetType: "workspace",
      targetLabel: result.workspace.workspace_name,
    });
  }

  return NextResponse.json({
    workspace: result.workspace,
    inviteCodeRotated: result.inviteCodeRotated,
    inviteStatus: result.inviteStatus,
  });
}
