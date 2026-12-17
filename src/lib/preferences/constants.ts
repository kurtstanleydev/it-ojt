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
  "ribbon",
  "bandana",
  "bucket-hat",
  "cat-ears",
] as const;

export const SAVED_WORLD_HAIR_STYLES = [
  "classic",
  "long",
  "ponytail",
  "twin-buns",
  "bob",
  "afro",
  "spiky",
  "buzz",
  "bald",
  "curtains",
  "mullet",
  "braids",
] as const;

export const SAVED_WORLD_BODY_BUILDS = [
  "slim",
  "regular",
  "athletic",
  "chubby",
  "buff",
] as const;

export const SAVED_WORLD_HEIGHTS = ["short", "regular", "tall"] as const;
export const SAVED_WORLD_POSTURES = ["upright", "slouch", "hunchback"] as const;
export const SAVED_WORLD_CHIN_STYLES = [
  "normal",
  "long",
  "crooked-left",
  "crooked-right",
  "square",
] as const;
export const SAVED_WORLD_GENDERS = ["unisex", "feminine", "masculine"] as const;
export const SAVED_WORLD_OUTFITS = [
  "sweater",
  "hoodie",
  "polo",
  "dress",
  "jersey",
  "barong",
  "jacket",
  "sando",
] as const;
export const SAVED_WORLD_MOBILITY = ["standing", "wheelchair"] as const;
export const SAVED_WORLD_EYEWEAR = [
  "none",
  "glasses",
  "shades",
  "square",
  "visor",
] as const;
export const SAVED_WORLD_EYE_STYLES = [
  "classic",
  "sleepy",
  "sparkle",
  "sharp",
] as const;
export const SAVED_WORLD_FACIAL_HAIR = [
  "none",
  "stubble",
  "mustache",
  "goatee",
  "full-beard",
] as const;
export const SAVED_WORLD_FACE_EXTRAS = [
  "none",
  "mask",
  "bandaid",
  "blush-heavy",
] as const;
export const SAVED_WORLD_BACK_ITEMS = [
  "backpack",
  "sling",
  "wings",
  "none",
] as const;
export const SAVED_WORLD_MOTO_STEER_MODES = ["buttons", "analog"] as const;
export const SAVED_WORLD_CONTROL_SLOTS = [
  "stick",
  "jump",
  "motoSteer",
  "motoGear",
  "motoBrake",
  "motoDrift",
  "motoGas",
] as const;
export const SAVED_WORLD_GRAPHICS_QUALITIES = [
  "potato",
  "eco",
  "balanced",
  "high",
] as const;
export const SAVED_WORLD_FPS_CAPS = [30, 60, 120] as const;
export const SAVED_WORLD_DESK_WOODS = [
  "oak",
  "walnut",
  "birch",
  "slate",
  "sakura",
] as const;
export const SAVED_WORLD_DESK_WALLPAPERS = [
  "code",
  "terminal",
  "ocean",
  "sunset",
  "lofi",
] as const;
export const SAVED_WORLD_DESK_PETS = [
  "none",
  "succulent",
  "cactus",
  "cat-fig",
  "duck",
  "matcha",
  "coffee",
  "globe",
] as const;
export const SAVED_WORLD_DESK_LAMPS = [
  "banker",
  "neon-bar",
  "orb",
  "none",
] as const;

export type SavedTheme = (typeof SAVED_THEMES)[number];
export type SavedTimelineView = (typeof SAVED_TIMELINE_VIEWS)[number];
export type SavedTimelineScope = (typeof SAVED_TIMELINE_SCOPES)[number];
export type SavedWorldAccessory = (typeof SAVED_WORLD_ACCESSORIES)[number];
export type SavedWorldHairStyle = (typeof SAVED_WORLD_HAIR_STYLES)[number];
export type SavedWorldBodyBuild = (typeof SAVED_WORLD_BODY_BUILDS)[number];
export type SavedWorldHeight = (typeof SAVED_WORLD_HEIGHTS)[number];
export type SavedWorldPosture = (typeof SAVED_WORLD_POSTURES)[number];
export type SavedWorldChinStyle = (typeof SAVED_WORLD_CHIN_STYLES)[number];
export type SavedWorldGender = (typeof SAVED_WORLD_GENDERS)[number];
export type SavedWorldOutfit = (typeof SAVED_WORLD_OUTFITS)[number];
export type SavedWorldMobility = (typeof SAVED_WORLD_MOBILITY)[number];
export type SavedWorldEyewear = (typeof SAVED_WORLD_EYEWEAR)[number];
export type SavedWorldEyeStyle = (typeof SAVED_WORLD_EYE_STYLES)[number];
export type SavedWorldFacialHair = (typeof SAVED_WORLD_FACIAL_HAIR)[number];
export type SavedWorldFaceExtra = (typeof SAVED_WORLD_FACE_EXTRAS)[number];
export type SavedWorldBackItem = (typeof SAVED_WORLD_BACK_ITEMS)[number];
export type SavedWorldMotoSteerMode =
  (typeof SAVED_WORLD_MOTO_STEER_MODES)[number];
