import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnv, hasPublicSupabaseEnv } from "@/lib/env";
import type { Database } from "@/types/database.types";

const AUTH_ENTRY_ROUTES = new Set(["/login", "/signup"]);

function isBypassRoute(pathname: string): boolean {
  return (
    pathname === "/auth/callback" ||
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

export async function updateSession(
  request: NextRequest,
): Promise<NextResponse> {
  if (!hasPublicSupabaseEnv()) {
    return NextResponse.next({ request });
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;

  if (isBypassRoute(pathname)) {
    return supabaseResponse;
  }

  if (AUTH_ENTRY_ROUTES.has(pathname)) {
    if (user) {
      return redirectWithCookies(new URL("/", request.url), supabaseResponse);
    }
    return supabaseResponse;
  }

  if (!user) {
    const loginUrl = new URL("/login", request.url);
    const requestedPath = `${pathname}${search}`;
    if (requestedPath && requestedPath !== "/") {
      loginUrl.searchParams.set("next", requestedPath);
    }
    return redirectWithCookies(loginUrl, supabaseResponse);
  }

  return supabaseResponse;
}
