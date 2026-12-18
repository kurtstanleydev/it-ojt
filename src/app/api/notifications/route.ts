import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { getUserNotifications } from "@/lib/notifications/notification-service";

export async function GET(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const payload = await getUserNotifications({
      userId: auth.user.id,
      role: auth.profile.role,
      enabledModules: auth.profile.enabled_modules,
      rawUiPreferences: auth.profile.ui_preferences,
    });
    const body = JSON.stringify(payload);
    const hash = createHash("sha256").update(body).digest("hex").slice(0, 16);
    const etag = `W/"${hash}"`;

    if (request.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: { ETag: etag, "Cache-Control": "private, no-cache" },
      });
    }

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        ETag: etag,
        "Cache-Control": "private, no-cache",
      },
    });
  } catch (error) {
    console.error("Failed to load notifications:", error);
    return NextResponse.json(
      { error: "Unable to load notifications right now." },
      { status: 500 },
    );
  }
}
