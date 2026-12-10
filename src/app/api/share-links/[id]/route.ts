import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { revokeShareLinkRecord } from "@/lib/share/share-service";
import { shareLinkIdParamSchema } from "@/lib/validators/settings";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const parsedId = shareLinkIdParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Invalid share link ID." },
      { status: 400 },
    );
  }

  const result = await revokeShareLinkRecord(parsedId.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ revokedId: result.revokedId }, { status: 200 });
}
