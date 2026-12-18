import { describe, expect, it } from "vitest";
import {
  isAnnouncementActive,
  normalizeAnnouncementFromRow,
} from "@/lib/workspace/announcement";

describe("workspace announcement helpers", () => {
  it("normalizes a valid row and defaults invalid tone to info", () => {
    const result = normalizeAnnouncementFromRow({
      announcement_id: "ann-1",
      announcement_title: "  DTR Deadline  ",
      announcement_message: "  Submit Week 2 logs by Friday 5 PM.  ",
      announcement_tone: "unknown",
      announcement_expires_at: "2026-12-25T10:00:00.000Z",
      announcement_updated_at: "2026-12-18T00:00:00.000Z",
    });

    expect(result).toEqual({
      id: "ann-1",
      title: "DTR Deadline",
      message: "Submit Week 2 logs by Friday 5 PM.",
      tone: "info",
      expiresAt: "2026-12-25T10:00:00.000Z",
      updatedAt: "2026-12-18T00:00:00.000Z",
    });
  });

  it("returns null when id or message is empty", () => {
    expect(
      normalizeAnnouncementFromRow({
        announcement_id: "",
        announcement_message: "Hello",
      }),
    ).toBeNull();
    expect(
      normalizeAnnouncementFromRow({
        announcement_id: "ann-2",
        announcement_message: "   ",
      }),
    ).toBeNull();
  });

  it("evaluates active status against expiresAt", () => {
    const active = {
      id: "ann-3",
      title: "Notice",
      message: "System maintenance at 9 PM.",
      tone: "warning" as const,
      expiresAt: "2026-12-20T00:00:00.000Z",
      updatedAt: null,
    };
    expect(
      isAnnouncementActive(active, Date.parse("2026-12-19T12:00:00.000Z")),
    ).toBe(true);
    expect(
      isAnnouncementActive(active, Date.parse("2026-12-20T00:00:01.000Z")),
    ).toBe(false);
    expect(isAnnouncementActive(null)).toBe(false);
  });
});
