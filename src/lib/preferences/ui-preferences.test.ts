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

  it("validates, parses, and merges cross-device worldStyle avatar preferences", () => {
    const style = {
      shirtColor: "#5B8DEF",
      skinColor: "#F5D0B5",
      accessory: "headphones" as const,
    };
    expect(uiPreferencesPatchSchema.safeParse({ worldStyle: style }).success).toBe(
      true,
    );
    expect(
      uiPreferencesPatchSchema.safeParse({
        worldStyle: { shirtColor: "blue", skinColor: "#F5D0B5", accessory: "cap" },
      }).success,
    ).toBe(false);
    expect(
      uiPreferencesPatchSchema.safeParse({
        worldStyle: { shirtColor: "#5B8DEF", skinColor: "#F5D0B5", accessory: "jetpack" },
      }).success,
    ).toBe(false);
    expect(parseUserUiPreferences({ worldStyle: style })).toEqual({
      worldStyle: style,
    });
    expect(
      parseUserUiPreferences({
        worldStyle: { shirtColor: "not-hex", skinColor: "#F5D0B5", accessory: "cap" },
      }),
    ).toEqual({});
    expect(
      mergeUserUiPreferences({ theme: "dark" }, { worldStyle: style }),
    ).toEqual({
      theme: "dark",
      worldStyle: style,
    });
  });

  it("validates, parses, and merges extended 3D avatar customization traits, desk index, and onboarding timestamp", () => {
    const richStyle = {
      shirtColor: "#14B8A6",
      skinColor: "#4A2C1D",
      accessory: "beanie" as const,
      eyewear: "shades" as const,
      hairStyle: "twin-buns" as const,
      hairColor: "#241913",
      bodyBuild: "chubby" as const,
      heightPreset: "short" as const,
      posture: "hunchback" as const,
      chinStyle: "crooked-left" as const,
      genderStyle: "feminine" as const,
      outfitStyle: "dress" as const,
      mobility: "wheelchair" as const,
    };
    const payload = {
      worldStyle: richStyle,
      worldRenderSettings: {
        quality: "potato" as const,
        fpsCap: 30 as const,
        showFps: true,
        autoQuality: false,
      },
      worldDeskIndex: 5,
      worldOnboardedAt: "2026-12-14T08:00:00.000Z",
    };
    expect(uiPreferencesPatchSchema.safeParse(payload).success).toBe(true);
    expect(parseUserUiPreferences(payload)).toEqual(payload);
    expect(
      uiPreferencesPatchSchema.safeParse({
        worldRenderSettings: {
          quality: "ultra",
          fpsCap: 60,
          showFps: false,
          autoQuality: false,
        },
      }).success,
    ).toBe(false);
    expect(
      parseUserUiPreferences({
        worldDeskIndex: 99,
        worldOnboardedAt: "not-a-date",
        worldRenderSettings: { quality: "ultra", fpsCap: 999 },
      }),
    ).toEqual({});
  });

  it("validates, parses, and merges worldControlSettings and expanded Tagalog avatar traits", () => {
    const payload = {
      worldStyle: {
        shirtColor: "#1E293B",
        skinColor: "#B87D52",
        shoeColor: "#DC2626",
        wheelchairColor: "#10B981",
        accessory: "bucket-hat" as const,
        hairStyle: "curtains" as const,
        bodyBuild: "buff" as const,
        chinStyle: "square" as const,
        outfitStyle: "barong" as const,
        eyewear: "visor" as const,
        eyeStyle: "sleepy" as const,
        facialHair: "mustache" as const,
        faceExtra: "mask" as const,
        backItem: "wings" as const,
      },
      worldControlSettings: {
        analogLocked: false,
        buttonScale: 1.15,
        controlOpacity: 0.85,
        leftHanded: true,
        motoSteerMode: "analog" as const,
        customLayout: {
          stick: { dxPct: 6, dyPct: -4 },
          motoBrake: { dxPct: -5, dyPct: 2 },
        },
      },
    };
    expect(uiPreferencesPatchSchema.safeParse(payload).success).toBe(true);
    expect(parseUserUiPreferences(payload)).toEqual(payload);
    expect(
      uiPreferencesPatchSchema.safeParse({
        worldControlSettings: {
          analogLocked: true,
          buttonScale: 4,
          controlOpacity: 0.9,
          leftHanded: false,
          motoSteerMode: "buttons",
        },
      }).success,
    ).toBe(false);
  });

  it("validates, parses, and merges customizable per-user worldDeskStyle preferences", () => {
    const deskStyle = {
      woodFinish: "walnut" as const,
      chairColor: "#C26D53",
      matColor: "#4A362C",
      rgbColor: "#F59E0B",
      wallpaper: "sunset" as const,
      deskPet: "cat-fig" as const,
      lampStyle: "neon-bar" as const,
      nameplateTag: "FULLSTACK",
    };
    expect(uiPreferencesPatchSchema.safeParse({ worldDeskStyle: deskStyle }).success).toBe(true);
    expect(parseUserUiPreferences({ worldDeskStyle: deskStyle })).toEqual({
      worldDeskStyle: deskStyle,
    });
    expect(
      mergeUserUiPreferences({ theme: "dark" }, { worldDeskStyle: deskStyle }),
    ).toEqual({
      theme: "dark",
      worldDeskStyle: deskStyle,
    });
    expect(
      uiPreferencesPatchSchema.safeParse({
        worldDeskStyle: { ...deskStyle, woodFinish: "marble" },
      }).success,
    ).toBe(false);
    expect(
      uiPreferencesPatchSchema.safeParse({
        worldDeskStyle: { ...deskStyle, chairColor: "red" },
      }).success,
    ).toBe(false);
    expect(
      parseUserUiPreferences({
        worldDeskStyle: { ...deskStyle, deskPet: "dragon" },
      }),
    ).toEqual({});
  });

  it("validates, clamps, and merges persisted sidebarWidth preferences", () => {
    expect(uiPreferencesPatchSchema.safeParse({ sidebarWidth: 260 }).success).toBe(true);
    expect(uiPreferencesPatchSchema.safeParse({ sidebarWidth: 100 }).success).toBe(false);
    expect(uiPreferencesPatchSchema.safeParse({ sidebarWidth: 600 }).success).toBe(false);

    expect(parseUserUiPreferences({ sidebarWidth: 268 })).toEqual({
      sidebarWidth: 268,
    });
    expect(parseUserUiPreferences({ sidebarWidth: 999 })).toEqual({
      sidebarWidth: 320,
    });
    expect(parseUserUiPreferences({ sidebarWidth: 50 })).toEqual({
      sidebarWidth: 188,
    });
    expect(
      mergeUserUiPreferences({ sidebarCollapsed: false }, { sidebarWidth: 280 }),
    ).toEqual({
      sidebarCollapsed: false,
      sidebarWidth: 280,
    });
  });
});
