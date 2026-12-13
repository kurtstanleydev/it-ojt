import { z } from "zod";
import {
  SAVED_THEMES,
  SAVED_TIMELINE_SCOPES,
  SAVED_TIMELINE_VIEWS,
  SAVED_WORLD_ACCESSORIES,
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
  })
  .strict()
  .refine(
    (data) =>
      data.theme !== undefined ||
      data.sidebarCollapsed !== undefined ||
      data.timelineView !== undefined ||
      data.timelineScope !== undefined ||
      data.notificationsReadAt !== undefined ||
      data.tutorialCompletedAt !== undefined ||
      data.browserNotifications !== undefined ||
      data.worldStyle !== undefined,
    "Provide at least one preference to update.",
  );

function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

export function parseUserUiPreferences(raw: unknown): UserUiPreferences {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }

  const record = raw as Record<string, unknown>;
  const prefs: UserUiPreferences = {};

  if (isOneOf(record.theme, SAVED_THEMES)) {
    prefs.theme = record.theme;
  }
  if (typeof record.sidebarCollapsed === "boolean") {
    prefs.sidebarCollapsed = record.sidebarCollapsed;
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
  if (
    record.worldStyle &&
    typeof record.worldStyle === "object" &&
    !Array.isArray(record.worldStyle)
  ) {
    const ws = record.worldStyle as Record<string, unknown>;
    if (
      isHexColor(ws.shirtColor) &&
      isHexColor(ws.skinColor) &&
      isOneOf(ws.accessory, SAVED_WORLD_ACCESSORIES)
    ) {
      const style: SavedWorldStyle = {
        shirtColor: ws.shirtColor,
        skinColor: ws.skinColor,
        accessory: ws.accessory,
      };
      prefs.worldStyle = style;
    }
  }

  return prefs;
}

export function mergeUserUiPreferences(
  current: UserUiPreferences,
  patch: UiPreferencesPatch,
): UserUiPreferences {
  const next: UserUiPreferences = { ...current };
  if (patch.theme !== undefined) {
    next.theme = patch.theme;
  }
  if (patch.sidebarCollapsed !== undefined) {
    next.sidebarCollapsed = patch.sidebarCollapsed;
  }
  if (patch.timelineView !== undefined) {
    next.timelineView = patch.timelineView;
  }
  if (patch.timelineScope !== undefined) {
    next.timelineScope = patch.timelineScope;
  }
  if (patch.notificationsReadAt !== undefined) {
    next.notificationsReadAt = patch.notificationsReadAt;
  }
  if (patch.tutorialCompletedAt !== undefined) {
    next.tutorialCompletedAt = patch.tutorialCompletedAt;
  }
  if (patch.browserNotifications !== undefined) {
    next.browserNotifications = patch.browserNotifications;
  }
  if (patch.worldStyle !== undefined) {
    next.worldStyle = patch.worldStyle;
  }
  return next;
}
