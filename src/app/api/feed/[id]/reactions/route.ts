import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  removeFeedReactionRecord,
  toggleFeedReactionRecord,
} from "@/lib/feed/feed-interactions-service";
import {
  feedIdParamSchema,
  toggleFeedReactionSchema,
} from "@/lib/validators/feed";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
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

  const parsed = toggleFeedReactionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid reaction." },
      { status: 400 },
    );
  }

  const result = await toggleFeedReactionRecord(
    auth.user.id,
    parsedId.data,
    parsed.data.reaction,
  );
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ reactions: result.reactions }, { status: 200 });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  const parsedId = feedIdParamSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid post ID." }, { status: 400 });
  }

  const result = await removeFeedReactionRecord(auth.user.id, parsedId.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ reactions: result.reactions }, { status: 200 });
}
