export const SAVED_THEMES = ["light", "dark"] as const;
export const SAVED_TIMELINE_VIEWS = ["month", "week", "folders"] as const;
export const SAVED_TIMELINE_SCOPES = ["mine", "team"] as const;
export const SAVED_WORLD_ACCESSORIES = [
  "none",
  "headphones",
  "cap",
  "glasses",
  "sunhat",
  "beanie",
  "sprout",
  "crown",
] as const;

export type SavedTheme = (typeof SAVED_THEMES)[number];
export type SavedTimelineView = (typeof SAVED_TIMELINE_VIEWS)[number];
export type SavedTimelineScope = (typeof SAVED_TIMELINE_SCOPES)[number];
export type SavedWorldAccessory = (typeof SAVED_WORLD_ACCESSORIES)[number];

export interface SavedWorldStyle {
  shirtColor: string;
  skinColor: string;
  accessory: SavedWorldAccessory;
}

export interface UserUiPreferences {
  theme?: SavedTheme;
  sidebarCollapsed?: boolean;
  timelineView?: SavedTimelineView;
  timelineScope?: SavedTimelineScope;
  notificationsReadAt?: string;
  tutorialCompletedAt?: string;
  browserNotifications?: boolean;
  worldStyle?: SavedWorldStyle;
}

export type UiPreferencesPatch = Partial<UserUiPreferences>;

export const SIDEBAR_COOKIE_NAME = "it-ojt-sidebar";
export const SIDEBAR_STORAGE_KEY = "it-ojt.sidebar-collapsed";
export const SYNCED_USER_STORAGE_KEY = "it-ojt.prefs-user";
export const TUTORIAL_SEEN_STORAGE_PREFIX = "it-ojt.tutorial-seen:";
export const OPEN_TUTORIAL_EVENT = "it-ojt:open-tutorial";
