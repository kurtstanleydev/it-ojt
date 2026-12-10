import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  arePairedPhotoKeys,
  buildPhotoObjectKeys,
  isOwnedPhotoKey,
} from "./keys";
import { getFlooredSigningDate } from "./presign";
import {
  commitPhotoSchema,
  MAX_FULL_IMAGE_BYTES,
  MAX_THUMB_IMAGE_BYTES,
  presignUploadSchema,
  signMediaSchema,
} from "@/lib/validators/media";

const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_B = "22222222-2222-4222-8222-222222222222";
const PHOTO_ID = "33333333-3333-4333-8333-333333333333";
const OTHER_PHOTO_ID = "44444444-4444-4444-8444-444444444444";

describe("R2 object key builders and anti-spoofing guards", () => {
  it("builds deterministic full and thumbnail keys under interns/{userId}/{YYYY-MM}/{YYYY-MM-DD}/", () => {
    const keys = buildPhotoObjectKeys(USER_A, "2026-12-10", PHOTO_ID);
    expect(keys).toEqual({
      r2Key: `interns/${USER_A}/2026-12/2026-12-10/${PHOTO_ID}.webp`,
      thumbR2Key: `interns/${USER_A}/2026-12/2026-12-10/${PHOTO_ID}_thumb.webp`,
    });
    expect(isOwnedPhotoKey(USER_A, keys.r2Key, "full")).toBe(true);
    expect(isOwnedPhotoKey(USER_A, keys.thumbR2Key, "thumb")).toBe(true);
    expect(arePairedPhotoKeys(USER_A, keys.r2Key, keys.thumbR2Key)).toBe(true);
  });

  it("rejects cross-user keys, path traversal, mismatched stems, and non-WebP extensions", () => {
    const userAKeys = buildPhotoObjectKeys(USER_A, "2026-12-10", PHOTO_ID);
    const otherKeys = buildPhotoObjectKeys(USER_A, "2026-12-10", OTHER_PHOTO_ID);

    expect(isOwnedPhotoKey(USER_B, userAKeys.r2Key, "full")).toBe(false);
    expect(isOwnedPhotoKey(USER_A, userAKeys.r2Key, "thumb")).toBe(false);
    expect(
      isOwnedPhotoKey(
        USER_A,
        `interns/${USER_A}/2026-12/../2026-12-10/${PHOTO_ID}.webp`,
        "full",
      ),
    ).toBe(false);
    expect(
      isOwnedPhotoKey(
        USER_A,
        `interns/${USER_A}/2026-11/2026-12-10/${PHOTO_ID}.webp`,
        "full",
      ),
    ).toBe(false);
    expect(
      isOwnedPhotoKey(
        USER_A,
        `interns/${USER_A}/2026-12/2026-12-10/${PHOTO_ID}.jpg`,
        "full",
      ),
    ).toBe(false);
    expect(arePairedPhotoKeys(USER_A, userAKeys.r2Key, otherKeys.thumbR2Key)).toBe(
      false,
    );
  });
});

describe("getFlooredSigningDate (SigV4 15-minute browser caching window)", () => {
  it("floors UTC timestamps to :00, :15, :30, :45 boundaries", () => {
    expect(
      getFlooredSigningDate(new Date("2026-12-10T06:00:00.000Z")).toISOString(),
    ).toBe("2026-12-10T06:00:00.000Z");

    expect(
      getFlooredSigningDate(new Date("2026-12-10T06:14:59.999Z")).toISOString(),
    ).toBe("2026-12-10T06:00:00.000Z");

    expect(
      getFlooredSigningDate(new Date("2026-12-10T06:15:00.000Z")).toISOString(),
    ).toBe("2026-12-10T06:15:00.000Z");

    expect(
      getFlooredSigningDate(new Date("2026-12-10T06:44:59.500Z")).toISOString(),
    ).toBe("2026-12-10T06:30:00.000Z");

    expect(
      getFlooredSigningDate(new Date("2026-12-10T23:59:59.999Z")).toISOString(),
    ).toBe("2026-12-10T23:45:00.000Z");
  });
});

describe("media Zod validators", () => {
  it("enforces WebP MIME type and 5 MB / 1 MB size ceilings on presign requests", () => {
    expect(
      presignUploadSchema.safeParse({
        logDate: "2026-12-10",
        fullSizeBytes: 350_000,
        thumbSizeBytes: 42_000,
        mimeType: "image/webp",
      }).success,
    ).toBe(true);

    expect(
      presignUploadSchema.safeParse({
        logDate: "2026-12-10",
        fullSizeBytes: MAX_FULL_IMAGE_BYTES + 1,
        thumbSizeBytes: 42_000,
        mimeType: "image/webp",
      }).success,
    ).toBe(false);

    expect(
      presignUploadSchema.safeParse({
        logDate: "2026-12-10",
        fullSizeBytes: 350_000,
        thumbSizeBytes: MAX_THUMB_IMAGE_BYTES + 1,
        mimeType: "image/webp",
      }).success,
    ).toBe(false);

    expect(
      presignUploadSchema.safeParse({
        logDate: "2026-12-10",
        fullSizeBytes: 350_000,
        thumbSizeBytes: 42_000,
        mimeType: "image/jpeg",
      }).success,
    ).toBe(false);
  });

  it("deduplicates tags case-insensitively on commitPhotoSchema", () => {
    const parsed = commitPhotoSchema.parse({
      r2Key: `interns/${USER_A}/2026-12/2026-12-10/${PHOTO_ID}.webp`,
      thumbR2Key: `interns/${USER_A}/2026-12/2026-12-10/${PHOTO_ID}_thumb.webp`,
      capturedAt: "2026-12-10T01:30:00.000Z",
      caption: "  Configured switch VLANs  ",
      tags: ["Networking", "networking", " Hardware "],
      width: 1920,
      height: 1080,
      sizeBytes: 240_000,
      mimeType: "image/webp",
    });

    expect(parsed.caption).toBe("Configured switch VLANs");
    expect(parsed.tags).toEqual(["Networking", "Hardware"]);
  });

  it("validates signMediaSchema batch limits and UUIDs", () => {
    expect(
      signMediaSchema.safeParse({
        photoIds: [PHOTO_ID],
        variant: "thumb",
      }).success,
    ).toBe(true);

    expect(
      signMediaSchema.safeParse({
        photoIds: [],
      }).success,
    ).toBe(false);

    expect(
      signMediaSchema.safeParse({
        photoIds: ["not-a-uuid"],
      }).success,
    ).toBe(false);
  });
});
