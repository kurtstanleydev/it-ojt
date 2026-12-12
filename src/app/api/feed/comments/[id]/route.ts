import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  deleteFeedCommentRecord,
  updateFeedCommentRecord,
} from "@/lib/feed/feed-interactions-service";
import {
  feedIdParamSchema,
  updateFeedCommentSchema,
} from "@/lib/validators/feed";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsedId = feedIdParamSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid comment ID." }, { status: 400 });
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

  const parsed = updateFeedCommentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid comment." },
      { status: 400 },
    );
  }

  const result = await updateFeedCommentRecord(
    auth.user.id,
    auth.profile.full_name,
    parsedId.data,
    parsed.data.body,
    auth.profile.avatar_url,
  );
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ comment: result.comment }, { status: 200 });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsedId = feedIdParamSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid comment ID." }, { status: 400 });
  }

  const result = await deleteFeedCommentRecord(parsedId.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ deletedId: result.deletedId }, { status: 200 });
}
