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
}

export const SIDEBAR_COOKIE_NAME = "it-ojt-sidebar";
export const SIDEBAR_STORAGE_KEY = "it-ojt.sidebar-collapsed";
export const SYNCED_USER_STORAGE_KEY = "it-ojt.prefs-user";

export const uiPreferencesPatchSchema = z
  .object({
    theme: z.enum(SAVED_THEMES).optional(),
    sidebarCollapsed: z.boolean().optional(),
    timelineView: z.enum(SAVED_TIMELINE_VIEWS).optional(),
    timelineScope: z.enum(SAVED_TIMELINE_SCOPES).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.theme !== undefined ||
      data.sidebarCollapsed !== undefined ||
      data.timelineView !== undefined ||
      data.timelineScope !== undefined,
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
  return next;
}
