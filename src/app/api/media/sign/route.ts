import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  signMediaForMember,
  signMediaForShareToken,
} from "@/lib/photos/media-sign-service";
import { signMediaSchema } from "@/lib/validators/media";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = signMediaSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid media request.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const { photoIds, variant, shareToken } = parsed.data;

  if (shareToken) {
    const result = await signMediaForShareToken(shareToken, photoIds, variant);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return NextResponse.json(
      { urls: result.urls, expiresInSeconds: result.expiresInSeconds },
      { status: 200 },
    );
  }

  const auth = await requireApiWorkspaceMember();
  if (!auth.ok) {
    return auth.response;
  }

  const result = await signMediaForMember(photoIds, variant);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json(
    { urls: result.urls, expiresInSeconds: result.expiresInSeconds },
    { status: 200 },
  );
}
