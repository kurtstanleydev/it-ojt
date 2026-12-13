import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const rpcMock = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({
    rpc: rpcMock,
  }),
}));

import { createDistributedRateLimiter } from "@/lib/api/rate-limit";

describe("createDistributedRateLimiter", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("enforces distributed RPC responses when Postgres RPC is available", async () => {
    rpcMock.mockReturnValueOnce({
      abortSignal: () =>
        Promise.resolve({
          data: [{ blocked: false, retry_after_seconds: 0 }],
          error: null,
        }),
    });
    rpcMock.mockReturnValueOnce({
      abortSignal: () =>
        Promise.resolve({
          data: [{ blocked: true, retry_after_seconds: 120 }],
          error: null,
        }),
    });

    const limiter = createDistributedRateLimiter({
      namespace: "test-rpc",
      windowSeconds: 600,
      maxAttempts: 2,
    });

    expect(await limiter.checkAndRecord("u:1")).toBeNull();
    expect(await limiter.checkAndRecord("u:1")).toBe(120);
  });

  it("falls back cleanly to in-memory fixed-window limiter if RPC fails or is unmigrated", async () => {
    rpcMock.mockImplementation(() => ({
      abortSignal: () =>
        Promise.resolve({
          data: null,
          error: { code: "42883", message: "function does not exist" },
        }),
    }));

    const limiter = createDistributedRateLimiter({
      namespace: "test-fallback",
      windowSeconds: 600,
      maxAttempts: 2,
    });

    expect(await limiter.checkAndRecord("ip:1.2.3.4")).toBeNull();
    expect(await limiter.checkAndRecord("ip:1.2.3.4")).toBeNull();
    const blocked = await limiter.checkAndRecord("ip:1.2.3.4");
    expect(blocked).not.toBeNull();
    expect(blocked!).toBeGreaterThan(0);

    await limiter.clear("ip:1.2.3.4");
    expect(await limiter.checkAndRecord("ip:1.2.3.4")).toBeNull();
  });
});
