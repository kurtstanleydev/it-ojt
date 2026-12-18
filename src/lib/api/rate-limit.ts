import "server-only";
import { NextResponse } from "next/server";
import {
  createFixedWindowRateLimiter,
  type FixedWindowRateLimiter,
} from "@/lib/api/route-helpers";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export interface DistributedLimiterOptions {
  namespace: string;
  windowSeconds: number;
  maxAttempts: number;
}

export interface DistributedRateLimiter {
  checkAndRecord: (key: string) => Promise<number | null>;
  getRetryAfterSeconds: (key: string) => Promise<number | null>;
  recordAttempt: (key: string) => Promise<void>;
  clear: (key: string) => Promise<void>;
}

const RPC_TIMEOUT_MS = 2_000;

export function createDistributedRateLimiter(
  options: DistributedLimiterOptions,
): DistributedRateLimiter {
  const { namespace, windowSeconds, maxAttempts } = options;
  const fallback: FixedWindowRateLimiter = createFixedWindowRateLimiter({
    windowMs: windowSeconds * 1000,
    maxAttempts,
  });

  function scopedKey(key: string): string {
    return `${namespace}:${key}`;
  }

  async function callCheckRpc(
    key: string,
    increment: boolean,
  ): Promise<{ ok: true; retryAfter: number | null } | { ok: false }> {
    try {
      const admin = createAdminSupabaseClient();
      const { data, error } = await admin
        .rpc("check_rate_limit", {
          p_key: scopedKey(key),
          p_window_seconds: windowSeconds,
          p_max_attempts: maxAttempts,
          p_increment: increment,
        })
        .abortSignal(AbortSignal.timeout(RPC_TIMEOUT_MS));

      if (error || !Array.isArray(data) || data.length === 0) {
        return { ok: false };
      }

      const row = data[0];
      if (!row) return { ok: false };
      return {
        ok: true,
        retryAfter: row.blocked ? Math.max(1, Number(row.retry_after_seconds) || 1) : null,
      };
    } catch {
      return { ok: false };
    }
  }

  async function checkAndRecord(key: string): Promise<number | null> {
    const rpc = await callCheckRpc(key, true);
    if (rpc.ok) return rpc.retryAfter;
    return fallback.checkAndRecord(key);
  }

  async function getRetryAfterSeconds(key: string): Promise<number | null> {
    const rpc = await callCheckRpc(key, false);
    if (rpc.ok) return rpc.retryAfter;
    return fallback.getRetryAfterSeconds(key);
  }

  async function recordAttempt(key: string): Promise<void> {
    const rpc = await callCheckRpc(key, true);
    if (!rpc.ok) {
      fallback.recordAttempt(key);
    }
  }

  async function clear(key: string): Promise<void> {
    fallback.clear(key);
    try {
      const admin = createAdminSupabaseClient();
      await admin
        .rpc("clear_rate_limit", { p_key: scopedKey(key) })
        .abortSignal(AbortSignal.timeout(RPC_TIMEOUT_MS));
    } catch {
      // Non-blocking cleanup.
    }
  }

  return { checkAndRecord, getRetryAfterSeconds, recordAttempt, clear };
}

const presignLimiters = new Map<string, DistributedRateLimiter>();

export async function enforcePresignRateLimit(
  namespace: string,
  userId: string,
  maxAttempts = 90,
): Promise<NextResponse | null> {
  let limiter = presignLimiters.get(namespace);
  if (!limiter) {
    limiter = createDistributedRateLimiter({
      namespace: `presign:${namespace}`,
      windowSeconds: 10 * 60,
      maxAttempts,
    });
    presignLimiters.set(namespace, limiter);
  }
  const retryAfter = await limiter.checkAndRecord(`u:${userId}`);
  if (retryAfter !== null) {
    return NextResponse.json(
      { error: "Too many upload requests. Wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }
  return null;
}
