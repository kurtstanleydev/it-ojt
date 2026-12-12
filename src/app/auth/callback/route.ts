import { NextResponse, type NextRequest } from "next/server";
import { sanitizeNextPath } from "@/lib/auth/redirects";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const SAFE_HOST_REGEX = /^[a-z0-9.-]+(?::\d{1,5})?$/i;

function getPublicOrigin(request: NextRequest): string {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const rawProto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  const forwardedProto =
    rawProto === "https" || rawProto === "http" ? rawProto : "https";

  if (
    forwardedHost &&
    process.env.NODE_ENV === "production" &&
    SAFE_HOST_REGEX.test(forwardedHost) &&
    !forwardedHost.includes("..")
  ) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return request.nextUrl.origin;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = getPublicOrigin(request);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type");
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/");
  const isRecoveryFlow =
    nextPath === "/reset-password" || otpType === "recovery";
  const failureUrl = isRecoveryFlow
    ? "/forgot-password?error=reset_link_expired"
    : "/login?error=auth_callback_failed";

  const supabase = await createServerSupabaseClient();
  let user = null;

  if (code) {
    const { data: exchangeData, error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError || !exchangeData?.user) {
      return NextResponse.redirect(new URL(failureUrl, origin));
    }
    user = exchangeData.user;
  } else if (tokenHash && otpType === "recovery") {
    const { data: verifyData, error: verifyError } =
      await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: "recovery",
      });
    if (verifyError || !verifyData?.user) {
      return NextResponse.redirect(new URL(failureUrl, origin));
    }
    user = verifyData.user;
  } else {
    return NextResponse.redirect(new URL(failureUrl, origin));
  }

  if (isRecoveryFlow) {
    return NextResponse.redirect(new URL("/reset-password", origin));
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Failed checking profile in OAuth callback:", profileError.message);
    return NextResponse.redirect(
      new URL("/login?error=auth_callback_failed", origin),
    );
  }

  const destination = profile ? nextPath : "/onboarding";
  return NextResponse.redirect(new URL(destination, origin));
}
