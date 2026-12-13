import type { ProfileRole } from "@/types/database.types";

export type WorldSkyMood = "live" | "dawn" | "day" | "uwian" | "night";
export type ResolvedSkyPhase = Exclude<WorldSkyMood, "live">;
export type WorldCameraMode = "orbit" | "follow" | "close" | "first-person";
export type WorldFpsCap = 30 | 60 | 120;
export type WorldGraphicsQuality = "eco" | "balanced" | "high";
export interface WorldRenderSettings {
  fpsCap: WorldFpsCap;
  quality: WorldGraphicsQuality;
  showFps: boolean;
}
export type WorldShiftStatus = "clocked_in" | "completed" | "offline";
export type WorldSoundscape = "off" | "rain" | "campfire" | "lofi";
export type WorldShowcasePropId =
  | "chicken-bucket"
  | "spaghetti"
  | "pie"
  | "burger"
  | "iced-coffee"
  | "matcha-frappe"
  | "espresso"
  | "busog-meal"
  | "siopao"
  | "big-gulp"
  | "dumbbell"
  | "protein-shake"
  | "marshmallow"
  | "gold-coin";

export type WorldShowcaseAnim = "present" | "sip" | "lift";

export type WorldEmoteId =
  | "wave"
  | "cheer"
  | "coffee"
  | "focus"
  | "help"
  | "uwian";

export type WorldAccessoryId =
  | "none"
  | "headphones"
  | "cap"
  | "glasses"
  | "sunhat"
  | "beanie"
  | "sprout"
  | "crown";

export type WorldShopZoneId = "gym" | "starsbak" | "jabili" | "seven-evelyn";

export interface WorldShopInteriorInfo {
  shopId: WorldShopZoneId;
  title: string;
  keeperName: string;
  greeting: string;
}

export type WorldZoneId =
  | "corkboard"
  | "expedition"
  | "server-rack"
  | "coffee-bar"
  | "lounge"
  | "campfire"
  | "fountain"
  | WorldShopZoneId;

export interface WorldMemberSnapshot {
  id: string;
  fullName: string;
  firstName: string;
  avatarUrl: string | null;
  headline: string;
  role: ProfileRole;
  totalRenderedHours: number;
  requiredHours: number;
  percentComplete: number;
  deskTier: 0 | 1 | 2 | 3 | 4;
  shiftStatus: WorldShiftStatus;
  todayTimeIn: string | null;
  todayTimeOut: string | null;
  todayRenderedHours: number;
  todaySummary: string;
  loggedDaysCount: number;
}

export interface WorldPolaroidItem {
  id: string;
  postId: string;
  authorName: string;
  caption: string;
  postedAt: string;
  thumbUrl: string;
}

export interface WorldWorkspaceStats {
  totalTeamHours: number;
  totalRequiredHours: number;
  clockedInTodayCount: number;
  completedTodayCount: number;
  approvedDocsCount: number;
  totalFeedPostsCount: number;
  graduatedCount: number;
  todayManila: string;
}

export interface WorldInitialData {
  workspaceName: string;
  organizationName: string;
  currentUserId: string;
  members: WorldMemberSnapshot[];
  polaroids: WorldPolaroidItem[];
  stats: WorldWorkspaceStats;
}

export interface WorldStickyNote {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  color: "amber" | "sky" | "emerald" | "rose";
  createdAt: string;
}

export interface WorldActivityEntry {
  id: string;
  authorName: string;
  text: string;
  kind: "chat" | "join" | "coffee" | "emote" | "note" | "wish" | "shop";
  timestampMs: number;
}

export interface WorldAvatarStyle {
  shirtColor: string;
  skinColor: string;
  accessory: WorldAccessoryId;
}

export interface WorldAvatarState {
  userId: string;
  fullName: string;
  firstName: string;
  avatarUrl: string | null;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: "left" | "right" | "up" | "down";
  yaw: number;
  jumpY: number;
  jumpVy: number;
  sittingAtDeskUserId: string | null;
  sittingSpot: "lounge" | "campfire" | null;
  chatText: string | null;
  chatExpiresAt: number;
  emote: WorldEmoteId | null;
  emoteExpiresAt: number;
  isMoving: boolean;
  isSprinting: boolean;
  walkPhase: number;
  style: WorldAvatarStyle;
}

export interface WorldRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WorldDeskSlot {
  index: number;
  memberId: string | null;
  x: number;
  y: number;
  w: number;
  h: number;
  seatX: number;
  seatY: number;
  interactX: number;
  interactY: number;
}

export interface WorldInteractZone {
  id: WorldZoneId;
  label: string;
  shortHint: string;
  rect: WorldRect;
  interactPoint: { x: number; y: number };
}

export type WorldActivePanel =
  | { kind: "desk"; memberId: string }
  | { kind: "expedition" }
  | { kind: "corkboard" }
  | { kind: "server-rack" }
  | { kind: "coffee-bar" }
  | { kind: "campfire" }
  | { kind: "fountain" }
  | { kind: WorldShopZoneId }
  | null;
