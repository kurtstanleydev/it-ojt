import { NextResponse } from "next/server";
import { createDistributedRateLimiter } from "@/lib/api/rate-limit";
import {
  getForwardedClientIp,
  parseJsonWithSchema,
} from "@/lib/api/route-helpers";
import { completeInviteOnboarding } from "@/lib/auth/onboarding-service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyInviteSchema } from "@/lib/validators/auth";

const inviteLimiter = createDistributedRateLimiter({
  namespace: "invite",
  windowSeconds: 10 * 60,
  maxAttempts: 8,
});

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

  const ip = getForwardedClientIp(request);
  const retryAfter =
    (await inviteLimiter.checkAndRecord(`u:${user.id}`)) ??
    (ip !== "unknown" ? await inviteLimiter.checkAndRecord(`ip:${ip}`) : null);

  if (retryAfter !== null) {
    return NextResponse.json(
      { error: "Too many invite code attempts. Wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  const parsed = await parseJsonWithSchema(request, verifyInviteSchema, "Invalid form input.");
  if (!parsed.ok) return parsed.response;

  const result = await completeInviteOnboarding(user, parsed.data);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  await inviteLimiter.clear(`u:${user.id}`);
  return NextResponse.json(
    { alreadyMember: result.alreadyMember, profile: result.profile },
    { status: result.status },
  );
}
