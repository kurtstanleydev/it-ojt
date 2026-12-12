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
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/");

  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=auth_callback_failed", origin),
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data: exchangeData, error: exchangeError } =
    await supabase.auth.exchangeCodeForSession(code);

  const user = exchangeData?.user ?? null;
  if (exchangeError || !user) {
    return NextResponse.redirect(
      new URL("/login?error=auth_callback_failed", origin),
    );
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
