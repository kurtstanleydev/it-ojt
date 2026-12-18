import { NextResponse } from "next/server";
import { parseJsonWithSchema } from "@/lib/api/route-helpers";
import { requireApiWorkspaceAnyModule } from "@/lib/auth/session";
import {
  bulkDeletePhotoRecords,
  bulkUpdatePhotoRecords,
} from "@/lib/photos/photo-service";
import {
  bulkDeletePhotosSchema,
  bulkUpdatePhotosSchema,
} from "@/lib/validators/daily-log";

export async function PATCH(request: Request) {
  const auth = await requireApiWorkspaceAnyModule(["timeline", "upload"]);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    bulkUpdatePhotosSchema,
    "Invalid bulk update.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await bulkUpdatePhotoRecords(auth.user.id, parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ photos: result.photos });
}

export async function DELETE(request: Request) {
  const auth = await requireApiWorkspaceAnyModule(["timeline", "upload"]);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonWithSchema(
    request,
    bulkDeletePhotosSchema,
    "Invalid bulk delete.",
  );
  if (!parsed.ok) return parsed.response;

  const result = await bulkDeletePhotoRecords(auth.user.id, parsed.data.photoIds);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ deletedIds: result.deletedIds });
}
