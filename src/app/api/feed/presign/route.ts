import { NextResponse } from "next/server";
import { enforcePresignRateLimit } from "@/lib/api/rate-limit";
import { requireApiWorkspaceModule } from "@/lib/auth/session";
import { presignFeedMediaUpload } from "@/lib/r2/presign";
import { getTodayInManila } from "@/lib/time";
import { presignFeedMediaSchema } from "@/lib/validators/feed";

export async function POST(request: Request) {
  const auth = await requireApiWorkspaceModule("feed");
  if (!auth.ok) return auth.response;
  const limited = await enforcePresignRateLimit("feed", auth.user.id, 90);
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

  const parsed = presignFeedMediaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid upload data." },
      { status: 400 },
    );
  }

  try {
    const yearMonth = getTodayInManila().slice(0, 7);
    const result = await presignFeedMediaUpload({
      userId: auth.user.id,
      yearMonth,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Failed to presign feed upload:", error);
    return NextResponse.json(
      { error: "Unable to prepare photo upload right now." },
      { status: 500 },
    );
  }
}
