import { z } from "zod";

export const SAVED_THEMES = ["light", "dark"] as const;
export const SAVED_TIMELINE_VIEWS = ["month", "week", "folders"] as const;
export const SAVED_TIMELINE_SCOPES = ["mine", "team"] as const;

export type SavedTheme = (typeof SAVED_THEMES)[number];
export type SavedTimelineView = (typeof SAVED_TIMELINE_VIEWS)[number];
export type SavedTimelineScope = (typeof SAVED_TIMELINE_SCOPES)[number];

export interface UserUiPreferences {
  theme?: SavedTheme;
  sidebarCollapsed?: boolean;
  timelineView?: SavedTimelineView;
  timelineScope?: SavedTimelineScope;
  notificationsReadAt?: string;
  tutorialCompletedAt?: string;
}

export const SIDEBAR_COOKIE_NAME = "it-ojt-sidebar";
export const SIDEBAR_STORAGE_KEY = "it-ojt.sidebar-collapsed";
export const SYNCED_USER_STORAGE_KEY = "it-ojt.prefs-user";
export const TUTORIAL_SEEN_STORAGE_PREFIX = "it-ojt.tutorial-seen:";
export const OPEN_TUTORIAL_EVENT = "it-ojt:open-tutorial";

const ISO_TIMESTAMP_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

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
  })
  .strict()
  .refine(
    (data) =>
      data.theme !== undefined ||
      data.sidebarCollapsed !== undefined ||
      data.timelineView !== undefined ||
      data.timelineScope !== undefined ||
      data.notificationsReadAt !== undefined ||
      data.tutorialCompletedAt !== undefined,
    "Provide at least one preference to update.",
  );

export type UiPreferencesPatch = z.infer<typeof uiPreferencesPatchSchema>;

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
  return next;
}
