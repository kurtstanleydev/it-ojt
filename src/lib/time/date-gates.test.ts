import { describe, expect, it } from "vitest";
import { dedupeAndCapUploadFiles } from "@/components/upload/upload-queue-helpers";
import {
  addCalendarDays,
  clampReportDateRange,
  getTodayInManila,
  isPreOjtDate,
  MAX_REPORT_RANGE_DAYS,
  MAX_UPLOAD_BATCH_SIZE,
  MIN_WORKSPACE_LOG_DATE,
  validateCapturedAtBounds,
  validateLogDateBounds,
  validateShiftTimesAndHours,
} from "@/lib/time";
import {
  bulkUpdatePhotosSchema,
  updatePhotoSchema,
  upsertDailyLogSchema,
} from "@/lib/validators/daily-log";
import {
  commitPhotoSchema,
  presignUploadSchema,
  reviewPhotosSchema,
} from "@/lib/validators/media";

const PHOTO_UUID = "11111111-1111-4111-8111-111111111111";

describe("date-gates helpers", () => {
  const fixedNow = new Date("2026-12-17T05:00:00.000Z"); // 2026-12-17 13:00 PHT

  it("enforces MIN_WORKSPACE_LOG_DATE and Asia/Manila today upper bound", () => {
    expect(validateLogDateBounds("2026-12-17", fixedNow)).toEqual({ ok: true });
    expect(validateLogDateBounds(MIN_WORKSPACE_LOG_DATE, fixedNow)).toEqual({ ok: true });

    const future = validateLogDateBounds("2026-12-18", fixedNow);
    expect(future.ok).toBe(false);
    if (!future.ok) expect(future.code).toBe("future");

    const ancient = validateLogDateBounds("1970-01-01", fixedNow);
    expect(ancient.ok).toBe(false);
    if (!ancient.ok) expect(ancient.code).toBe("too_old");

    const invalid = validateLogDateBounds("2026-02-30", fixedNow);
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.code).toBe("invalid");
  });

  it("evaluates capturedAt timestamps in Asia/Manila", () => {
    // 2026-12-17T16:30:00Z is 2026-12-18 00:30 PHT -> future relative to 2026-12-17 PHT
    const crossingMidnight = validateCapturedAtBounds(
      "2026-12-17T16:30:00.000Z",
      fixedNow,
    );
    expect(crossingMidnight.ok).toBe(false);
    if (!crossingMidnight.ok) expect(crossingMidnight.code).toBe("future");

    expect(
      validateCapturedAtBounds("2026-12-17T02:00:00.000Z", fixedNow),
    ).toEqual({ ok: true });
  });

  it("detects pre-OJT dates without blocking", () => {
    expect(isPreOjtDate("2026-12-06", "2026-12-07")).toBe(true);
    expect(isPreOjtDate("2026-12-07", "2026-12-07")).toBe(false);
    expect(isPreOjtDate("2026-12-10", "2026-12-07")).toBe(false);
    expect(isPreOjtDate("2026-12-06", null)).toBe(false);
  });

  it("swaps inverted report ranges and clamps spans above MAX_REPORT_RANGE_DAYS", () => {
    const swapped = clampReportDateRange("2026-12-15", "2026-12-01");
    expect(swapped).toEqual({
      dateFrom: "2026-12-01",
      dateTo: "2026-12-15",
      wasSwapped: true,
      wasClamped: false,
    });

    const clamped = clampReportDateRange("2024-01-01", "2026-12-15");
    expect(clamped.wasClamped).toBe(true);
    expect(clamped.dateFrom).toBe("2024-01-01");
    expect(clamped.dateTo).toBe(addCalendarDays("2024-01-01", MAX_REPORT_RANGE_DAYS - 1));
  });

  it("enforces shift time order, break duration, and 0h on non-working days", () => {
    expect(
      validateShiftTimesAndHours({
        dayStatus: "regular",
        timeIn: "08:00",
        timeOut: "17:00",
        breakMinutes: 60,
        renderedHours: 8,
      }),
    ).toEqual({ ok: true });

    expect(
      validateShiftTimesAndHours({
        dayStatus: "holiday",
        timeIn: null,
        timeOut: null,
        breakMinutes: 0,
        renderedHours: 8,
      }).ok,
    ).toBe(false);

    expect(
      validateShiftTimesAndHours({
        dayStatus: "regular",
        timeIn: "17:00",
        timeOut: "08:00",
        breakMinutes: 60,
        renderedHours: 8,
      }).ok,
    ).toBe(false);

    expect(
      validateShiftTimesAndHours({
        dayStatus: "wfh",
        timeIn: "09:00",
        timeOut: "10:00",
        breakMinutes: 60,
        renderedHours: 0,
      }).ok,
    ).toBe(false);
  });
});

