import { describe, expect, it } from "vitest";
import {
  groupMonthFolders,
  groupMonthTimeline,
  groupPhotosByHour,
  groupWeekTimeline,
  summarizeOjtProgress,
  type DailyLogSummaryItem,
  type TimelinePhotoItem,
} from "./grouping";
import {
  updatePhotoSchema,
  upsertDailyLogSchema,
} from "@/lib/validators/daily-log";

function makeLog(
  date: string,
  hours: number,
  userId = "u1",
): DailyLogSummaryItem {
  return {
    id: `log-${date}-${userId}`,
    user_id: userId,
    log_date: date,
    time_in: "08:00:00",
    time_out: "17:00:00",
    break_minutes: 60,
    rendered_hours: hours,
    summary: `Work on ${date}`,
  };
}

function makePhoto(
  id: string,
  date: string,
  hour: number,
  capturedAt: string,
): TimelinePhotoItem {
  return {
    id,
    user_id: "u1",
    r2_key: `interns/u1/${date.slice(0, 7)}/${date}/${id}.webp`,
    thumb_r2_key: `interns/u1/${date.slice(0, 7)}/${date}/${id}_thumb.webp`,
    captured_at: capturedAt,
    log_date: date,
    captured_hour: hour,
    caption: "",
    tags: [],
    width: 1920,
    height: 1080,
    size_bytes: 200_000,
  };
}

describe("groupMonthTimeline", () => {
  it("excludes cross-month dates from December totals and clips partial boundary weeks", () => {
    const logs = [
      makeLog("2026-11-30", 8), // Monday in same ISO week as Dec 1, must NOT leak into Dec
      makeLog("2026-12-01", 8),
      makeLog("2026-12-08", 7.5),
    ];
    const photos = [
      makePhoto("p0", "2026-11-30", 9, "2026-11-30T01:00:00Z"),
      makePhoto("p1", "2026-12-01", 10, "2026-12-01T02:00:00Z"),
    ];

    const month = groupMonthTimeline("2026-12", "2026-11-23", logs, photos);
    expect(month.monthRenderedHours).toBe(15.5);
    expect(month.monthPhotoCount).toBe(1);

    // Weeks are ordered newest-first; the earliest week in Dec 2026 is the last entry
    const decStartWeek = month.weeks[month.weeks.length - 1];
    expect(decStartWeek?.isPartial).toBe(true);
    expect(decStartWeek?.isoWeekStart).toBe("2026-11-30");
    expect(decStartWeek?.clippedStart).toBe("2026-12-01");
    expect(decStartWeek?.clippedEnd).toBe("2026-12-06");
    expect(decStartWeek?.renderedHours).toBe(8);
  });
});

describe("groupWeekTimeline", () => {
  it("always returns all 7 Mon–Sun days chronologically including cross-month days", () => {
    const logs = [makeLog("2026-11-30", 8), makeLog("2026-12-02", 8)];
    const week = groupWeekTimeline("2026-12-02", "2026-11-23", logs, []);

    expect(week.weekStart).toBe("2026-11-30");
    expect(week.weekEnd).toBe("2026-12-06");
    expect(week.ojtWeekNumber).toBe(2);
    expect(week.days).toHaveLength(7);
    expect(week.days[0]?.date).toBe("2026-11-30");
    expect(week.days[6]?.date).toBe("2026-12-06");
    expect(week.weekRenderedHours).toBe(16);
  });
});

describe("groupPhotosByHour", () => {
  it("groups photos into ascending hourly buckets sorted chronologically within each hour", () => {
    const photos = [
      makePhoto("p3", "2026-12-10", 14, "2026-12-10T06:45:00Z"),
      makePhoto("p2", "2026-12-10", 9, "2026-12-10T01:30:00Z"),
      makePhoto("p1", "2026-12-10", 9, "2026-12-10T01:05:00Z"),
    ];

    const buckets = groupPhotosByHour(photos);
    expect(buckets.map((b) => b.label)).toEqual(["09:00", "14:00"]);
    expect(buckets[0]?.photos.map((p) => p.id)).toEqual(["p1", "p2"]);
    expect(buckets[1]?.photos.map((p) => p.id)).toEqual(["p3"]);
  });
});

describe("summarizeOjtProgress", () => {
  it("calculates remaining hours and clamps completion at 100%", () => {
    expect(summarizeOjtProgress(243, 486)).toEqual({
      totalRendered: 243,
      requiredHours: 486,
      remainingHours: 243,
      percentComplete: 50,
      isComplete: false,
    });

    expect(summarizeOjtProgress(502.5, 486)).toEqual({
      totalRendered: 502.5,
      requiredHours: 486,
      remainingHours: 0,
      percentComplete: 100,
      isComplete: true,
    });
  });
});

describe("daily log & photo update validators", () => {
  it("validates daily log hours, break minutes, and optional times", () => {
    const valid = upsertDailyLogSchema.parse({
      logDate: "2026-12-10",
      timeIn: "08:00",
      timeOut: "17:00",
      breakMinutes: 60,
      renderedHours: 8,
      summary: "  Configured rack cabling  ",
    });
    expect(valid.summary).toBe("Configured rack cabling");

    expect(
      upsertDailyLogSchema.safeParse({
        logDate: "2026-12-10",
        renderedHours: 25,
      }).success,
    ).toBe(false);
  });

  it("deduplicates tags on photo updates", () => {
    const parsed = updatePhotoSchema.parse({
      caption: "Updated caption",
      tags: ["Support", "support", "Hardware"],
      resubmit: true,
    });
    expect(parsed.tags).toEqual(["Support", "Hardware"]);
    expect(parsed.resubmit).toBe(true);
  });
});

describe("groupMonthFolders", () => {
  it("groups logs and photos into newest-first month folders with note and approval counts", () => {
    const folders = groupMonthFolders(
      [
        { log_date: "2026-11-28", rendered_hours: 8, summary: "Installed OS" },
        { log_date: "2026-12-01", rendered_hours: 7.5, summary: "Configured VLAN" },
        { log_date: "2026-12-02", rendered_hours: 8, summary: "" },
      ],
      [
        {
          log_date: "2026-12-01",
          thumb_r2_key: "interns/u1/2026-12/2026-12-01/p1_thumb.webp",
          caption: "Rack wiring",
          status: "approved",
        },
        {
          log_date: "2026-12-02",
          thumb_r2_key: "interns/u1/2026-12/2026-12-02/p2_thumb.webp",
          caption: "",
          status: "pending",
        },
        {
          log_date: "2026-12-02",
          thumb_r2_key: "interns/u1/2026-12/2026-12-02/p3_thumb.webp",
          caption: "Blurry shot",
          status: "rejected",
        },
      ],
    );

    expect(folders.map((f) => f.yearMonth)).toEqual(["2026-12", "2026-11"]);
    expect(folders[0]).toMatchObject({
      yearMonth: "2026-12",
      label: "December 2026",
      dayCount: 2,
      renderedHours: 15.5,
      photoCount: 3,
      noteCount: 3,
      pendingCount: 1,
      rejectedCount: 1,
    });
    expect(folders[0]?.previewThumbKeys).toHaveLength(3);
    expect(folders[1]?.dayCount).toBe(1);
    expect(folders[1]?.renderedHours).toBe(8);
  });
});
