import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  bulkDeletePhotoRecords,
  bulkUpdatePhotoRecords,
} from "@/lib/photos/photo-service";
import {
  bulkDeletePhotosSchema,
  bulkUpdatePhotosSchema,
} from "@/lib/validators/daily-log";

export async function PATCH(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = bulkUpdatePhotosSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid bulk update." },
      { status: 400 },
    );
  }

  const result = await bulkUpdatePhotoRecords(auth.user.id, parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ photos: result.photos }, { status: 200 });
}

export async function DELETE(request: Request) {
  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = bulkDeletePhotosSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid bulk delete." },
      { status: 400 },
    );
  }

  const result = await bulkDeletePhotoRecords(auth.user.id, parsed.data.photoIds);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ deletedIds: result.deletedIds }, { status: 200 });
}
