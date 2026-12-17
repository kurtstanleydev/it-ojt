import { describe, expect, it } from "vitest";
import {
  buildSummaryFromPhotoNotes,
  isNonWorkingDayStatus,
  normalizeDayStatus,
} from "@/lib/daily-log/constants";
import {
  deleteDailyLogSchema,
  upsertDailyLogSchema,
  upsertWeeklyReflectionSchema,
} from "@/lib/validators/daily-log";

describe("daily-log constants & photo note drafting", () => {
  it("normalizes unknown day statuses safely to regular", () => {
    expect(normalizeDayStatus("wfh")).toBe("wfh");
    expect(normalizeDayStatus("holiday")).toBe("holiday");
    expect(normalizeDayStatus("invalid-status")).toBe("regular");
    expect(normalizeDayStatus(undefined)).toBe("regular");
  });

  it("distinguishes working vs non-working statuses", () => {
    expect(isNonWorkingDayStatus("regular")).toBe(false);
    expect(isNonWorkingDayStatus("wfh")).toBe(false);
    expect(isNonWorkingDayStatus("holiday")).toBe(true);
    expect(isNonWorkingDayStatus("leave")).toBe(true);
    expect(isNonWorkingDayStatus("absent")).toBe(true);
    expect(isNonWorkingDayStatus("suspended")).toBe(true);
  });

  it("deduplicates and formats photo captions into summary bullets without overwriting existing text", () => {
    expect(
      buildSummaryFromPhotoNotes(
        ["Crimped Cat6 cables", "  crimped cat6 cables  ", "Configured VLAN 20"],
        "",
      ),
    ).toBe("- Crimped Cat6 cables\n- Configured VLAN 20");

    expect(
      buildSummaryFromPhotoNotes(
        ["Configured VLAN 20", "Tested AP signal"],
        "- Configured VLAN 20",
      ),
    ).toBe("- Configured VLAN 20\n- Tested AP signal");
  });
});

describe("daily-log & weekly-reflection validators", () => {
  it("accepts dayStatus and defaults missing dayStatus to regular", () => {
    const parsedDefault = upsertDailyLogSchema.parse({
      logDate: "2026-12-12",
      timeIn: "08:00",
      timeOut: "17:00",
      breakMinutes: 60,
      renderedHours: 8,
      summary: "Server patch",
    });
    expect(parsedDefault.dayStatus).toBe("regular");

    const parsedHoliday = upsertDailyLogSchema.parse({
      logDate: "2026-11-30",
      timeIn: null,
      timeOut: null,
      breakMinutes: 0,
      renderedHours: 0,
      dayStatus: "holiday",
      summary: "Bonifacio Day",
    });
    expect(parsedHoliday.dayStatus).toBe("holiday");
  });

  it("validates deleteDailyLogSchema and upsertWeeklyReflectionSchema", () => {
    expect(deleteDailyLogSchema.safeParse({ logDate: "2026-02-30" }).success).toBe(false);
    expect(deleteDailyLogSchema.safeParse({ logDate: "2026-12-12" }).success).toBe(true);

    const reflection = upsertWeeklyReflectionSchema.safeParse({
      isoWeekStart: "2026-12-07",
      keyLearnings: "Learned Postgres RLS and Next.js App Router caching",
      challenges: "Debugging Safari WebP fallback",
      nextSteps: "Complete final DTR",
    });
    expect(reflection.success).toBe(true);
  });
});
