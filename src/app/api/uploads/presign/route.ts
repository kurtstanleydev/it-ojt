import { NextResponse } from "next/server";
import { enforcePresignRateLimit } from "@/lib/api/rate-limit";
import { requireApiWorkspaceModule } from "@/lib/auth/session";
import { presignPhotoUpload } from "@/lib/r2/presign";
import { presignUploadSchema } from "@/lib/validators/media";

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceModule("upload");
  if (!auth.ok) return auth.response;
  const limited = await enforcePresignRateLimit("photos", auth.user.id, 120);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = presignUploadSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid upload data.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  try {
    const result = await presignPhotoUpload({
      userId: auth.user.id,
      logDate: parsed.data.logDate,
      fullSizeBytes: parsed.data.fullSizeBytes,
      thumbSizeBytes: parsed.data.thumbSizeBytes,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Failed to presign photo upload:", error);
    return NextResponse.json(
      { error: "Unable to prepare photo upload right now." },
      { status: 500 },
    );
  }
}
