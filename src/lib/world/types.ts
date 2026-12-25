import type { NotificationsPayload } from "@/lib/notifications/notification-helpers";
import type {
  SavedWorldAccessory,
  SavedWorldBackItem,
  SavedWorldBodyBuild,
  SavedWorldChinStyle,
  SavedWorldControlSettings,
  SavedWorldDeskStyle,
  SavedWorldEyeStyle,
  SavedWorldEyewear,
  SavedWorldFaceExtra,
  SavedWorldFacialHair,
  SavedWorldGender,
  SavedWorldHairStyle,
  SavedWorldHeight,
  SavedWorldMobility,
  SavedWorldOutfit,
  SavedWorldPosture,
} from "@/lib/preferences/constants";
import type { DailyLogStatus, ProfileRole } from "@/types/database.types";

export type WorldSkyMood = "live" | "dawn" | "day" | "uwian" | "night";
export type ResolvedSkyPhase = Exclude<WorldSkyMood, "live">;
export type WorldCameraMode = "orbit" | "follow" | "close" | "first-person";
export type WorldFpsCap = 30 | 60 | 120;
export type WorldGraphicsQuality = "potato" | "eco" | "balanced" | "high";
export interface WorldRenderSettings {
  fpsCap: WorldFpsCap;
  quality: WorldGraphicsQuality;
  showFps: boolean;
  autoQuality?: boolean;
}
export type WorldShiftStatus = "clocked_in" | "completed" | "offline";
export type WorldSoundscape = "off" | "rain" | "campfire" | "lofi";
export type WorldShowcasePropId =
  | "chicken-bucket"
  | "spaghetti"
  | "pie"
  | "burger"
  | "coke-float"
  | "iced-coffee"
  | "matcha-frappe"
  | "espresso"
  | "busog-meal"
  | "siopao"
  | "big-gulp"
  | "slurpee"
  | "hotdog"
  | "dumbbell"
  | "protein-shake"
  | "marshmallow"
  | "gold-coin"
  | "ilocos-empanada"
  | "malunggay-pandesal";

export type WorldShowcaseAnim = "present" | "sip" | "lift";

export type GymMinigameId =
  | "squat-bench"
  | "incline-db-press"
  | "dumbbell-curl"
  | "boxing-bag"
  | "turf-sled"
  | "treadmill-run"
  | "ergo-row"
  | "cable-fly"
  | "mobility-stretch";

export type StoreStationActionId =
  | "jabili-kiosk"
  | "jabili-claim"
  | "jabili-gravy"
  | "jabili-photo"
  | "jabili-kitchen"
  | "sev-slurpee"
  | "sev-siopao"
  | "sev-citycafe"
  | "sev-microwave"
  | "sev-aisle"
  | "sev-fresh"
  | "sev-chiller"
  | "sev-cliqq"
  | "sev-atm"
  | "sev-claygo"
  | "starsbak-pickup"
  | "starsbak-pastry"
  | "starsbak-condiment"
  | "starsbak-merch"
  | "gym-boxing-ring";

export type StoreCarryKind =
  | "jabili-tray"
  | "jabili-empty-tray"
  | "sev-basket"
  | "sev-bag"
  | "starsbak-tray"
  | "starsbak-empty-tray";

export type StoreRoleplayAction =
  | "eat"
  | "sip"
  | "pump-gravy"
  | "dispense-slurpee"
  | "brew-cafe"
  | "microwave"
  | "checkout-scan"
  | "photo-wave"
  | "photo-cheer"
  | "photo-jump"
  | "condiment"
  | "laptop-work";

export interface StoreLiveVisualState {
  carry: StoreCarryKind | null;
  carryItemCount: number;
  activeAction: StoreRoleplayAction | null;
  actionProgress: number;
  actionSeq: number;
  /** Table food display while seated at a dining booth/table. */
  tableItems: readonly WorldShowcasePropId[];
  tableHasEmptyTray: boolean;
  /** Optional glowing OJT laptop placed next to your Starsbak drink while seated. */
  tableHasLaptop?: boolean;
  /** Ready order tray visible on the Jabili Claim Counter or Starsbak Hand-Off Bar. */
  hasReadyClaimOrder: boolean;
  /** Starsbak commercial espresso machine actively pulling a shot while crafting order. */
  isEspressoBrewing?: boolean;
  /** Seven Evelyn active microwave glow & spinning tray. */
  isMicrowaving: boolean;
  /** Active Slurpee flavor hex color for dispensing stream & dome. */
  slurpeeColorHex: string;
  /** Active photo-op camera framing alongside Jabili Bee. */
  isPhotoOpMode: boolean;
}

