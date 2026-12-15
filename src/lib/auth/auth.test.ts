import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  decryptInviteCode,
  encryptInviteCode,
  hashInviteCode,
  hashInviteCodeAsync,
  maskInviteCode,
  verifyInviteCode,
  verifyInviteCodeAsync,
  verifyPlaintextSecret,
} from "./invite";
import { sanitizeNextPath } from "./redirects";
import { getPublicOrigin } from "./callback-service";
import { verifyInviteSchema } from "@/lib/validators/auth";

describe("invite code hashing and verification", () => {
  it("hashes with salted scrypt (sync & async) and verifies matching codes", async () => {
    const [hashA, hashB] = await Promise.all([
      hashInviteCodeAsync("OJT-TEAM-2026"),
      hashInviteCodeAsync("OJT-TEAM-2026"),
    ]);
    const syncHash = hashInviteCode("OJT-TEAM-2026");

    expect(hashA.startsWith("scrypt$")).toBe(true);
    expect(syncHash.startsWith("scrypt$")).toBe(true);
    expect(hashA).not.toBe(hashB);
    expect(syncHash).not.toBe(hashA);

    const [asyncMatch, asyncTrimmed, asyncWrong] = await Promise.all([
      verifyInviteCodeAsync("OJT-TEAM-2026", hashA),
      verifyInviteCodeAsync("  OJT-TEAM-2026  ", hashA),
      verifyInviteCodeAsync("WRONG-CODE", hashA),
    ]);
    expect(asyncMatch).toBe(true);
    expect(asyncTrimmed).toBe(true);
    expect(asyncWrong).toBe(false);

    expect(verifyInviteCode("  OJT-TEAM-2026  ", syncHash)).toBe(true);
    expect(verifyInviteCode("WRONG-CODE", syncHash)).toBe(false);
  });

  it("supports legacy SHA-256 hex digest verification", () => {
    const shaHash = createHash("sha256")
      .update("LEGACY-INVITE", "utf8")
      .digest("hex");

    expect(verifyInviteCode("LEGACY-INVITE", shaHash)).toBe(true);
    expect(verifyInviteCode("WRONG-INVITE", shaHash)).toBe(false);
  });

  it("returns false safely on malformed stored hashes or empty input", () => {
    const wellFormedDummyHash = `scrypt$00112233445566778899aabbccddeeff$${"00".repeat(64)}`;
    expect(verifyInviteCode("OJT-TEAM-2026", "scrypt$bad")).toBe(false);
    expect(verifyInviteCode("OJT-TEAM-2026", "not-a-hash")).toBe(false);
    expect(verifyInviteCode("   ", wellFormedDummyHash)).toBe(false);
  });

  it("verifies plaintext bootstrap secrets in constant time", () => {
    expect(verifyPlaintextSecret("BOOT-CODE-123", "BOOT-CODE-123")).toBe(true);
    expect(verifyPlaintextSecret("  BOOT-CODE-123 ", "BOOT-CODE-123")).toBe(true);
    expect(verifyPlaintextSecret("BOOT-CODE-999", "BOOT-CODE-123")).toBe(false);
    expect(verifyPlaintextSecret("", "BOOT-CODE-123")).toBe(false);
  });

  it("masks invite codes cleanly for admin preview across formats", () => {
    expect(maskInviteCode("OJT-8A2C-7K9P")).toBe("OJT-••••-7K9P");
    expect(maskInviteCode("IT-OJT-2026")).toBe("IT-••••-2026");
    expect(maskInviteCode("TEAMCODE99")).toBe("TEA••••E99");
    expect(maskInviteCode("ABC123")).toBe("AB••••3");
    expect(maskInviteCode("1234")).toBe("••••");
  });

  it("encrypts and decrypts active invite codes with AES-256-GCM and rejects tampered data", () => {
    const secret = "test-service-role-key-secret-material";
    const cipherA = encryptInviteCode("  OJT-8A2C-7K9P  ", secret);
    const cipherB = encryptInviteCode("OJT-8A2C-7K9P", secret);

    expect(cipherA.startsWith("aes256gcm$")).toBe(true);
    expect(cipherA).not.toBe(cipherB);
    expect(decryptInviteCode(cipherA, secret)).toBe("OJT-8A2C-7K9P");
    expect(decryptInviteCode(cipherA, "wrong-secret")).toBeNull();
    expect(decryptInviteCode("not-valid", secret)).toBeNull();
    expect(decryptInviteCode(null, secret)).toBeNull();
  });
});

