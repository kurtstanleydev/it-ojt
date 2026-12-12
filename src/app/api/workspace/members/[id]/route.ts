import { NextResponse } from "next/server";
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

export async function PATCH(request: Request, context: MemberRouteContext) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }

  if (auth.profile.role !== "admin") {
    return NextResponse.json(
      { error: "Only workspace admins can manage team members." },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  const parsedId = memberIdParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid teammate ID." }, { status: 400 });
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

  const parsed = updateWorkspaceMemberSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message ?? "Invalid teammate update.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const result = await updateWorkspaceMemberByAdmin(parsedId.data, parsed.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ member: result.member }, { status: 200 });
}

export async function DELETE(_request: Request, context: MemberRouteContext) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }

  if (auth.profile.role !== "admin") {
    return NextResponse.json(
      { error: "Only workspace admins can remove team members." },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  const parsedId = memberIdParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid teammate ID." }, { status: 400 });
  }

  const result = await removeWorkspaceMemberByAdmin(auth.user.id, parsedId.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ removedId: result.removedId }, { status: 200 });
}
