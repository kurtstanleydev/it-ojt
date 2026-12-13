import { describe, expect, it } from "vitest";
import {
  calculateRenderedHours,
  computeOjtPaceProjection,
  getCurrentManilaTimeHHmm,
  getIsoWeekBounds,
  getManilaGreeting,
  getMonthWeekSlices,
  getOjtWeekNumber,
  isValidCalendarDate,
  parseExifCaptureInstant,
  parseExifCaptureInstantWithSource,
  parseValidYearMonth,
  toManilaDateParts,
} from "./index";

describe("toManilaDateParts", () => {
  it("rolls UTC afternoon timestamps across midnight into Asia/Manila next day", () => {
    // 2026-12-09 16:30 UTC === 2026-12-10 00:30 Asia/Manila
    const parts = toManilaDateParts("2026-12-09T16:30:00Z");
    expect(parts).toEqual({
      logDate: "2026-12-10",
      yearMonth: "2026-12",
      capturedHour: 0,
      timeHHmm: "0030",
    });
  });

  it("maps exact Asia/Manila midnight to hour 0 (never 24)", () => {
    const parts = toManilaDateParts("2026-12-09T16:00:00Z");
    expect(parts.logDate).toBe("2026-12-10");
    expect(parts.capturedHour).toBe(0);
    expect(parts.timeHHmm).toBe("0000");
  });

  it("keeps 23:59 PHT on the same local date", () => {
    // 2026-12-09 15:59:59 UTC === 2026-12-09 23:59:59 Asia/Manila
    const parts = toManilaDateParts("2026-12-09T15:59:59Z");
    expect(parts.logDate).toBe("2026-12-09");
    expect(parts.capturedHour).toBe(23);
    expect(parts.timeHHmm).toBe("2359");
  });

  it("throws on invalid timestamp strings", () => {
    expect(() => toManilaDateParts("not-a-date")).toThrow(RangeError);
  });

  it("returns accurate time-of-day greetings in Asia/Manila", () => {
    expect(getManilaGreeting(new Date("2026-12-10T01:00:00Z"))).toBe(
      "Good morning",
    );
    expect(getManilaGreeting(new Date("2026-12-10T06:00:00Z"))).toBe(
      "Good afternoon",
    );
    expect(getManilaGreeting(new Date("2026-12-10T11:30:00Z"))).toBe(
      "Good evening",
    );
  });
});

describe("parseExifCaptureInstant", () => {
  it("interprets naive EXIF DateTimeOriginal as Asia/Manila (+08:00) when OffsetTimeOriginal is absent", () => {
    const instant = parseExifCaptureInstant({
      dateTimeOriginal: "2026:12:10 08:15:00",
    });
    expect(instant.toISOString()).toBe("2026-12-10T00:15:00.000Z");
    expect(toManilaDateParts(instant)).toEqual({
      logDate: "2026-12-10",
      yearMonth: "2026-12",
      capturedHour: 8,
      timeHHmm: "0815",
    });
  });

  it("honors explicit OffsetTimeOriginal when present", () => {
    const instant = parseExifCaptureInstant({
      dateTimeOriginal: "2026:12:10 09:00:00",
      offsetTimeOriginal: "+09:00",
    });
    expect(instant.toISOString()).toBe("2026-12-10T00:00:00.000Z");
  });

  it("falls back to file lastModified timestamp when EXIF is missing or invalid", () => {
    const fallbackMs = Date.parse("2026-12-10T05:30:00Z");
    const instant = parseExifCaptureInstant({
      dateTimeOriginal: "2026:02:31 12:00:00",
      fallbackTimestampMs: fallbackMs,
    });
    expect(instant.getTime()).toBe(fallbackMs);
  });

  it("falls back to provided now instant when both EXIF and fallbackTimestampMs are missing", () => {
    const now = new Date("2026-12-10T06:00:00Z");
    const instant = parseExifCaptureInstant({ now });
    expect(instant.getTime()).toBe(now.getTime());
  });

  it("reports accurate source when malformed EXIF like 0000:00:00 falls back to file timestamp", () => {
    const fallbackMs = Date.parse("2026-12-10T05:30:00Z");
    const result = parseExifCaptureInstantWithSource({
      dateTimeOriginal: "0000:00:00 00:00:00",
      fallbackTimestampMs: fallbackMs,
    });
    expect(result.source).toBe("file");
    expect(result.date.getTime()).toBe(fallbackMs);
  });
});

describe("calendar date & year-month validation", () => {
  it("rejects out-of-range years (0000-0099) that would shift via Date.UTC", () => {
    expect(parseValidYearMonth("0050-05", "2026-12")).toBe("2026-12");
    expect(parseValidYearMonth("2026-13", "2026-12")).toBe("2026-12");
    expect(parseValidYearMonth("2026-11", "2026-12")).toBe("2026-11");
    expect(isValidCalendarDate("0050-05-01")).toBe(false);
    expect(isValidCalendarDate("2026-02-30")).toBe(false);
    expect(isValidCalendarDate("2026-12-11")).toBe(true);
  });
});

