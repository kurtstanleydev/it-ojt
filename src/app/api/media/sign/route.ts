import { NextResponse } from "next/server";
import { requireApiWorkspaceMember } from "@/lib/auth/session";
import {
  signMediaForMember,
  signMediaForShareToken,
} from "@/lib/photos/media-sign-service";
import { signMediaSchema } from "@/lib/validators/media";

const SHARE_FAIL_WINDOW_MS = 10 * 60 * 1000;
const SHARE_FAIL_MAX_ATTEMPTS = 20;
const MAX_TRACKED_IPS = 500;
const failedShareAttempts = new Map<
  string,
  { count: number; resetAtMs: number }
>();

function getShareRateLimitRetryAfter(ip: string): number | null {
  if (!ip || ip === "unknown") return null;
  const now = Date.now();
  const entry = failedShareAttempts.get(ip);
  if (!entry || entry.resetAtMs <= now) return null;
  if (entry.count >= SHARE_FAIL_MAX_ATTEMPTS) {
    return Math.max(1, Math.ceil((entry.resetAtMs - now) / 1000));
  }
  return null;
}

function recordFailedShareAttempt(ip: string): void {
  if (!ip || ip === "unknown") return;
  const now = Date.now();
  const entry = failedShareAttempts.get(ip);
  if (entry && entry.resetAtMs > now) {
    entry.count += 1;
    return;
  }
  if (failedShareAttempts.size >= MAX_TRACKED_IPS) {
    for (const [key, value] of failedShareAttempts.entries()) {
      if (value.resetAtMs <= now) failedShareAttempts.delete(key);
    }
    if (failedShareAttempts.size >= MAX_TRACKED_IPS) {
      const oldest = failedShareAttempts.keys().next().value;
      if (oldest) failedShareAttempts.delete(oldest);
    }
  }
  failedShareAttempts.set(ip, {
    count: 1,
    resetAtMs: now + SHARE_FAIL_WINDOW_MS,
  });
}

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
    const forwardedIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const retryAfter = getShareRateLimitRetryAfter(forwardedIp);
    if (retryAfter !== null) {
      return NextResponse.json(
        { error: "Too many invalid share requests. Try again shortly." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } },
      );
    }

    const result = await signMediaForShareToken(shareToken, photoIds, variant);
    if (!result.ok) {
      if (result.status === 403) {
        recordFailedShareAttempt(forwardedIp);
      }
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
