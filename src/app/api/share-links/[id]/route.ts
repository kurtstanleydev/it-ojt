import { NextResponse } from "next/server";
import { requireApiWorkspaceModule } from "@/lib/auth/session";
import { revokeShareLinkRecord } from "@/lib/share/share-service";
import { shareLinkIdParamSchema } from "@/lib/validators/settings";
import { recordAuditLog } from "@/lib/workspace/audit-log";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiWorkspaceModule("reports");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const parsedId = shareLinkIdParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid share link ID." }, { status: 400 });
  }

  const result = await revokeShareLinkRecord(parsedId.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  await recordAuditLog({
    actorId: auth.user.id,
    actorName: auth.profile.full_name,
    action: "share_link.revoked",
    targetType: "share_link",
    targetId: result.revokedId,
    targetLabel: result.revokedLabel ?? result.revokedId,
  });

  return NextResponse.json({ revokedId: result.revokedId }, { status: 200 });
}
