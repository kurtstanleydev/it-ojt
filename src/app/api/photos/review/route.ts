import { NextResponse } from "next/server";
import { requireApiWorkspaceAdmin } from "@/lib/auth/session";
import { reviewPhotoRecords } from "@/lib/photos/review-service";
import { reviewPhotosSchema } from "@/lib/validators/media";

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceAdmin();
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

  const parsed = reviewPhotosSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review request." },
      { status: 400 },
    );
  }

  const result = await reviewPhotoRecords(auth.user.id, parsed.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json(
    { updatedIds: result.updatedIds, decision: result.decision },
    { status: 200 },
  );
}
