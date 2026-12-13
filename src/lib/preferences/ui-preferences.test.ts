import { describe, expect, it } from "vitest";
import {
  mergeUserUiPreferences,
  parseUserUiPreferences,
  uiPreferencesPatchSchema,
} from "./ui-preferences";

describe("user UI preferences contract", () => {
  it("sanitizes arbitrary JSONB payloads and strips invalid values", () => {
    expect(parseUserUiPreferences(null)).toEqual({});
    expect(parseUserUiPreferences(["dark"])).toEqual({});
    expect(
      parseUserUiPreferences({
        theme: "dark",
        sidebarCollapsed: true,
        timelineView: "folders",
        timelineScope: "team",
        unknownKey: "ignored",
      }),
    ).toEqual({
      theme: "dark",
      sidebarCollapsed: true,
      timelineView: "folders",
      timelineScope: "team",
    });

    expect(
      parseUserUiPreferences({
        theme: "neon",
        sidebarCollapsed: "yes",
        timelineView: "year",
        timelineScope: "public",
      }),
    ).toEqual({});
  });

  it("merges partial preference updates without clobbering existing fields", () => {
    const merged = mergeUserUiPreferences(
      { theme: "dark", sidebarCollapsed: true },
      { timelineView: "week" },
    );
    expect(merged).toEqual({
      theme: "dark",
      sidebarCollapsed: true,
      timelineView: "week",
    });
  });

  it("rejects empty or unknown-key PATCH payloads", () => {
    expect(uiPreferencesPatchSchema.safeParse({}).success).toBe(false);
    expect(
      uiPreferencesPatchSchema.safeParse({ role: "admin" }).success,
    ).toBe(false);
    expect(
      uiPreferencesPatchSchema.safeParse({
        theme: "dark",
        sidebarCollapsed: false,
        notificationsReadAt: "2026-12-12T10:00:00.000Z",
        tutorialCompletedAt: "2026-12-13T04:15:00.000Z",
      }).success,
    ).toBe(true);
    expect(
      uiPreferencesPatchSchema.safeParse({
        notificationsReadAt: "not-a-timestamp",
      }).success,
    ).toBe(false);
    expect(
      uiPreferencesPatchSchema.safeParse({
        tutorialCompletedAt: "2026-12-13",
      }).success,
    ).toBe(false);
  });

  it("parses and merges tutorialCompletedAt safely", () => {
    expect(
      parseUserUiPreferences({
        tutorialCompletedAt: "2026-12-13T04:15:00.000Z",
      }),
    ).toEqual({
      tutorialCompletedAt: "2026-12-13T04:15:00.000Z",
    });
    expect(
      parseUserUiPreferences({
        tutorialCompletedAt: "invalid-date",
      }),
    ).toEqual({});
    expect(
      mergeUserUiPreferences(
        { theme: "light" },
        { tutorialCompletedAt: "2026-12-13T04:15:00.000Z" },
      ),
    ).toEqual({
      theme: "light",
      tutorialCompletedAt: "2026-12-13T04:15:00.000Z",
    });
  });
});
