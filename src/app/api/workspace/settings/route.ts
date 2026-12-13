import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceAdmin } from "@/lib/auth/session";
import { updateWorkspaceSettingsSchema } from "@/lib/validators/settings";
import { recordAuditLog } from "@/lib/workspace/audit-log";
import { updateWorkspaceSettings } from "@/lib/workspace/settings";

export async function PATCH(request: Request) {
  const auth = await requireApiWorkspaceAdmin();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    updateWorkspaceSettingsSchema,
    "Invalid workspace settings.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await updateWorkspaceSettings(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  await recordAuditLog({
    actorId: auth.user.id,
    actorName: auth.profile.full_name,
    action: "workspace.settings_updated",
    targetType: "workspace",
    targetLabel: result.settings.workspace_name,
    metadata: { accentPreset: result.settings.accent_preset },
  });

  return NextResponse.json({ settings: result.settings }, { status: 200 });
}
