import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceModule } from "@/lib/auth/session";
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
  const auth = await requireApiWorkspaceModule("feed");
  if (!auth.ok) return auth.response;

  const parsedId = feedIdParamSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid post ID." }, { status: 400 });
  }

  const parsed = await parseJsonWithSchema(
    request,
    toggleFeedReactionSchema,
    "Invalid reaction.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await toggleFeedReactionRecord(
    auth.user.id,
    parsedId.data,
    parsed.data.reaction,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ reactions: result.reactions });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiWorkspaceModule("feed");
  if (!auth.ok) return auth.response;

  const parsedId = feedIdParamSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid post ID." }, { status: 400 });
  }

  const result = await removeFeedReactionRecord(auth.user.id, parsedId.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ reactions: result.reactions });
}
