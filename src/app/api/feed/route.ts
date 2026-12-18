import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceModule } from "@/lib/auth/session";
import {
  createFeedPostRecord,
  getFeedPageData,
} from "@/lib/feed/feed-service";
import { resolveAvatarUrl } from "@/lib/photos/avatar-resolver";
import { createFeedPostSchema } from "@/lib/validators/feed";

export async function GET(request: Request) {
  const auth = await requireApiWorkspaceModule("feed");
  if (!auth.ok) return auth.response;

  const cursor = new URL(request.url).searchParams.get("cursor");
  const data = await getFeedPageData({ currentUserId: auth.user.id, cursor });
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceModule("feed");
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    createFeedPostSchema,
    "Invalid post payload.",
  );
  if (!parsed.ok) return parsed.response;

  const authorAvatarUrl = await resolveAvatarUrl(auth.profile.avatar_url);
  const result = await createFeedPostRecord(
    auth.user.id,
    auth.profile.full_name,
    auth.profile.role,
    parsed.data,
    authorAvatarUrl,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ post: result.post }, { status: 201 });
}
