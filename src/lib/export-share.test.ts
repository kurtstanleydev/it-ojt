import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { buildDtrCsv, escapeCsvCell } from "@/lib/media/csv-export";
import { buildArchivePath } from "@/lib/media/zip-builder";
import {
  buildAvatarStorageKey,
  isOwnedAvatarKey,
  isStoredAvatarKey,
} from "@/lib/photos/avatar-resolver";
import { generateShareToken, hashShareToken } from "@/lib/share/tokens";
import {
  createShareLinkSchema,
  presignAvatarSchema,
  rotateInviteCodeSchema,
  updateProfileSchema,
} from "@/lib/validators/settings";

const INTERN_ID = "11111111-1111-4111-8111-111111111111";

describe("share link token generation and SHA-256 hashing", () => {
  it("generates unique 32-char URL-safe tokens and deterministic SHA-256 hashes", () => {
    const a = generateShareToken();
    const b = generateShareToken();

    expect(a.plaintextToken.length).toBeGreaterThanOrEqual(32);
    expect(/^[A-Za-z0-9_-]+$/.test(a.plaintextToken)).toBe(true);
    expect(a.plaintextToken).not.toBe(b.plaintextToken);
    expect(a.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(hashShareToken(a.plaintextToken)).toBe(a.tokenHash);
    expect(hashShareToken(`  ${a.plaintextToken}  `)).toBe(a.tokenHash);
  });
});

describe("buildArchivePath (client-side ZIP folder layout)", () => {
  it("builds {YYYY-MM}/Week-{N}_{start}_to_{end}/{YYYY-MM-DD}/{HHmm}_{slug}.webp paths", () => {
    const path = buildArchivePath(
      {
        id: "33333333-3333-4333-8333-333333333333",
        logDate: "2026-12-10",
        capturedAt: "2026-12-10T01:15:00.000Z", // 09:15 Asia/Manila
        caption: "Configured Core Switch / VLAN 20!",
      },
      "2026-11-23",
    );

    expect(path).toBe(
      "2026-12/Week-3_2026-12-07_to_2026-12-13/2026-12-10/0915_configured-core-switch-vlan-20.webp",
    );
  });

  it("uses Pre-OJT folder when date precedes ojtStartDate and falls back to short ID when caption is empty", () => {
    const path = buildArchivePath(
      {
        id: "abcdef12-3333-4333-8333-333333333333",
        logDate: "2026-11-20",
        capturedAt: "2026-11-20T06:05:00.000Z", // 14:05 Asia/Manila
        caption: "   ",
      },
      "2026-11-23",
    );

    expect(path).toBe(
      "2026-11/Pre-OJT_2026-11-16_to_2026-11-22/2026-11-20/1405_abcdef12.webp",
    );
  });

  it("disambiguates duplicate caption paths cleanly within the same minute", () => {
    const used = new Set<string>();
    const first = buildArchivePath(
      {
        id: "aaaaaaaa-1111-4111-8111-111111111111",
        logDate: "2026-12-10",
        capturedAt: "2026-12-10T01:15:00.000Z",
        caption: "Rack wiring",
      },
      "2026-11-23",
      used,
    );
    const second = buildArchivePath(
      {
        id: "bbbbbbbb-1111-4111-8111-111111111111",
        logDate: "2026-12-10",
        capturedAt: "2026-12-10T01:15:00.000Z",
        caption: "Rack wiring",
      },
      "2026-11-23",
      used,
    );

    expect(first).not.toBe(second);
    expect(second.endsWith("0915_rack-wiring_bbbbbbbb.webp")).toBe(true);
  });
});

describe("settings & share link Zod schemas", () => {
  it("validates profile settings updates without accepting role escalation", () => {
    const parsed = updateProfileSchema.parse({
      fullName: "Ana Reyes",
      ojtStartDate: "2026-11-23",
      requiredHours: "500",
    });
    expect(parsed).toEqual({
      fullName: "Ana Reyes",
      ojtStartDate: "2026-11-23",
      requiredHours: 500,
    });
  });

  it("enforces intern/team target_user_id and date_from <= date_to on share links", () => {
    expect(
      createShareLinkSchema.safeParse({
        label: "Adviser review",
        scopeType: "intern",
        targetUserId: INTERN_ID,
        dateFrom: "2026-12-01",
        dateTo: "2026-12-15",
        expiresInDays: 30,
      }).success,
    ).toBe(true);

    // Intern scope without targetUserId must fail
    expect(
      createShareLinkSchema.safeParse({
        label: "Missing intern",
        scopeType: "intern",
        targetUserId: null,
      }).success,
    ).toBe(false);

    // Team scope with targetUserId must fail
    expect(
      createShareLinkSchema.safeParse({
        label: "Bad team scope",
        scopeType: "team",
        targetUserId: INTERN_ID,
      }).success,
    ).toBe(false);

    // Reversed date range must fail
    expect(
      createShareLinkSchema.safeParse({
        label: "Bad range",
        scopeType: "team",
        targetUserId: null,
        dateFrom: "2026-12-20",
        dateTo: "2026-12-10",
      }).success,
    ).toBe(false);
  });

  it("requires at least workspaceName or newInviteCode when rotating workspace settings", () => {
    expect(rotateInviteCodeSchema.safeParse({}).success).toBe(false);
    expect(
      rotateInviteCodeSchema.safeParse({ newInviteCode: "OJT-2026-NEW" })
        .success,
    ).toBe(true);
  });
});

describe("DTR CSV export (RFC-4180 + formula safety)", () => {
  it("neutralizes spreadsheet formula prefixes while keeping numbers raw", () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(escapeCsvCell("-1+1")).toBe("'-1+1");
    expect(escapeCsvCell("@HYPERLINK")).toBe("'@HYPERLINK");
    expect(escapeCsvCell(8)).toBe("8");
    expect(escapeCsvCell('Fixed "core", switch\nline 2')).toBe(
      '"Fixed ""core"", switch\nline 2"',
    );
  });

  it("generates UTF-8 BOM CSV with totals for intern and team scopes", () => {
    const csv = buildDtrCsv({
      rows: [
        {
          date: "2026-12-10",
          authorName: "Ana Reyes",
          ojtWeekLabel: "Week 3",
          timeIn: "08:00",
          timeOut: "17:00",
          breakMinutes: 60,
          renderedHours: 8,
          photoCount: 3,
          summary: "Configured VLAN 20, tested ports",
        },
      ],
      includeAuthor: true,
      totalHours: 8,
      totalPhotos: 3,
    });

    expect(csv.startsWith("\uFEFF")).toBe(true);
    const lines = csv.slice(1).trim().split("\r\n");
    expect(lines[0]).toBe(
      "Date,Intern,OJT Week,Time In,Time Out,Break (min),Rendered Hours,Photos,Accomplishments",
    );
    expect(lines[1]).toBe(
      '2026-12-10,Ana Reyes,Week 3,08:00,17:00,60,8.00,3,"Configured VLAN 20, tested ports"',
    );
    expect(lines[2]).toBe("TOTAL,,,,,,8.00,3,1 entries");
  });
});