export type SavedWorldControlSlot = (typeof SAVED_WORLD_CONTROL_SLOTS)[number];
export type SavedWorldGraphicsQuality =
  (typeof SAVED_WORLD_GRAPHICS_QUALITIES)[number];
export type SavedWorldFpsCap = (typeof SAVED_WORLD_FPS_CAPS)[number];
export type SavedWorldDeskWood = (typeof SAVED_WORLD_DESK_WOODS)[number];
export type SavedWorldDeskWallpaper = (typeof SAVED_WORLD_DESK_WALLPAPERS)[number];
export type SavedWorldDeskPet = (typeof SAVED_WORLD_DESK_PETS)[number];
export type SavedWorldDeskLamp = (typeof SAVED_WORLD_DESK_LAMPS)[number];

export interface SavedWorldDeskStyle {
  woodFinish: SavedWorldDeskWood;
  chairColor: string;
  matColor: string;
  rgbColor: string;
  wallpaper: SavedWorldDeskWallpaper;
  deskPet: SavedWorldDeskPet;
  lampStyle: SavedWorldDeskLamp;
  nameplateTag?: string;
}

export interface SavedWorldControlSlotLayout {
  dxPct: number;
  dyPct: number;
}

export interface SavedWorldControlSettings {
  analogLocked: boolean;
  buttonScale: number;
  controlOpacity: number;
  leftHanded: boolean;
  motoSteerMode: SavedWorldMotoSteerMode;
  customLayout?: Partial<Record<SavedWorldControlSlot, SavedWorldControlSlotLayout>>;
}

export interface SavedWorldRenderSettings {
  quality: SavedWorldGraphicsQuality;
  fpsCap: SavedWorldFpsCap;
  showFps: boolean;
  autoQuality: boolean;
}

export interface SavedWorldStyle {
  shirtColor: string;
  skinColor: string;
  accessory: SavedWorldAccessory;
  pantsColor?: string;
  hairColor?: string;
  shoeColor?: string;
  wheelchairColor?: string;
  hairStyle?: SavedWorldHairStyle;
  bodyBuild?: SavedWorldBodyBuild;
  heightPreset?: SavedWorldHeight;
  posture?: SavedWorldPosture;
  chinStyle?: SavedWorldChinStyle;
  genderStyle?: SavedWorldGender;
  outfitStyle?: SavedWorldOutfit;
  mobility?: SavedWorldMobility;
  eyewear?: SavedWorldEyewear;
  eyeStyle?: SavedWorldEyeStyle;
  facialHair?: SavedWorldFacialHair;
  faceExtra?: SavedWorldFaceExtra;
  backItem?: SavedWorldBackItem;
  hideBackpack?: boolean;
}

export interface UserUiPreferences {
  theme?: SavedTheme;
  sidebarCollapsed?: boolean;
  sidebarWidth?: number;
  timelineView?: SavedTimelineView;
  timelineScope?: SavedTimelineScope;
  notificationsReadAt?: string;
  tutorialCompletedAt?: string;
  browserNotifications?: boolean;
  worldStyle?: SavedWorldStyle;
  worldDeskStyle?: SavedWorldDeskStyle;
  worldRenderSettings?: SavedWorldRenderSettings;
  worldControlSettings?: SavedWorldControlSettings;
  worldDeskIndex?: number;
  worldOnboardedAt?: string;
}

export type UiPreferencesPatch = Partial<UserUiPreferences>;

export const SIDEBAR_COOKIE_NAME = "it-ojt-sidebar";
export const SIDEBAR_STORAGE_KEY = "it-ojt.sidebar-collapsed";
export const SIDEBAR_WIDTH_COOKIE_NAME = "it-ojt-sidebar-w";
export const SIDEBAR_WIDTH_STORAGE_KEY = "it-ojt.sidebar-width";
export const SIDEBAR_COLLAPSED_WIDTH = 60;
export const SIDEBAR_MIN_WIDTH = 188;
export const SIDEBAR_DEFAULT_WIDTH = 232;
export const SIDEBAR_MAX_WIDTH = 320;
export const SIDEBAR_COLLAPSE_SNAP_WIDTH = 136;

export function clampSidebarWidth(width: number): number {
  if (!Number.isFinite(width)) return SIDEBAR_DEFAULT_WIDTH;
  return Math.round(
    Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, width)),
  );
}

export const SYNCED_USER_STORAGE_KEY = "it-ojt.prefs-user";
export const TUTORIAL_SEEN_STORAGE_PREFIX = "it-ojt.tutorial-seen:";
export const OPEN_TUTORIAL_EVENT = "it-ojt:open-tutorial";
