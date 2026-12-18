import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceAdmin } from "@/lib/auth/session";
import { updateWorkspaceAnnouncementSchema } from "@/lib/validators/settings";
import { recordAuditLog } from "@/lib/workspace/audit-log";
import {
  clearWorkspaceAnnouncement,
  updateWorkspaceAnnouncement,
} from "@/lib/workspace/settings";

export async function PATCH(request: Request) {
  const auth = await requireApiWorkspaceAdmin();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    updateWorkspaceAnnouncementSchema,
    "Invalid announcement payload.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await updateWorkspaceAnnouncement(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  await recordAuditLog({
    actorId: auth.user.id,
    actorName: auth.profile.full_name,
    action: "workspace.announcement_published",
    targetType: "workspace",
    targetLabel: result.settings.announcement?.title || "System announcement",
    metadata: { tone: result.settings.announcement?.tone ?? "info" },
  });

  return NextResponse.json(
    { announcement: result.settings.announcement },
    { status: 200 },
  );
}

export async function DELETE() {
  const auth = await requireApiWorkspaceAdmin();
  if (!auth.ok) return auth.response;

  const result = await clearWorkspaceAnnouncement();
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  await recordAuditLog({
    actorId: auth.user.id,
    actorName: auth.profile.full_name,
    action: "workspace.announcement_cleared",
    targetType: "workspace",
    targetLabel: "System announcement",
  });

  return NextResponse.json({ announcement: null }, { status: 200 });
}
