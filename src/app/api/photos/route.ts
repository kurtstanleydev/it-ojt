import { NextResponse } from "next/server";
import { canReviewSubmissions } from "@/lib/auth/roles";
import { requireApiWorkspaceModule } from "@/lib/auth/session";
import { commitPhotoRecord } from "@/lib/photos/photo-service";
import { commitPhotoSchema } from "@/lib/validators/media";

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceModule("upload");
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

  const parsed = commitPhotoSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid photo details.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const result = await commitPhotoRecord(
    auth.user.id,
    parsed.data,
    canReviewSubmissions(auth.profile.role),
  );
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ photo: result.photo }, { status: 201 });
}
