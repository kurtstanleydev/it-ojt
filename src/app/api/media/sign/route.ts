import { NextResponse } from "next/server";
import { createDistributedRateLimiter } from "@/lib/api/rate-limit";
import {
  getForwardedClientIp,
  parseJsonWithSchema,
} from "@/lib/api/route-helpers";
import { requireApiWorkspaceAnyModule } from "@/lib/auth/session";
import {
  signMediaForMember,
  signMediaForShareToken,
} from "@/lib/photos/media-sign-service";
import { signMediaSchema } from "@/lib/validators/media";

const shareLimiter = createDistributedRateLimiter({
  namespace: "share-sign",
  windowSeconds: 10 * 60,
  maxAttempts: 20,
});

export async function POST(request: Request) {
  const parsed = await parseJsonWithSchema(request, signMediaSchema, "Invalid media request.");
  if (!parsed.ok) return parsed.response;

  const { photoIds, variant, source, shareToken } = parsed.data;

  if (shareToken) {
    const ipKey = getForwardedClientIp(request);
    const retryAfter = await shareLimiter.getRetryAfterSeconds(ipKey);
    if (retryAfter !== null) {
      return NextResponse.json(
        { error: "Too many invalid share requests. Try again shortly." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } },
      );
    }

    const result = await signMediaForShareToken(shareToken, photoIds, variant);
    if (!result.ok) {
      if (result.status === 403) {
        await shareLimiter.recordAttempt(ipKey);
      }
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ urls: result.urls, expiresInSeconds: result.expiresInSeconds });
  }

  const auth = await requireApiWorkspaceAnyModule(
    source === "feed" ? ["feed"] : ["timeline", "reports", "review"],
  );
  if (!auth.ok) return auth.response;

  const result = await signMediaForMember(photoIds, variant, source);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ urls: result.urls, expiresInSeconds: result.expiresInSeconds });
}