export interface GymWorkoutLiveState {
  kind: GymMinigameId;
  /** Normalized exercise rep/stroke/position progress in [0..1] (or [-1..1] for balance/punch). */
  phase: number;
  /** Effort / cadence / impact burst in [0..1]. */
  intensity: number;
  /** Active arm/stride side (-1 = left, 0 = both, 1 = right). */
  side: -1 | 0 | 1;
  /** Monotonic punch/rep impact counter to trigger 3D recoil impulses & dust. */
  impactSeq: number;
  /** Progress along a linear track such as the 5m turf sled lane [0..1]. */
  trackProgress: number;
}

export type WorldEmoteId =
  | "wave"
  | "cheer"
  | "coffee"
  | "focus"
  | "help"
  | "uwian"
  | "dance"
  | "stretch";

export type WorldAccessoryId = SavedWorldAccessory;

export type WorldShopZoneId = "gym" | "starsbak" | "jabili" | "seven-evelyn";

export interface WorldShopInteriorInfo {
  shopId: WorldShopZoneId;
  title: string;
  keeperName: string;
  greeting: string;
}

export type WorldZoneId =
  | "corkboard"
  | "whiteboard"
  | "expedition"
  | "server-rack"
  | "coffee-bar"
  | "lounge"
  | "mailbox"
  | "campfire"
  | "fountain"
  | "jeepney-stop"
  | "basketball-court"
  | "playroom-uno"
  | "playroom-ttt"
  | "sari-sari"
  | "fishball-cart"
  | "taho-cart"
  | "sorbetes-cart"
  | "empanada-cart"
  | "pandesal-cart"
  | "badminton-court"
  | "pickleball-court"
  | "karting-court"
  | "fps-arena"
  | "perya"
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
  todayBreakMinutes: number;
  todayDayStatus: DailyLogStatus;
  todayRenderedHours: number;
  todaySummary: string;
  loggedDaysCount: number;
  hasDesk?: boolean;
  preferredDeskIndex?: number | null;
  worldStyle?: WorldAvatarStyle | null;
  deskStyle?: SavedWorldDeskStyle | null;
}

export interface WorldPolaroidItem {
  id: string;
  postId: string;
  authorName: string;
  caption: string;
  postedAt: string;
  thumbUrl: string;
}

export interface WorldCorkboardPost {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  postedAt: string;
}

export interface WorldWeeklyReflectionDraft {
  isoWeekStart: string;
  isoWeekEnd: string;
  keyLearnings: string;
  challenges: string;
  nextSteps: string;
}

export interface WorldWorkspaceStats {
  totalTeamHours: number;
  totalRequiredHours: number;
  clockedInTodayCount: number;
  completedTodayCount: number;
  approvedDocsCount: number;
  pendingReviewCount: number;
  totalFeedPostsCount: number;
  graduatedCount: number;
  todayManila: string;
  defaultBreakMinutes: number;
}

export interface WorldInitialData {
  workspaceName: string;
  organizationName: string;
  viewerPermissions?: {
    canSeeTimeline: boolean;
    canSeeFeed: boolean;
    canUpload: boolean;
  };
  currentUserId: string;
  isAdmin: boolean;
  initialWorldStyle: WorldAvatarStyle | null;
  initialWorldDeskStyle?: SavedWorldDeskStyle | null;
  initialWorldRenderSettings?: WorldRenderSettings | null;
  initialWorldControlSettings?: SavedWorldControlSettings | null;
  initialDeskIndex: number | null;
  worldOnboardedAt: string | null;
  members: WorldMemberSnapshot[];
  polaroids: WorldPolaroidItem[];
  corkboardPosts: WorldCorkboardPost[];
  weeklyReflection: WorldWeeklyReflectionDraft;
  initialNotifications: NotificationsPayload;
  stats: WorldWorkspaceStats;
}

export interface WorldActivityEntry {
  id: string;
  authorName: string;
  text: string;
  kind: "chat" | "join" | "coffee" | "emote" | "note" | "wish" | "shop";
  timestampMs: number;
}

