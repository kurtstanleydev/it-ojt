import "server-only";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnv, hasPublicSupabaseEnv } from "@/lib/env";
import { getCachedSupabaseJwks } from "@/lib/supabase/jwks";
import type { Database } from "@/types/database.types";

const AUTH_ENTRY_ROUTES = new Set(["/login", "/signup", "/forgot-password"]);
const PASSWORD_RESET_ROUTE = "/reset-password";

function isBypassRoute(pathname: string): boolean {
  return (
    pathname === "/auth/callback" ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/sw.js" ||
    pathname === "/offline" ||
    pathname === "/apple-icon" ||
    pathname.startsWith("/pwa-icon/") ||
    pathname.startsWith("/share/") ||
    pathname === "/share" ||
    pathname.startsWith("/api/")
  );
}

function redirectWithCookies(
  url: URL,
  sourceResponse: NextResponse,
): NextResponse {
  const redirectResponse = NextResponse.redirect(url);
  for (const cookie of sourceResponse.cookies.getAll()) {
    redirectResponse.cookies.set(cookie);
  }
  return redirectResponse;
}

function hasSupabaseAuthCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some((cookie) => cookie.name.startsWith("sb-"));
}

function buildLoginRedirectUrl(request: NextRequest): URL {
  const { pathname, search } = request.nextUrl;
  const loginUrl = new URL("/login", request.url);
  const requestedPath = `${pathname}${search}`;
  if (requestedPath && requestedPath !== "/") {
    loginUrl.searchParams.set("next", requestedPath);
  }
  return loginUrl;
}

export async function updateSession(
  request: NextRequest,
): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  if (!hasPublicSupabaseEnv() || isBypassRoute(pathname)) {
    return NextResponse.next({ request });
  }

  // Fast-path unauthenticated requests: @supabase/ssr always stores session
  // tokens in `sb-*` cookies, so skipping client/JWKS work when none exist
  // avoids cold-start JWKS latency on /login, /signup, and anonymous redirects.
  if (!hasSupabaseAuthCookie(request)) {
    if (AUTH_ENTRY_ROUTES.has(pathname) || pathname === PASSWORD_RESET_ROUTE) {
      return NextResponse.next({ request });
    }
    return NextResponse.redirect(buildLoginRedirectUrl(request));
  }

  let supabaseResponse = NextResponse.next({ request });
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } =
    getPublicEnv();

  const supabase = createServerClient<Database>(
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Local asymmetric JWKS verification (ES256) with module-level JWKS caching
  // avoids a remote Auth/JWKS RTT on every navigation while still refreshing
  // expired tokens automatically.
  let isAuthenticated = false;
  try {
    const jwks = await getCachedSupabaseJwks();
    const { data: claimsData } = await supabase.auth.getClaims(
      undefined,
      jwks ? { jwks } : undefined,
    );
    isAuthenticated = Boolean(claimsData?.claims?.sub);
  } catch (err) {
    console.error("Failed verifying session claims in proxy:", err);
    isAuthenticated = false;
  }

  if (AUTH_ENTRY_ROUTES.has(pathname)) {
    if (isAuthenticated) {
      return redirectWithCookies(new URL("/", request.url), supabaseResponse);
    }
    return supabaseResponse;
  }

  if (pathname === PASSWORD_RESET_ROUTE) {
    return supabaseResponse;
  }

  if (!isAuthenticated) {
    return redirectWithCookies(
      buildLoginRedirectUrl(request),
      supabaseResponse,
    );
  }

  // Prevent edge CDNs or mobile bfcache from serving stale HTML with expired signed media URLs.
  supabaseResponse.headers.set(
    "Cache-Control",
    "private, no-cache, no-store, must-revalidate",
  );
  return supabaseResponse;
}
