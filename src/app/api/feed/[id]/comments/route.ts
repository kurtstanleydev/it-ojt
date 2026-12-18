import { NextResponse } from "next/server";
import { requireApiWorkspaceModule } from "@/lib/auth/session";
import { createFeedCommentRecord } from "@/lib/feed/feed-interactions-service";
import {
  createFeedCommentSchema,
  feedIdParamSchema,
} from "@/lib/validators/feed";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireApiWorkspaceModule("feed");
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

  const parsed = createFeedCommentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid comment." },
      { status: 400 },
    );
  }

  const result = await createFeedCommentRecord(
    auth.user.id,
    auth.profile.full_name,
    parsedId.data,
    parsed.data.body,
    {
      parentCommentId: parsed.data.parentCommentId ?? null,
      authorAvatarUrl: auth.profile.avatar_url,
    },
  );
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ comment: result.comment }, { status: 201 });
}
