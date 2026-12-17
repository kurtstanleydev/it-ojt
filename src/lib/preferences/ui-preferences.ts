import { z } from "zod";
import {
  SAVED_THEMES,
  SAVED_TIMELINE_SCOPES,
  SAVED_TIMELINE_VIEWS,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
  clampSidebarWidth,
  SAVED_WORLD_ACCESSORIES,
  SAVED_WORLD_BACK_ITEMS,
  SAVED_WORLD_BODY_BUILDS,
  SAVED_WORLD_CHIN_STYLES,
  SAVED_WORLD_CONTROL_SLOTS,
  SAVED_WORLD_DESK_LAMPS,
  SAVED_WORLD_DESK_PETS,
  SAVED_WORLD_DESK_WALLPAPERS,
  SAVED_WORLD_DESK_WOODS,
  SAVED_WORLD_EYE_STYLES,
  SAVED_WORLD_EYEWEAR,
  SAVED_WORLD_FACE_EXTRAS,
  SAVED_WORLD_FACIAL_HAIR,
  SAVED_WORLD_FPS_CAPS,
  SAVED_WORLD_GENDERS,
  SAVED_WORLD_GRAPHICS_QUALITIES,
  SAVED_WORLD_HAIR_STYLES,
  SAVED_WORLD_HEIGHTS,
  SAVED_WORLD_MOBILITY,
  SAVED_WORLD_MOTO_STEER_MODES,
  SAVED_WORLD_OUTFITS,
  SAVED_WORLD_POSTURES,
  type SavedWorldControlSettings,
  type SavedWorldControlSlot,
  type SavedWorldControlSlotLayout,
  type SavedWorldDeskStyle,
  type SavedWorldFpsCap,
  type SavedWorldRenderSettings,
  type SavedWorldStyle,
  type UiPreferencesPatch,
  type UserUiPreferences,
} from "@/lib/preferences/constants";

export * from "@/lib/preferences/constants";

const ISO_TIMESTAMP_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_REGEX.test(value);
}

const savedWorldStyleSchema = z
  .object({
    shirtColor: z.string().regex(HEX_COLOR_REGEX, "Invalid shirt color."),
    skinColor: z.string().regex(HEX_COLOR_REGEX, "Invalid skin color."),
    accessory: z.enum(SAVED_WORLD_ACCESSORIES),
    pantsColor: z.string().regex(HEX_COLOR_REGEX).optional(),
    hairColor: z.string().regex(HEX_COLOR_REGEX).optional(),
    shoeColor: z.string().regex(HEX_COLOR_REGEX).optional(),
    wheelchairColor: z.string().regex(HEX_COLOR_REGEX).optional(),
    hairStyle: z.enum(SAVED_WORLD_HAIR_STYLES).optional(),
    bodyBuild: z.enum(SAVED_WORLD_BODY_BUILDS).optional(),
    heightPreset: z.enum(SAVED_WORLD_HEIGHTS).optional(),
    posture: z.enum(SAVED_WORLD_POSTURES).optional(),
    chinStyle: z.enum(SAVED_WORLD_CHIN_STYLES).optional(),
    genderStyle: z.enum(SAVED_WORLD_GENDERS).optional(),
    outfitStyle: z.enum(SAVED_WORLD_OUTFITS).optional(),
    mobility: z.enum(SAVED_WORLD_MOBILITY).optional(),
    eyewear: z.enum(SAVED_WORLD_EYEWEAR).optional(),
    eyeStyle: z.enum(SAVED_WORLD_EYE_STYLES).optional(),
    facialHair: z.enum(SAVED_WORLD_FACIAL_HAIR).optional(),
    faceExtra: z.enum(SAVED_WORLD_FACE_EXTRAS).optional(),
    backItem: z.enum(SAVED_WORLD_BACK_ITEMS).optional(),
    hideBackpack: z.boolean().optional(),
  })
  .strict();

const savedWorldControlSlotSchema = z
  .object({
    dxPct: z.number().min(-40).max(40),
    dyPct: z.number().min(-40).max(40),
  })
  .strict();

