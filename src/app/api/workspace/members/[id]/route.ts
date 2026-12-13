import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  memberIdParamSchema,
  updateWorkspaceMemberSchema,
} from "@/lib/validators/settings";
import {
  removeWorkspaceMemberByAdmin,
  updateWorkspaceMemberByAdmin,
} from "@/lib/workspace/settings";

interface MemberRouteContext {
  params: Promise<{ id: string }>;
}

async function authorizeAdminMemberParam(context: MemberRouteContext, forbiddenMessage: string) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return { ok: false as const, response: auth.response };
  if (auth.profile.role !== "admin") {
    return {
      ok: false as const,
      response: NextResponse.json({ error: forbiddenMessage }, { status: 403 }),
    };
  }
  const parsedId = memberIdParamSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Invalid teammate ID." }, { status: 400 }),
    };
  }
  return { ok: true as const, userId: auth.user.id, memberId: parsedId.data };
}

export async function PATCH(request: Request, context: MemberRouteContext) {
  const check = await authorizeAdminMemberParam(context, "Only workspace admins can manage team members.");
  if (!check.ok) return check.response;

  const parsed = await parseJsonWithSchema(request, updateWorkspaceMemberSchema, "Invalid teammate update.");
  if (!parsed.ok) return parsed.response;

  const result = await updateWorkspaceMemberByAdmin(check.memberId, parsed.data);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ member: result.member });
}

export async function DELETE(_request: Request, context: MemberRouteContext) {
  const check = await authorizeAdminMemberParam(context, "Only workspace admins can remove team members.");
  if (!check.ok) return check.response;

  const result = await removeWorkspaceMemberByAdmin(check.userId, check.memberId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ removedId: result.removedId });
}