describe("sanitizeNextPath (open-redirect protection)", () => {
  it("allows valid internal relative paths and query strings", () => {
    expect(sanitizeNextPath("/")).toBe("/");
    expect(sanitizeNextPath("/day/2026-12-10")).toBe("/day/2026-12-10");
    expect(sanitizeNextPath("/reports?month=2026-12")).toBe(
      "/reports?month=2026-12",
    );
  });

  it("blocks external URLs, protocol-relative URLs, control chars, backslashes, and auth loops", () => {
    expect(sanitizeNextPath("https://evil.example/phish")).toBe("/");
    expect(sanitizeNextPath("//evil.example")).toBe("/");
    expect(sanitizeNextPath("/\t/evil.example")).toBe("/");
    expect(sanitizeNextPath("/\r\n/evil.example")).toBe("/");
    expect(sanitizeNextPath("/\\evil.example")).toBe("/");
    expect(sanitizeNextPath("/login")).toBe("/");
    expect(sanitizeNextPath("/signup?ref=x")).toBe("/");
    expect(sanitizeNextPath("/auth/callback?code=123")).toBe("/");
    expect(sanitizeNextPath(undefined)).toBe("/");
  });

  it("rejects spoofed X-Forwarded-Host headers in production while accepting allowlisted hosts", () => {
    const prevEnv = process.env.NODE_ENV;
    const prevAppUrl = process.env.NEXT_PUBLIC_APP_URL;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      process.env.NEXT_PUBLIC_APP_URL = "https://it-ojt.vercel.app";

      const makeReq = (forwardedHost: string) =>
        ({
          headers: new Headers({ "x-forwarded-host": forwardedHost }),
          nextUrl: new URL("https://internal-origin.example/auth/callback"),
        }) as unknown as import("next/server").NextRequest;

      expect(getPublicOrigin(makeReq("evil.attacker.com"))).toBe("https://internal-origin.example");
      expect(getPublicOrigin(makeReq("it-ojt.vercel.app"))).toBe("https://it-ojt.vercel.app");
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
      process.env.NEXT_PUBLIC_APP_URL = prevAppUrl;
    }
  });
});

describe("verifyInviteSchema", () => {
  it("validates onboarding payload and leaves omitted requiredHours undefined for workspace default", () => {
    const parsed = verifyInviteSchema.parse({
      inviteCode: "  IT-OJT-2026  ",
      fullName: "Maria Santos",
      ojtStartDate: "2026-11-23",
    });

    expect(parsed).toEqual({
      inviteCode: "IT-OJT-2026",
      fullName: "Maria Santos",
      ojtStartDate: "2026-11-23",
      requiredHours: undefined,
    });
  });

  it("normalizes empty ojtStartDate to null and rejects invalid dates, booleans, or hours", () => {
    const emptyDate = verifyInviteSchema.parse({
      inviteCode: "IT-OJT-2026",
      fullName: "Jose Rizal",
      ojtStartDate: "",
      requiredHours: "500",
    });
    expect(emptyDate.ojtStartDate).toBeNull();
    expect(emptyDate.requiredHours).toBe(500);

    expect(
      verifyInviteSchema.safeParse({
        inviteCode: "IT-OJT-2026",
        fullName: "Jose Rizal",
        requiredHours: true,
      }).success,
    ).toBe(false);

    expect(
      verifyInviteSchema.safeParse({
        inviteCode: "IT-OJT-2026",
        fullName: "Jose Rizal",
        requiredHours: null,
      }).success,
    ).toBe(false);

    expect(
      verifyInviteSchema.safeParse({
        inviteCode: "IT-OJT-2026",
        fullName: "Jose Rizal",
        ojtStartDate: "2026-02-30",
      }).success,
    ).toBe(false);

    expect(
      verifyInviteSchema.safeParse({
        inviteCode: "12",
        fullName: "A",
        requiredHours: -10,
      }).success,
    ).toBe(false);
  });
});