const savedWorldControlSettingsSchema = z
  .object({
    analogLocked: z.boolean(),
    buttonScale: z.number().min(0.8).max(1.3),
    controlOpacity: z.number().min(0.45).max(1),
    leftHanded: z.boolean(),
    motoSteerMode: z.enum(SAVED_WORLD_MOTO_STEER_MODES),
    customLayout: z
      .object({
        stick: savedWorldControlSlotSchema.optional(),
        jump: savedWorldControlSlotSchema.optional(),
        motoSteer: savedWorldControlSlotSchema.optional(),
        motoGear: savedWorldControlSlotSchema.optional(),
        motoBrake: savedWorldControlSlotSchema.optional(),
        motoDrift: savedWorldControlSlotSchema.optional(),
        motoGas: savedWorldControlSlotSchema.optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

const savedWorldRenderSettingsSchema = z
  .object({
    quality: z.enum(SAVED_WORLD_GRAPHICS_QUALITIES),
    fpsCap: z.union([z.literal(30), z.literal(60), z.literal(120)]),
    showFps: z.boolean(),
    autoQuality: z.boolean(),
  })
  .strict();

const savedWorldDeskStyleSchema = z
  .object({
    woodFinish: z.enum(SAVED_WORLD_DESK_WOODS),
    chairColor: z.string().regex(HEX_COLOR_REGEX, "Invalid chair color."),
    matColor: z.string().regex(HEX_COLOR_REGEX, "Invalid desk mat color."),
    rgbColor: z.string().regex(HEX_COLOR_REGEX, "Invalid glow color."),
    wallpaper: z.enum(SAVED_WORLD_DESK_WALLPAPERS),
    deskPet: z.enum(SAVED_WORLD_DESK_PETS),
    lampStyle: z.enum(SAVED_WORLD_DESK_LAMPS),
    nameplateTag: z.string().trim().max(14).optional(),
  })
  .strict();

function isValidIsoTimestamp(value: unknown): value is string {
  return (
    typeof value === "string" &&
    ISO_TIMESTAMP_REGEX.test(value) &&
    !Number.isNaN(Date.parse(value))
  );
}

export const uiPreferencesPatchSchema = z
  .object({
    theme: z.enum(SAVED_THEMES).optional(),
    sidebarCollapsed: z.boolean().optional(),
    sidebarWidth: z
      .number()
      .int()
      .min(SIDEBAR_MIN_WIDTH)
      .max(SIDEBAR_MAX_WIDTH)
      .optional(),
    timelineView: z.enum(SAVED_TIMELINE_VIEWS).optional(),
    timelineScope: z.enum(SAVED_TIMELINE_SCOPES).optional(),
    notificationsReadAt: z
      .string()
      .refine(isValidIsoTimestamp, "Invalid notificationsReadAt timestamp.")
      .optional(),
    tutorialCompletedAt: z
      .string()
      .refine(isValidIsoTimestamp, "Invalid tutorialCompletedAt timestamp.")
      .optional(),
    browserNotifications: z.boolean().optional(),
    worldStyle: savedWorldStyleSchema.optional(),
    worldDeskStyle: savedWorldDeskStyleSchema.optional(),
    worldRenderSettings: savedWorldRenderSettingsSchema.optional(),
    worldControlSettings: savedWorldControlSettingsSchema.optional(),
    worldDeskIndex: z.number().int().min(0).max(11).optional(),
    worldOnboardedAt: z
      .string()
      .refine(isValidIsoTimestamp, "Invalid worldOnboardedAt timestamp.")
      .optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.theme !== undefined ||
      data.sidebarCollapsed !== undefined ||
      data.sidebarWidth !== undefined ||
      data.timelineView !== undefined ||
      data.timelineScope !== undefined ||
      data.notificationsReadAt !== undefined ||
      data.tutorialCompletedAt !== undefined ||
      data.browserNotifications !== undefined ||
      data.worldStyle !== undefined ||
      data.worldDeskStyle !== undefined ||
      data.worldRenderSettings !== undefined ||
      data.worldControlSettings !== undefined ||
      data.worldDeskIndex !== undefined ||
      data.worldOnboardedAt !== undefined,
    "Provide at least one preference to update.",
  );

function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

export function parseSavedWorldStyle(raw: unknown): SavedWorldStyle | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const ws = raw as Record<string, unknown>;
  if (
    !isHexColor(ws.shirtColor) ||
    !isHexColor(ws.skinColor) ||
    !isOneOf(ws.accessory, SAVED_WORLD_ACCESSORIES)
  ) {
    return undefined;
  }
  const style: SavedWorldStyle = {
    shirtColor: ws.shirtColor,
    skinColor: ws.skinColor,
    accessory: ws.accessory,
  };
  if (isHexColor(ws.pantsColor)) style.pantsColor = ws.pantsColor;
  if (isHexColor(ws.hairColor)) style.hairColor = ws.hairColor;
  if (isHexColor(ws.shoeColor)) style.shoeColor = ws.shoeColor;
  if (isHexColor(ws.wheelchairColor)) style.wheelchairColor = ws.wheelchairColor;
  if (isOneOf(ws.hairStyle, SAVED_WORLD_HAIR_STYLES)) style.hairStyle = ws.hairStyle;
  if (isOneOf(ws.bodyBuild, SAVED_WORLD_BODY_BUILDS)) style.bodyBuild = ws.bodyBuild;
  if (isOneOf(ws.heightPreset, SAVED_WORLD_HEIGHTS)) style.heightPreset = ws.heightPreset;
  if (isOneOf(ws.posture, SAVED_WORLD_POSTURES)) style.posture = ws.posture;
  if (isOneOf(ws.chinStyle, SAVED_WORLD_CHIN_STYLES)) style.chinStyle = ws.chinStyle;
  if (isOneOf(ws.genderStyle, SAVED_WORLD_GENDERS)) style.genderStyle = ws.genderStyle;
  if (isOneOf(ws.outfitStyle, SAVED_WORLD_OUTFITS)) style.outfitStyle = ws.outfitStyle;
  if (isOneOf(ws.mobility, SAVED_WORLD_MOBILITY)) style.mobility = ws.mobility;
  if (isOneOf(ws.eyewear, SAVED_WORLD_EYEWEAR)) style.eyewear = ws.eyewear;
  if (isOneOf(ws.eyeStyle, SAVED_WORLD_EYE_STYLES)) style.eyeStyle = ws.eyeStyle;
  if (isOneOf(ws.facialHair, SAVED_WORLD_FACIAL_HAIR)) style.facialHair = ws.facialHair;
  if (isOneOf(ws.faceExtra, SAVED_WORLD_FACE_EXTRAS)) style.faceExtra = ws.faceExtra;
  if (isOneOf(ws.backItem, SAVED_WORLD_BACK_ITEMS)) style.backItem = ws.backItem;
  if (typeof ws.hideBackpack === "boolean") style.hideBackpack = ws.hideBackpack;
  return style;
}

export function parseSavedWorldControlSettings(
  raw: unknown,
): SavedWorldControlSettings | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const c = raw as Record<string, unknown>;
  if (typeof c.analogLocked !== "boolean") return undefined;
  const buttonScale =
    typeof c.buttonScale === "number" && Number.isFinite(c.buttonScale)
      ? Math.max(0.8, Math.min(1.3, c.buttonScale))
      : 1;
  const controlOpacity =
    typeof c.controlOpacity === "number" && Number.isFinite(c.controlOpacity)
      ? Math.max(0.45, Math.min(1, c.controlOpacity))
      : 0.92;
  const motoSteerMode = isOneOf(c.motoSteerMode, SAVED_WORLD_MOTO_STEER_MODES)
    ? c.motoSteerMode
    : "buttons";
  const out: SavedWorldControlSettings = {
    analogLocked: c.analogLocked,
    buttonScale,
    controlOpacity,
    leftHanded: typeof c.leftHanded === "boolean" ? c.leftHanded : false,
    motoSteerMode,
  };
  if (c.customLayout && typeof c.customLayout === "object" && !Array.isArray(c.customLayout)) {
    const rawLayout = c.customLayout as Record<string, unknown>;
    const clean: Partial<Record<SavedWorldControlSlot, SavedWorldControlSlotLayout>> = {};
    for (const key of SAVED_WORLD_CONTROL_SLOTS) {
      const entry = rawLayout[key];
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
      const e = entry as Record<string, unknown>;
      if (
        typeof e.dxPct === "number" &&
        Number.isFinite(e.dxPct) &&
        typeof e.dyPct === "number" &&
        Number.isFinite(e.dyPct)
      ) {
        clean[key] = {
          dxPct: Math.max(-40, Math.min(40, e.dxPct)),
          dyPct: Math.max(-40, Math.min(40, e.dyPct)),
        };
      }
    }
    if (Object.keys(clean).length > 0) out.customLayout = clean;
  }
  return out;
}

export function parseSavedWorldDeskStyle(
  raw: unknown,
): SavedWorldDeskStyle | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const d = raw as Record<string, unknown>;
  if (
    !isOneOf(d.woodFinish, SAVED_WORLD_DESK_WOODS) ||
    !isHexColor(d.chairColor) ||
    !isHexColor(d.matColor) ||
    !isHexColor(d.rgbColor) ||
    !isOneOf(d.wallpaper, SAVED_WORLD_DESK_WALLPAPERS) ||
    !isOneOf(d.deskPet, SAVED_WORLD_DESK_PETS) ||
    !isOneOf(d.lampStyle, SAVED_WORLD_DESK_LAMPS)
  ) {
    return undefined;
  }
  const out: SavedWorldDeskStyle = {
    woodFinish: d.woodFinish,
    chairColor: d.chairColor,
    matColor: d.matColor,
    rgbColor: d.rgbColor,
    wallpaper: d.wallpaper,
    deskPet: d.deskPet,
    lampStyle: d.lampStyle,
  };
  if (typeof d.nameplateTag === "string") {
    const cleaned = d.nameplateTag.trim().slice(0, 14);
    if (cleaned.length > 0) out.nameplateTag = cleaned;
  }
  return out;
}

export function parseSavedWorldRenderSettings(
  raw: unknown,
): SavedWorldRenderSettings | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  if (!isOneOf(r.quality, SAVED_WORLD_GRAPHICS_QUALITIES)) return undefined;
  const fpsCap =
    typeof r.fpsCap === "number" &&
    (SAVED_WORLD_FPS_CAPS as readonly number[]).includes(r.fpsCap)
      ? (r.fpsCap as SavedWorldFpsCap)
      : 60;
  return {
    quality: r.quality,
    fpsCap,
    showFps: typeof r.showFps === "boolean" ? r.showFps : false,
    autoQuality: typeof r.autoQuality === "boolean" ? r.autoQuality : false,
  };
}

export function parseUserUiPreferences(raw: unknown): UserUiPreferences {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }

  const record = raw as Record<string, unknown>;
  const prefs: UserUiPreferences = {};

  if (isOneOf(record.theme, SAVED_THEMES)) prefs.theme = record.theme;
  if (typeof record.sidebarCollapsed === "boolean") {
    prefs.sidebarCollapsed = record.sidebarCollapsed;
  }
  if (
    typeof record.sidebarWidth === "number" &&
    Number.isFinite(record.sidebarWidth)
  ) {
    prefs.sidebarWidth = clampSidebarWidth(record.sidebarWidth);
  }
  if (isOneOf(record.timelineView, SAVED_TIMELINE_VIEWS)) {
    prefs.timelineView = record.timelineView;
  }
  if (isOneOf(record.timelineScope, SAVED_TIMELINE_SCOPES)) {
    prefs.timelineScope = record.timelineScope;
  }
  if (isValidIsoTimestamp(record.notificationsReadAt)) {
    prefs.notificationsReadAt = record.notificationsReadAt;
  }
  if (isValidIsoTimestamp(record.tutorialCompletedAt)) {
    prefs.tutorialCompletedAt = record.tutorialCompletedAt;
  }
  if (typeof record.browserNotifications === "boolean") {
    prefs.browserNotifications = record.browserNotifications;
  }
  const parsedStyle = parseSavedWorldStyle(record.worldStyle);
  if (parsedStyle) {
    prefs.worldStyle = parsedStyle;
  }
  const parsedDeskStyle = parseSavedWorldDeskStyle(record.worldDeskStyle);
  if (parsedDeskStyle) {
    prefs.worldDeskStyle = parsedDeskStyle;
  }
  const parsedRender = parseSavedWorldRenderSettings(record.worldRenderSettings);
  if (parsedRender) {
    prefs.worldRenderSettings = parsedRender;
  }
  const parsedControls = parseSavedWorldControlSettings(record.worldControlSettings);
  if (parsedControls) {
    prefs.worldControlSettings = parsedControls;
  }
  if (
    typeof record.worldDeskIndex === "number" &&
    Number.isInteger(record.worldDeskIndex) &&
    record.worldDeskIndex >= 0 &&
    record.worldDeskIndex <= 11
  ) {
    prefs.worldDeskIndex = record.worldDeskIndex;
  }
  if (isValidIsoTimestamp(record.worldOnboardedAt)) {
    prefs.worldOnboardedAt = record.worldOnboardedAt;
  }

  return prefs;
}

