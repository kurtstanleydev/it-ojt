import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  getWorldGrindSnapshot,
  handleWorldGrindMutation,
  worldGrindPostSchema,
} from "@/lib/world/progression/world-progression-service";

export async function GET() {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const snapshot = await getWorldGrindSnapshot(
    auth.user.id,
    auth.profile.ui_preferences,
  );
  return NextResponse.json(snapshot);
}

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    worldGrindPostSchema,
    "Invalid world progression payload.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await handleWorldGrindMutation(
    auth.user.id,
    auth.profile.ui_preferences,
    parsed.data,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    profile: result.profile,
    leaderboard: result.leaderboard,
    hasTodayShiftLog: result.hasTodayShiftLog,
    reward: result.reward,
    currentUserId: auth.user.id,
  });
}
