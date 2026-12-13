import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceAdmin } from "@/lib/auth/session";
import { memberIdParamSchema, updateWorkspaceMemberSchema } from "@/lib/validators/settings";
import { recordAuditLog } from "@/lib/workspace/audit-log";
import { removeWorkspaceMemberByAdmin, updateWorkspaceMemberByAdmin } from "@/lib/workspace/settings";

type Ctx = { params: Promise<{ id: string }> };

async function resolveAdminMember(context: Ctx) {
  const auth = await requireApiWorkspaceAdmin();
  if (!auth.ok) return { ok: false as const, response: auth.response };
  const parsedId = memberIdParamSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return { ok: false as const, response: NextResponse.json({ error: "Invalid teammate ID." }, { status: 400 }) };
  }
  return { ok: true as const, auth, memberId: parsedId.data };
}

export async function PATCH(request: Request, context: Ctx) {
  const check = await resolveAdminMember(context);
  if (!check.ok) return check.response;
  const parsed = await parseJsonWithSchema(request, updateWorkspaceMemberSchema, "Invalid teammate update.");
  if (!parsed.ok) return parsed.response;

  const result = await updateWorkspaceMemberByAdmin(check.memberId, parsed.data);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  await recordAuditLog({
    actorId: check.auth.user.id,
    actorName: check.auth.profile.full_name,
    action: "member.updated",
    targetType: "member",
    targetId: result.member.id,
    targetLabel: result.member.full_name,
    metadata: { role: result.member.role, requiredHours: result.member.required_hours },
  });
  return NextResponse.json({ member: result.member });
}

export async function DELETE(_request: Request, context: Ctx) {
  const check = await resolveAdminMember(context);
  if (!check.ok) return check.response;
  const result = await removeWorkspaceMemberByAdmin(check.auth.user.id, check.memberId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  await recordAuditLog({
    actorId: check.auth.user.id,
    actorName: check.auth.profile.full_name,
    action: "member.removed",
    targetType: "member",
    targetId: result.removedId,
    targetLabel: result.removedName ?? check.memberId,
  });
  return NextResponse.json({ removedId: result.removedId });
}
