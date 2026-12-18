import { NextResponse } from "next/server";
import { canReviewSubmissions } from "@/lib/auth/roles";
import { requireApiWorkspaceAnyModule } from "@/lib/auth/session";
import { deletePhotoRecord, updatePhotoRecord } from "@/lib/photos/photo-service";
import { updatePhotoSchema } from "@/lib/validators/daily-log";
import { photoIdParamSchema } from "@/lib/validators/media";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiWorkspaceAnyModule(["timeline", "upload"]);
  if (!auth.ok) return auth.response;

  const parsedId = photoIdParamSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid photo ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = updatePhotoSchema.safeParse(body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid photo update.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const res = await updatePhotoRecord(
    auth.user.id,
    parsedId.data,
    parsed.data,
    canReviewSubmissions(auth.profile.role),
  );
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
  return NextResponse.json(
    { photo: res.photo, thumbUrl: res.thumbUrl, fullUrl: res.fullUrl },
    { status: 200 },
  );
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiWorkspaceAnyModule(["timeline", "upload"]);
  if (!auth.ok) return auth.response;
  const parsedId = photoIdParamSchema.safeParse((await context.params).id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid photo ID." }, { status: 400 });
  }
  const res = await deletePhotoRecord(auth.user.id, parsedId.data);
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
  return NextResponse.json({ deletedId: res.deletedId }, { status: 200 });
}
