import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createFixedWindowRateLimiter } from "./route-helpers";

describe("fixed-window API rate limiter", () => {
  it("allows up to maxAttempts and returns Retry-After seconds once exceeded", () => {
    const limiter = createFixedWindowRateLimiter({
      windowMs: 60_000,
      maxAttempts: 2,
      maxTrackedKeys: 3,
    });

    expect(limiter.checkAndRecord("k1", 1000)).toBeNull();
    expect(limiter.checkAndRecord("k1", 2000)).toBeNull();
    expect(limiter.checkAndRecord("k1", 3000)).toBe(58);

    limiter.clear("k1");
    expect(limiter.getRetryAfterSeconds("k1", 4000)).toBeNull();
  });

  it("resets after window expiry and bounds tracked key count", () => {
    const limiter = createFixedWindowRateLimiter({
      windowMs: 1000,
      maxAttempts: 1,
      maxTrackedKeys: 2,
    });

    limiter.recordAttempt("a", 0);
    expect(limiter.getRetryAfterSeconds("a", 500)).toBe(1);
    expect(limiter.getRetryAfterSeconds("a", 1001)).toBeNull();

    limiter.recordAttempt("b", 1002);
    limiter.recordAttempt("c", 1003);
    limiter.recordAttempt("d", 1004);
    expect(limiter.getRetryAfterSeconds("b", 1005)).toBeNull();
    expect(limiter.getRetryAfterSeconds("d", 1005)).toBe(1);
  });
});
