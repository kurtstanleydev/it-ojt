import "server-only";
import type { NextRequest } from "next/server";
import { sanitizeNextPath } from "@/lib/auth/redirects";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const SAFE_HOST_REGEX = /^[a-z0-9.-]+(?::\d{1,5})?$/i;

function extractHost(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const withProto = trimmed.includes("://") ? trimmed : `https://${trimmed}`;
    return new URL(withProto).host.toLowerCase();
  } catch {
    return null;
  }
}

function getAllowedProductionHosts(request: NextRequest): Set<string> {
  const allowed = new Set<string>();
  const candidates = [
    request.nextUrl.host,
    extractHost(process.env.NEXT_PUBLIC_APP_URL),
    extractHost(process.env.VERCEL_URL),
    extractHost(process.env.VERCEL_BRANCH_URL),
    extractHost(process.env.VERCEL_PROJECT_PRODUCTION_URL),
    extractHost(process.env.URL),
    extractHost(process.env.DEPLOY_PRIME_URL),
  ];
  for (const host of candidates) {
    if (host) allowed.add(host.toLowerCase());
  }
  return allowed;
}

export function getPublicOrigin(request: NextRequest): string {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();

  if (
    forwardedHost &&
    process.env.NODE_ENV === "production" &&
    SAFE_HOST_REGEX.test(forwardedHost) &&
    !forwardedHost.includes("..")
  ) {
    const allowedHosts = getAllowedProductionHosts(request);
    if (allowedHosts.has(forwardedHost)) {
      const isLocal =
        forwardedHost.startsWith("localhost") ||
        forwardedHost.startsWith("127.0.0.1");
      return `${isLocal ? "http" : "https"}://${forwardedHost}`;
    }
  }
  return request.nextUrl.origin;
}

export async function resolveAuthCallbackRedirect(
  request: NextRequest,
): Promise<URL> {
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
      return new URL(failureUrl, origin);
    }
    user = exchangeData.user;
  } else if (tokenHash && otpType === "recovery") {
    const { data: verifyData, error: verifyError } =
      await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: "recovery",
      });
    if (verifyError || !verifyData?.user) {
      return new URL(failureUrl, origin);
    }
    user = verifyData.user;
  } else {
    return new URL(failureUrl, origin);
  }

  if (isRecoveryFlow) {
    return new URL("/reset-password", origin);
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Failed checking profile in OAuth callback:", profileError.message);
    // Clear local session cookies so /login does not bounce back to / and hide the error.
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    return new URL("/login?error=auth_callback_failed", origin);
  }

  const destination = profile ? nextPath : "/onboarding";
  return new URL(destination, origin);
}