export type WorldVehicleRideKind =
  | "motorcycle-scooter"
  | "motorcycle-sport"
  | "jeepney-passenger";

export type WorldMotorcycleModelId =
  | "pcx"
  | "aerox"
  | "click160"
  | "nmax"
  | "sportsbike"
  | "tricycle";

export type WorldAvatarActivity =
  | "uno"
  | "ttt"
  | "basketball"
  | "boxing"
  | "workout"
  | "kiosk"
  | "badminton"
  | "pickleball"
  | "karting";

export interface WorldAvatarStyle {
  shirtColor: string;
  skinColor: string;
  accessory: WorldAccessoryId;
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

export interface WorldAvatarState {
  userId: string;
  fullName: string;
  firstName: string;
  avatarUrl: string | null;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
  lastNetMs: number;
  facing: "left" | "right" | "up" | "down";
  yaw: number;
  targetYaw: number;
  jumpY: number;
  jumpVy: number;
  jumpSeq: number;
  landingSquash: number;
  sittingAtDeskUserId: string | null;
  sittingSpot: "lounge" | "campfire" | null;
  activeShopId: WorldShopZoneId | null;
  interiorX: number;
  interiorZ: number;
  targetInteriorX: number;
  targetInteriorZ: number;
  interiorSeated: boolean;
  activeActivity?: WorldAvatarActivity | null;
  vehicleKind: WorldVehicleRideKind | null;
  vehicleModel: WorldMotorcycleModelId | null;
  vehicleLean: number;
  vehicleSpeedNorm: number;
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
  /** When set, proximity triggers from the zone's `rect` perimeter (+ padding px) instead of only `interactPoint`. */
  interactPadding?: number;
}

export interface WorldVehicleHudState {
  kind: "motorcycle" | "jeepney";
  label: string;
  sublabel: string;
  speedKph: number;
  modelId?: WorldMotorcycleModelId;
  rpm?: number;
  redlineRpm?: number;
  maxKph?: number;
  gear?: number;
  driveMode?: "D" | "N" | "R";
  transmission?: "cvt" | "yecvt" | "manual-6";
  autoShift?: boolean;
  vvaActive?: boolean;
  shiftLight?: boolean;
  turnSignal?: "off" | "left" | "right" | "hazard";
  signalBlinkOn?: boolean;
  highBeam?: boolean;
  issEnabled?: boolean;
  issStandby?: boolean;
  tcsEnabled?: boolean;
  tcsIntervening?: boolean;
  rideMode?: "T-MODE" | "S-MODE" | "STREET" | "TRACK" | "ECO";
  yShiftLevel?: 0 | 1 | 2 | 3;
  fuelPct?: number;
  tripKm?: number;
  odoKm?: number;
  kmPerL?: number;
  batteryV?: number;
  throttlePct?: number;
  leanDeg?: number;
  braking?: boolean;
  isDrifting?: boolean;
  lapSec?: number;
  bestLapSec?: number | null;
  districtName?: string;
  jeepDestinationId?: WorldZoneId | "cruise" | null;
  jeepDestinationLabel?: string | null;
  jeepDistanceRemainingM?: number;
  jeepLiveryLabel?: string;
}

export interface WorldMotoMontageState {
  active: boolean;
  bikeLabel: string;
  shotCode: string;
  shotLabel: string;
  shotIndex: number;
  shotCount: number;
  timeScale: number;
  cutFlash: number;
  beatPulse: number;
  autoCruise: boolean;
  muted: boolean;
  speedKph: number;
  cutSeq: number;
}

export type WorldActivePanel =
  | { kind: "desk"; memberId: string; initialTab?: "overview" | "customize" }
  | { kind: "npc"; npcId: string }
  | { kind: "expedition" }
  | { kind: "corkboard" }
  | { kind: "whiteboard" }
  | { kind: "mailbox" }
  | { kind: "server-rack" }
  | { kind: "coffee-bar" }
  | { kind: "campfire" }
  | { kind: "fountain" }
  | { kind: "jeepney-stop" }
  | { kind: "playroom-uno" }
  | { kind: "playroom-ttt" }
  | { kind: "perya" }
  | { kind: WorldShopZoneId }
  | null;