describe("API Zod hard gates", () => {
  const today = getTodayInManila();
  const tomorrow = addCalendarDays(today, 1);

  it("blocks future and ancient dates across upload, photo update, bulk move, and daily logs", () => {
    expect(
      presignUploadSchema.safeParse({
        logDate: tomorrow,
        fullSizeBytes: 100_000,
        thumbSizeBytes: 20_000,
        mimeType: "image/webp",
      }).success,
    ).toBe(false);

    expect(
      presignUploadSchema.safeParse({
        logDate: "1970-01-01",
        fullSizeBytes: 100_000,
        thumbSizeBytes: 20_000,
        mimeType: "image/webp",
      }).success,
    ).toBe(false);

    expect(
      commitPhotoSchema.safeParse({
        r2Key: `interns/${PHOTO_UUID}/${tomorrow.slice(0, 7)}/${tomorrow}/${PHOTO_UUID}.webp`,
        thumbR2Key: `interns/${PHOTO_UUID}/${tomorrow.slice(0, 7)}/${tomorrow}/${PHOTO_UUID}_thumb.webp`,
        capturedAt: `${tomorrow}T09:00:00+08:00`,
        sizeBytes: 100_000,
        mimeType: "image/webp",
      }).success,
    ).toBe(false);

    expect(
      updatePhotoSchema.safeParse({
        capturedAt: `${tomorrow}T09:00:00+08:00`,
      }).success,
    ).toBe(false);

    expect(
      bulkUpdatePhotosSchema.safeParse({
        photoIds: [PHOTO_UUID],
        targetDate: tomorrow,
      }).success,
    ).toBe(false);

    expect(
      upsertDailyLogSchema.safeParse({
        logDate: tomorrow,
        timeIn: "08:00",
        timeOut: "17:00",
        breakMinutes: 60,
        renderedHours: 8,
      }).success,
    ).toBe(false);

    expect(
      upsertDailyLogSchema.safeParse({
        logDate: today,
        dayStatus: "absent",
        renderedHours: 4,
      }).success,
    ).toBe(false);
  });

  it("requires a non-empty reviewNote when rejecting photos", () => {
    expect(
      reviewPhotosSchema.safeParse({
        photoIds: [PHOTO_UUID],
        decision: "rejected",
        reviewNote: "   ",
      }).success,
    ).toBe(false);

    expect(
      reviewPhotosSchema.safeParse({
        photoIds: [PHOTO_UUID],
        decision: "rejected",
        reviewNote: "Blurry photo",
      }).success,
    ).toBe(true);

    expect(
      reviewPhotosSchema.safeParse({
        photoIds: [PHOTO_UUID],
        decision: "approved",
        reviewNote: "",
      }).success,
    ).toBe(true);
  });
});

describe("upload queue duplicate & batch cap soft gate", () => {
  it("skips exact duplicates and caps drops at MAX_UPLOAD_BATCH_SIZE", () => {
    const makeFile = (name: string, size = 10, mtime = 1000) => {
      const f = new File([new Uint8Array(size)], name, {
        type: "image/png",
        lastModified: mtime,
      });
      return f;
    };

    const existing = [
      {
        id: "1",
        file: makeFile("a.png", 12, 1000),
        previewUrl: null,
        logDate: "2026-12-15",
        timeValue: "09:00",
        timeSource: "manual" as const,
        caption: "",
        tags: [],
        status: "ready" as const,
        errorMessage: null,
        compressedSizeBytes: null,
      },
    ];

    const incoming = [
      makeFile("a.png", 12, 1000), // duplicate of existing
      makeFile("b.png", 12, 2000),
      makeFile("b.png", 12, 2000), // duplicate within drop
      ...Array.from({ length: MAX_UPLOAD_BATCH_SIZE + 2 }, (_, idx) =>
        makeFile(`extra-${idx}.png`, 10, 3000 + idx),
      ),
    ];

    const res = dedupeAndCapUploadFiles(incoming, existing);
    expect(res.accepted).toHaveLength(MAX_UPLOAD_BATCH_SIZE);
    expect(res.skippedDuplicates).toBe(2);
    expect(res.skippedOverflow).toBe(3);
    expect(res.notice).toContain("Skipped 2 duplicate files");
    expect(res.notice).toContain(`Added first ${MAX_UPLOAD_BATCH_SIZE} photos`);
  });
});
