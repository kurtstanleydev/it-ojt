import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { updateWorkspaceSettingsSchema } from "@/lib/validators/settings";
import { updateWorkspaceSettings } from "@/lib/workspace/settings";

export async function PATCH(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }

  if (auth.profile.role !== "admin") {
    return NextResponse.json(
      { error: "Only workspace admins can update workspace settings." },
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

  const parsed = updateWorkspaceSettingsSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message ?? "Invalid workspace settings.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const result = await updateWorkspaceSettings(parsed.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ settings: result.settings }, { status: 200 });
}
