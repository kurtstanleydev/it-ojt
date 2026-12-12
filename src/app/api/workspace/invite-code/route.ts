import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { rotateWorkspaceInviteCode } from "@/lib/workspace/invite-code-service";
import { rotateInviteCodeSchema } from "@/lib/validators/settings";

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }
  if (auth.profile.role !== "admin") {
    return NextResponse.json(
      { error: "Only workspace admins can manage the invite code." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = rotateInviteCodeSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.message ?? "Invalid invite update.";
    return NextResponse.json({ error: issue }, { status: 400 });
  }

  const result = await rotateWorkspaceInviteCode({
    adminUserId: auth.user.id,
    adminFullName: auth.profile.full_name,
    workspaceName: parsed.data.workspaceName,
    newInviteCode: parsed.data.newInviteCode,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({
    workspace: result.workspace,
    inviteCodeRotated: result.inviteCodeRotated,
    inviteStatus: result.inviteStatus,
  });
}
