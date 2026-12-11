import { NextResponse } from "next/server";
import { completeInviteOnboarding } from "@/lib/auth/onboarding-service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyInviteSchema } from "@/lib/validators/auth";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 8;
const MAX_TRACKED_KEYS = 500;
const attemptTracker = new Map<string, { count: number; resetAtMs: number }>();

function checkAndRecordAttempt(key: string): number | null {
  const now = Date.now();
  const entry = attemptTracker.get(key);

  if (entry && entry.resetAtMs > now) {
    if (entry.count >= RATE_LIMIT_MAX_ATTEMPTS) {
      return Math.max(1, Math.ceil((entry.resetAtMs - now) / 1000));
    }
    entry.count += 1;
    return null;
  }

  if (attemptTracker.size >= MAX_TRACKED_KEYS) {
    for (const [k, v] of attemptTracker.entries()) {
      if (v.resetAtMs <= now) {
        attemptTracker.delete(k);
      }
    }
    if (attemptTracker.size >= MAX_TRACKED_KEYS) {
      const oldest = attemptTracker.keys().next().value;
      if (oldest) {
        attemptTracker.delete(oldest);
      }
    }
  }

  attemptTracker.set(key, { count: 1, resetAtMs: now + RATE_LIMIT_WINDOW_MS });
  return null;
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Please sign in before entering an invite code." },
      { status: 401 },
    );
  }

  const forwardedIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const userRetry = checkAndRecordAttempt(`u:${user.id}`);
  const ipRetry =
    forwardedIp !== "unknown" ? checkAndRecordAttempt(`ip:${forwardedIp}`) : null;
  const retryAfter = userRetry ?? ipRetry;

  if (retryAfter !== null) {
    return NextResponse.json(
      {
        error: "Too many invite code attempts. Wait a few minutes and try again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfter) },
      },
    );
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

  const parsed = verifyInviteSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid form input.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const result = await completeInviteOnboarding(user, parsed.data);
  if ("error" in result) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  attemptTracker.delete(`u:${user.id}`);

  return NextResponse.json(
    { alreadyMember: result.alreadyMember, profile: result.profile },
    { status: result.status },
  );
}
