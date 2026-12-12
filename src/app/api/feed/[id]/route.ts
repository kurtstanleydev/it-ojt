import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  deleteFeedPostRecord,
  updateFeedPostRecord,
} from "@/lib/feed/feed-service";
import {
  feedIdParamSchema,
  updateFeedPostSchema,
} from "@/lib/validators/feed";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsedId = feedIdParamSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid post ID." }, { status: 400 });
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

  const parsed = updateFeedPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid post update." },
      { status: 400 },
    );
  }

  const result = await updateFeedPostRecord(
    auth.user.id,
    auth.profile.role === "admin",
    parsedId.data,
    parsed.data,
  );
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ post: result.post }, { status: 200 });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsedId = feedIdParamSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid post ID." }, { status: 400 });
  }

  const result = await deleteFeedPostRecord(parsedId.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ deletedId: result.deletedId }, { status: 200 });
}