describe("ISO week & OJT week calculations", () => {
  it("computes Mon–Sun ISO week bounds accurately across month boundaries", () => {
    expect(getIsoWeekBounds("2026-12-01")).toEqual({
      weekStart: "2026-11-30",
      weekEnd: "2026-12-06",
    });
    expect(getIsoWeekBounds("2026-12-06")).toEqual({
      weekStart: "2026-11-30",
      weekEnd: "2026-12-06",
    });
  });

  it("calculates OJT Week # from ojt_start_date and returns null for Pre-OJT dates", () => {
    // OJT starts Wed Nov 25, 2026 (ISO week Mon Nov 23 – Sun Nov 29)
    expect(getOjtWeekNumber("2026-11-25", "2026-11-24")).toBeNull();
    expect(getOjtWeekNumber("2026-11-25", "2026-11-25")).toBe(1);
    expect(getOjtWeekNumber("2026-11-25", "2026-11-29")).toBe(1);
    expect(getOjtWeekNumber("2026-11-25", "2026-11-30")).toBe(2);
    expect(getOjtWeekNumber("2026-11-25", "2026-12-07")).toBe(3);
  });

  it("handles leap-year February dates cleanly", () => {
    expect(getOjtWeekNumber("2028-02-21", "2028-02-29")).toBe(2);
  });
});

describe("getMonthWeekSlices (cross-month boundary rule)", () => {
  it("clips partial start and end weeks strictly within December 2026 while preserving full ISO bounds", () => {
    const slices = getMonthWeekSlices("2026-12", "2026-11-23");

    expect(slices).toHaveLength(5);

    // First week spans Mon Nov 30 – Sun Dec 6, clipped to Dec 1–6
    expect(slices[0]).toEqual({
      isoWeekStart: "2026-11-30",
      isoWeekEnd: "2026-12-06",
      clippedStart: "2026-12-01",
      clippedEnd: "2026-12-06",
      isPartial: true,
      ojtWeekNumber: 2,
    });

    // Full interior week
    expect(slices[1]).toEqual({
      isoWeekStart: "2026-12-07",
      isoWeekEnd: "2026-12-13",
      clippedStart: "2026-12-07",
      clippedEnd: "2026-12-13",
      isPartial: false,
      ojtWeekNumber: 3,
    });

    // Final partial week Mon Dec 28 – Sun Jan 3, clipped to Dec 28–31
    expect(slices[4]).toEqual({
      isoWeekStart: "2026-12-28",
      isoWeekEnd: "2027-01-03",
      clippedStart: "2026-12-28",
      clippedEnd: "2026-12-31",
      isPartial: true,
      ojtWeekNumber: 6,
    });
  });

  it("marks November's trailing Mon Nov 30 separately so hours never double-count with December", () => {
    const novSlices = getMonthWeekSlices("2026-11", "2026-11-23");
    const lastSlice = novSlices[novSlices.length - 1];

    expect(lastSlice).toEqual({
      isoWeekStart: "2026-11-30",
      isoWeekEnd: "2026-12-06",
      clippedStart: "2026-11-30",
      clippedEnd: "2026-11-30",
      isPartial: true,
      ojtWeekNumber: 2,
    });
  });
});

describe("calculateRenderedHours", () => {
  it("deducts default 60-minute lunch break for a standard 8-to-5 shift", () => {
    expect(calculateRenderedHours("08:00", "17:00")).toBe(8);
  });

  it("supports custom break durations and fractional quarters", () => {
    expect(calculateRenderedHours("08:00", "12:00", 0)).toBe(4);
    expect(calculateRenderedHours("08:30", "17:15", 60)).toBe(7.75);
  });

  it("clamps to 0 when break exceeds shift or shift times are invalid/reversed", () => {
    expect(calculateRenderedHours("09:00", "09:30", 60)).toBe(0);
    expect(calculateRenderedHours("17:00", "08:00", 60)).toBe(0);
    expect(calculateRenderedHours(null, "17:00", 60)).toBe(0);
  });
});

describe("getCurrentManilaTimeHHmm & computeOjtPaceProjection", () => {
  it("formats current wall-clock time as HH:mm in Asia/Manila", () => {
    expect(getCurrentManilaTimeHHmm(new Date("2026-12-10T00:05:00Z"))).toBe("08:05");
    expect(getCurrentManilaTimeHHmm(new Date("2026-12-10T15:59:00Z"))).toBe("23:59");
  });

  it("returns null when completed or fewer than 2 active working days are logged", () => {
    expect(
      computeOjtPaceProjection({
        loggedDays: [{ log_date: "2026-12-07", rendered_hours: 8 }],
        remainingHours: 400,
        todayManila: "2026-12-07",
      }),
    ).toBeNull();

    expect(
      computeOjtPaceProjection({
        loggedDays: [
          { log_date: "2026-12-07", rendered_hours: 8 },
          { log_date: "2026-12-08", rendered_hours: 8 },
        ],
        remainingHours: 0,
        todayManila: "2026-12-08",
      }),
    ).toBeNull();
  });

  it("estimates weekly pace and skips weekends when projecting completion date", () => {
    // 2026-12-11 is a Friday; 16h remaining at 8h/day = 2 workdays -> Mon Dec 14, Tue Dec 15
    const projection = computeOjtPaceProjection({
      loggedDays: [
        { log_date: "2026-12-07", rendered_hours: 8 },
        { log_date: "2026-12-08", rendered_hours: 8 },
        { log_date: "2026-12-09", rendered_hours: 8 },
        { log_date: "2026-12-10", rendered_hours: 8 },
        { log_date: "2026-12-11", rendered_hours: 8 },
      ],
      remainingHours: 16,
      todayManila: "2026-12-11",
    });

    expect(projection).toEqual({
      avgDailyHours: 8,
      weeklyHours: 40,
      remainingWorkdays: 2,
      estimatedCompletionDate: "2026-12-15",
    });
  });
});
