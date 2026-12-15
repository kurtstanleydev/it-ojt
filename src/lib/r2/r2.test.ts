import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  arePairedFeedKeys,
  arePairedPhotoKeys,
  buildFeedObjectKeys,
  buildPhotoObjectKeys,
  isOwnedDocumentKey,
  isOwnedFeedKey,
  isOwnedPhotoKey,
} from "./keys";
import { isSignedUrlStillFresh } from "./presign";
import {
  createFeedCommentSchema,
  createFeedPostSchema,
  presignFeedMediaSchema,
  toggleFeedReactionSchema,
} from "@/lib/validators/feed";
import {
  commitPhotoSchema,
  MAX_FULL_IMAGE_BYTES,
  MAX_THUMB_IMAGE_BYTES,
  presignUploadSchema,
  reviewPhotosSchema,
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

  it("validates reviewPhotosSchema decisions and limits", () => {
    expect(
      reviewPhotosSchema.safeParse({
        photoIds: [PHOTO_ID],
        decision: "approved",
      }).success,
    ).toBe(true);

    expect(
      reviewPhotosSchema.safeParse({
        photoIds: [PHOTO_ID],
        decision: "rejected",
        reviewNote: "Photo is blurry, please retake.",
      }).success,
    ).toBe(true);

    expect(
      reviewPhotosSchema.safeParse({
        photoIds: [PHOTO_ID],
        decision: "pending",
      }).success,
    ).toBe(true);

    expect(
      reviewPhotosSchema.safeParse({
        photoIds: [],
        decision: "approved",
      }).success,
    ).toBe(false);
  });
});

describe("feed storage keys and validators", () => {
  it("builds deterministic feed object keys under feed/{userId}/{YYYY-MM}/ and blocks cross-user or interns/ spoofing", () => {
    const keys = buildFeedObjectKeys(USER_A, "2026-12", PHOTO_ID);
    expect(keys).toEqual({
      r2Key: `feed/${USER_A}/2026-12/${PHOTO_ID}.webp`,
      thumbR2Key: `feed/${USER_A}/2026-12/${PHOTO_ID}_thumb.webp`,
    });
    expect(isOwnedFeedKey(USER_A, keys.r2Key, "full")).toBe(true);
    expect(isOwnedFeedKey(USER_A, keys.thumbR2Key, "thumb")).toBe(true);
    expect(arePairedFeedKeys(USER_A, keys.r2Key, keys.thumbR2Key)).toBe(true);

    // Cross-user, wrong namespace, and mismatched pairs must be rejected
    expect(isOwnedFeedKey(USER_B, keys.r2Key, "full")).toBe(false);
    expect(
      isOwnedFeedKey(
        USER_A,
        `interns/${USER_A}/2026-12/2026-12-10/${PHOTO_ID}.webp`,
        "full",
      ),
    ).toBe(false);
    const other = buildFeedObjectKeys(USER_A, "2026-12", OTHER_PHOTO_ID);
    expect(arePairedFeedKeys(USER_A, keys.r2Key, other.thumbR2Key)).toBe(false);
  });

  it("validates free-form feed posts, reactions, comments, and media presign", () => {
    expect(
      createFeedPostSchema.safeParse({ body: "Lunch break!", media: [] }).success,
    ).toBe(true);
    expect(
      createFeedPostSchema.safeParse({ body: "   ", media: [] }).success,
    ).toBe(false);

    const feedKeys = buildFeedObjectKeys(USER_A, "2026-12", PHOTO_ID);
    expect(
      createFeedPostSchema.safeParse({
        body: "",
        media: [
          {
            r2Key: feedKeys.r2Key,
            thumbR2Key: feedKeys.thumbR2Key,
            sizeBytes: 120_000,
          },
        ],
      }).success,
    ).toBe(true);

    expect(
      presignFeedMediaSchema.safeParse({
        fullSizeBytes: 250_000,
        thumbSizeBytes: 30_000,
        mimeType: "image/webp",
      }).success,
    ).toBe(true);

    expect(
      toggleFeedReactionSchema.safeParse({ reaction: "angry" }).success,
    ).toBe(true);
    expect(
      toggleFeedReactionSchema.safeParse({ reaction: "fire" }).success,
    ).toBe(false);

    expect(
      createFeedCommentSchema.safeParse({ body: "Nice!" }).success,
    ).toBe(true);
    expect(
      createFeedCommentSchema.safeParse({ body: "   " }).success,
    ).toBe(false);
  });
});

describe("signed URL freshness guard", () => {
  function makeSignedUrl(expSeconds: number): string {
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(JSON.stringify({ exp: expSeconds })).toString("base64url");
    return `https://example.supabase.co/storage/v1/object/sign/ojt-photos/a.webp?token=${header}.${payload}.sig`;
  }

  it("rejects expired or nearly expired signed URLs and accepts fresh ones", () => {
    const nowMs = 1_760_000_000_000;
    const nowSec = Math.floor(nowMs / 1000);
    expect(isSignedUrlStillFresh(makeSignedUrl(nowSec - 30), nowMs)).toBe(false);
    expect(isSignedUrlStillFresh(makeSignedUrl(nowSec + 120), nowMs, 600)).toBe(false);
    expect(isSignedUrlStillFresh(makeSignedUrl(nowSec + 3600), nowMs, 600)).toBe(true);
    // Malformed or missing tokens must fail closed (never cache forever)
    expect(isSignedUrlStillFresh("https://example.supabase.co/storage/v1/object/sign/ojt-photos/a.webp", nowMs)).toBe(false);
    expect(isSignedUrlStillFresh("https://example.supabase.co/storage/v1/object/sign/ojt-photos/a.webp?token=bad.jwt", nowMs)).toBe(false);
    expect(isSignedUrlStillFresh("not-even-a-url", nowMs)).toBe(false);
  });

  it("enforces strict UUID document storage keys and blocks path traversal", () => {
    expect(isOwnedDocumentKey(USER_A, `docs/${USER_A}/${PHOTO_ID}.pdf`)).toBe(true);
    expect(isOwnedDocumentKey(USER_B, `docs/${USER_A}/${PHOTO_ID}.pdf`)).toBe(false);
    expect(isOwnedDocumentKey(USER_A, `docs/${USER_A}/../${USER_B}/${PHOTO_ID}.pdf`)).toBe(false);
    expect(isOwnedDocumentKey(USER_A, `docs/${USER_A}/not-a-uuid.pdf`)).toBe(false);
    expect(isOwnedDocumentKey(USER_A, `docs/${USER_A}/${PHOTO_ID}.webp`)).toBe(false);
  });
});
