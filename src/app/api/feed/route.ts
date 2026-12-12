import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  createFeedPostRecord,
  getFeedPageData,
} from "@/lib/feed/feed-service";
import { createFeedPostSchema } from "@/lib/validators/feed";

export async function GET(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }

  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor");
  const data = await getFeedPageData({
    currentUserId: auth.user.id,
    cursor,
  });

  return NextResponse.json(data, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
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

  const parsed = createFeedPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid post payload." },
      { status: 400 },
    );
  }

  const result = await createFeedPostRecord(
    auth.user.id,
    auth.profile.full_name,
    auth.profile.role,
    parsed.data,
  );
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ post: result.post }, { status: 201 });
}
