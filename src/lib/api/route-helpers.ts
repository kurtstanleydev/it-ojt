import "server-only";
import { NextResponse } from "next/server";
import type { ZodTypeAny, z } from "zod";

export type ParsedJsonResult<T> =
  | { ok: true; data: T }
  | { ok: false; response: NextResponse };

export async function parseJsonWithSchema<S extends ZodTypeAny>(
  request: Request,
  schema: S,
  fallbackError: string,
): Promise<ParsedJsonResult<z.infer<S>>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 },
      ),
    };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? fallbackError },
        { status: 400 },
      ),
    };
  }

  return { ok: true, data: parsed.data };
}

export function getForwardedClientIp(request: Request): string {
  const platformIp =
    request.headers.get("x-nf-client-connection-ip") ||
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for");
  return platformIp?.split(",")[0]?.trim() || "unknown";
}

interface RateLimiterOptions {
  windowMs: number;
  maxAttempts: number;
  maxTrackedKeys?: number;
}

export interface FixedWindowRateLimiter {
  getRetryAfterSeconds: (key: string, nowMs?: number) => number | null;
  recordAttempt: (key: string, nowMs?: number) => void;
  checkAndRecord: (key: string, nowMs?: number) => number | null;
  clear: (key: string) => void;
}

export function createFixedWindowRateLimiter({
  windowMs,
  maxAttempts,
  maxTrackedKeys = 500,
}: RateLimiterOptions): FixedWindowRateLimiter {
  const entries = new Map<string, { count: number; resetAtMs: number }>();

  function pruneIfFull(now: number): void {
    if (entries.size < maxTrackedKeys) return;
    for (const [k, v] of entries.entries()) {
      if (v.resetAtMs <= now) entries.delete(k);
    }
    if (entries.size >= maxTrackedKeys) {
      const oldest = entries.keys().next().value;
      if (oldest) entries.delete(oldest);
    }
  }

  function getRetryAfterSeconds(key: string, now = Date.now()): number | null {
    const entry = entries.get(key);
    if (!entry || entry.resetAtMs <= now) return null;
    if (entry.count >= maxAttempts) {
      return Math.max(1, Math.ceil((entry.resetAtMs - now) / 1000));
    }
    return null;
  }

  function recordAttempt(key: string, now = Date.now()): void {
    const entry = entries.get(key);
    if (entry && entry.resetAtMs > now) {
      entry.count += 1;
      return;
    }
    pruneIfFull(now);
    entries.set(key, { count: 1, resetAtMs: now + windowMs });
  }

  function checkAndRecord(key: string, now = Date.now()): number | null {
    const retryAfter = getRetryAfterSeconds(key, now);
    if (retryAfter !== null) return retryAfter;
    recordAttempt(key, now);
    return null;
  }

  function clear(key: string): void {
    entries.delete(key);
  }

  return { getRetryAfterSeconds, recordAttempt, checkAndRecord, clear };
}