export function mergeUserUiPreferences(
  current: UserUiPreferences,
  patch: UiPreferencesPatch,
): UserUiPreferences {
  const next: UserUiPreferences = { ...current };
  if (patch.theme !== undefined) next.theme = patch.theme;
  if (patch.sidebarCollapsed !== undefined) next.sidebarCollapsed = patch.sidebarCollapsed;
  if (patch.sidebarWidth !== undefined) next.sidebarWidth = clampSidebarWidth(patch.sidebarWidth);
  if (patch.timelineView !== undefined) next.timelineView = patch.timelineView;
  if (patch.timelineScope !== undefined) next.timelineScope = patch.timelineScope;
  if (patch.notificationsReadAt !== undefined) {
    next.notificationsReadAt = patch.notificationsReadAt;
  }
  if (patch.tutorialCompletedAt !== undefined) {
    next.tutorialCompletedAt = patch.tutorialCompletedAt;
  }
  if (patch.browserNotifications !== undefined) {
    next.browserNotifications = patch.browserNotifications;
  }
  if (patch.worldStyle !== undefined) next.worldStyle = patch.worldStyle;
  if (patch.worldDeskStyle !== undefined) next.worldDeskStyle = patch.worldDeskStyle;
  if (patch.worldRenderSettings !== undefined) {
    next.worldRenderSettings = patch.worldRenderSettings;
  }
  if (patch.worldControlSettings !== undefined) {
    next.worldControlSettings = patch.worldControlSettings;
  }
  if (patch.worldDeskIndex !== undefined) next.worldDeskIndex = patch.worldDeskIndex;
  if (patch.worldOnboardedAt !== undefined) {
    next.worldOnboardedAt = patch.worldOnboardedAt;
  }
  return next;
}
