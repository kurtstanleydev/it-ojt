import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  fpsMatchResultSchema,
  getFpsLeaderboard,
  recordFpsMatchResult,
} from "@/lib/world/fps/fps-leaderboard-service";

export async function GET() {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const entries = await getFpsLeaderboard();
  return NextResponse.json({
    entries,
    currentUserId: auth.user.id,
  });
}

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    fpsMatchResultSchema,
    "Invalid FPS match stats payload.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await recordFpsMatchResult(
    auth.user.id,
    auth.profile.ui_preferences,
    parsed.data,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({
    selfStats: result.selfStats,
    entries: result.entries,
    currentUserId: auth.user.id,
  });
}
