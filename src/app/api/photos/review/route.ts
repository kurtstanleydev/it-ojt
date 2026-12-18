import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceModule } from "@/lib/auth/session";
import { reviewPhotoRecords } from "@/lib/photos/review-service";
import { reviewPhotosSchema } from "@/lib/validators/media";
import { recordAuditLog } from "@/lib/workspace/audit-log";

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceModule("review");
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(request, reviewPhotosSchema, "Invalid review request.");
  if (!parsed.ok) return parsed.response;

  const result = await reviewPhotoRecords(auth.user.id, parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  await recordAuditLog({
    actorId: auth.user.id,
    actorName: auth.profile.full_name,
    action: "photos.reviewed",
    targetType: "photos",
    targetLabel: `${result.updatedIds.length} photo${result.updatedIds.length === 1 ? "" : "s"} ${result.decision}`,
    metadata: { decision: result.decision, count: result.updatedIds.length },
  });

  return NextResponse.json(
    { updatedIds: result.updatedIds, decision: result.decision },
    { status: 200 },
  );
}
