import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  deletePhotoRecord,
  updatePhotoRecord,
} from "@/lib/photos/photo-service";
import { updatePhotoSchema } from "@/lib/validators/daily-log";
import { photoIdParamSchema } from "@/lib/validators/media";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const parsedId = photoIdParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid photo ID." }, { status: 400 });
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

  const parsed = updatePhotoSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message ?? "Invalid photo update.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const result = await updatePhotoRecord(auth.user.id, parsedId.data, parsed.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ photo: result.photo }, { status: 200 });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const parsedId = photoIdParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid photo ID." }, { status: 400 });
  }

  const result = await deletePhotoRecord(auth.user.id, parsedId.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ deletedId: result.deletedId }, { status: 200 });
}
