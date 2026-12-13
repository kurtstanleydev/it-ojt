import "server-only";
import type { JWK } from "@supabase/supabase-js";
import { getPublicEnv, hasPublicSupabaseEnv } from "@/lib/env";

const JWKS_CACHE_TTL_MS = 60 * 60 * 1000;
const JWKS_FETCH_TIMEOUT_MS = 3_000;

interface CachedJwks {
  keys: JWK[];
  expiresAtMs: number;
}

let cachedJwks: CachedJwks | null = null;
let inFlightFetch: Promise<{ keys: JWK[] } | null> | null = null;

/**
 * Module-scoped JWKS cache shared across per-request Supabase SSR clients.
 * Eliminates redundant `/.well-known/jwks.json` HTTP round-trips on every
 * proxy + RSC + API invocation while GoTrueClient still automatically falls
 * back to a fresh remote fetch if a token references an unknown `kid`.
 */
export async function getCachedSupabaseJwks(): Promise<{ keys: JWK[] } | undefined> {
  if (!hasPublicSupabaseEnv()) {
    return undefined;
  }

  const now = Date.now();
  if (cachedJwks && cachedJwks.expiresAtMs > now && cachedJwks.keys.length > 0) {
    return { keys: cachedJwks.keys };
  }

  if (!inFlightFetch) {
    const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } =
      getPublicEnv();
    const url = `${NEXT_PUBLIC_SUPABASE_URL.replace(/\/+$/, "")}/auth/v1/.well-known/jwks.json`;

    inFlightFetch = fetch(url, {
      headers: {
        apikey: NEXT_PUBLIC_SUPABASE_ANON_KEY,
      },
      signal: AbortSignal.timeout(JWKS_FETCH_TIMEOUT_MS),
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) {
          return null;
        }
        const payload = (await res.json()) as { keys?: JWK[] };
        if (!Array.isArray(payload.keys) || payload.keys.length === 0) {
          return null;
        }
        cachedJwks = {
          keys: payload.keys,
          expiresAtMs: Date.now() + JWKS_CACHE_TTL_MS,
        };
        return { keys: payload.keys };
      })
      .catch(() => null)
      .finally(() => {
        inFlightFetch = null;
      });
  }

  const resolved = await inFlightFetch;
  if (resolved) {
    return resolved;
  }
  // Fall back to last-known-good JWKS if a background refresh timed out;
  // GoTrueClient still fetches fresh keys if a token references an unknown `kid`.
  if (cachedJwks && cachedJwks.keys.length > 0) {
    return { keys: cachedJwks.keys };
  }
  return undefined;
}
