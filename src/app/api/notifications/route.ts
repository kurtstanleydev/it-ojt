import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import { getUserNotifications } from "@/lib/notifications/notification-service";

export async function GET() {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const payload = await getUserNotifications({
      userId: auth.user.id,
      role: auth.profile.role,
      rawUiPreferences: auth.profile.ui_preferences,
    });
    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    console.error("Failed to load notifications:", error);
    return NextResponse.json(
      { error: "Unable to load notifications right now." },
      { status: 500 },
    );
  }
}