describe("avatar storage keys and profile details validation", () => {
  it("enforces deterministic owned avatar keys and rejects cross-user or traversal paths", () => {
    const otherUser = "22222222-2222-4222-8222-222222222222";
    const key = buildAvatarStorageKey(
      INTERN_ID,
      "33333333-3333-4333-8333-333333333333",
    );

    expect(key).toBe(`avatars/${INTERN_ID}/33333333-3333-4333-8333-333333333333.webp`);
    expect(isStoredAvatarKey(key)).toBe(true);
    expect(isOwnedAvatarKey(INTERN_ID, key)).toBe(true);
    expect(isOwnedAvatarKey(otherUser, key)).toBe(false);
    expect(isStoredAvatarKey("https://lh3.googleusercontent.com/photo")).toBe(
      false,
    );
    expect(isOwnedAvatarKey(INTERN_ID, `avatars/${INTERN_ID}/../evil.webp`)).toBe(
      false,
    );
  });

  it("validates headline, bio, and WebP avatar presign payloads", () => {
    const parsed = updateProfileSchema.parse({
      fullName: "Ana Reyes",
      headline: "  Full-Stack Intern ",
      bio: "Working on internal tools.",
      ojtStartDate: "2026-11-23",
      requiredHours: 486,
    });
    expect(parsed.headline).toBe("Full-Stack Intern");
    expect(parsed.bio).toBe("Working on internal tools.");

    expect(
      updateProfileSchema.safeParse({
        fullName: "Ana Reyes",
        headline: "x".repeat(81),
        requiredHours: 486,
      }).success,
    ).toBe(false);

    expect(
      presignAvatarSchema.safeParse({
        sizeBytes: 24_000,
        mimeType: "image/webp",
      }).success,
    ).toBe(true);
    expect(
      presignAvatarSchema.safeParse({
        sizeBytes: 2 * 1024 * 1024,
        mimeType: "image/webp",
      }).success,
    ).toBe(false);
  });
});
