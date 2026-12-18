import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { canReviewSubmissions } from "@/lib/auth/roles";
import { requireApiWorkspaceModule } from "@/lib/auth/session";
import {
  createShareLinkRecord,
  listManageableShareLinks,
} from "@/lib/share/share-service";
import { createShareLinkSchema } from "@/lib/validators/settings";
import { recordAuditLog } from "@/lib/workspace/audit-log";

export async function GET() {
  const auth = await requireApiWorkspaceModule("reports");
  if (!auth.ok) return auth.response;

  const links = await listManageableShareLinks();
  return NextResponse.json({ shareLinks: links });
}

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceModule("reports");
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    createShareLinkSchema,
    "Invalid share link settings.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await createShareLinkRecord(
    auth.user.id,
    canReviewSubmissions(auth.profile.role),
    parsed.data,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  await recordAuditLog({
    actorId: auth.user.id,
    actorName: auth.profile.full_name,
    action: "share_link.created",
    targetType: "share_link",
    targetId: result.shareLink.id,
    targetLabel: result.shareLink.label,
    metadata: { scopeType: result.shareLink.scope_type },
  });

  return NextResponse.json(
    {
      shareLink: result.shareLink,
      sharePath: `/share/${result.plaintextToken}`,
    },
    { status: 201 },
  );
}
