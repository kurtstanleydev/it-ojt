import type { RefObject } from "react";
import type * as THREE from "three";
import type {
  DrsState,
  WorldPerfTelemetry,
} from "@/lib/world/engine/dynamic-resolution";
import type {
  AvatarPoseOptions,
  RacquetAvatarPose,
} from "@/lib/world/avatar/avatar-types";
import type { FullCourtLiveFrame } from "@/lib/world/basketball/fullcourt-types";
import type {
  BasketballLivePose,
  BasketballShotLaunch,
} from "@/lib/world/basketball/kuroko-types";
import type { BoxingLivePose } from "@/lib/world/games/boxing-sim";
import type { RacquetLiveFrame } from "@/lib/world/games/racquet-sim";
import type {
  LabelAnchorData,
  WorldLabelProjector,
} from "@/lib/world/label-projector";
import type {
  buildWorldHitboxGrid,
  NearbyInteractable,
} from "@/lib/world/layout";
import type { NpcBondActionKind } from "@/lib/world/npc/town-npc-relationships";
import type { NpcInteractionResult, NpcLiveSnapshot, TownNpcsHandles } from "@/lib/world/npc/town-npcs";
import type {
  BuiltMotorcycle,
  MotorcycleModelId,
} from "@/lib/world/outdoors/street-motorcycles";
import type { WorldMovePayload } from "@/lib/world/realtime-helpers";
import type { RideableBikeEntry } from "@/lib/world/outdoors/vehicle-traffic";
import type { PathPoint2D, WorldPathfinder } from "@/lib/world/pathfinding";
import type { getSkyPalette } from "@/lib/world/sky";
import type {
  createAvatarSharedKit,
  ThreeAvatarRig,
} from "@/lib/world/three-avatar";
import type { buildThreeDesks } from "@/lib/world/three-desks";
import type {
  DeskShowcaseCameraOut,
  DeskShowcasePreset,
} from "@/lib/world/studio/desk-showcase-camera";
import type { createProceduralEnvCache } from "@/lib/world/three-graphics";
import type { buildThreeIslandOutdoors } from "@/lib/world/three-outdoors";
import type { buildThreeOfficeRoom } from "@/lib/world/three-room";
import type {
  BuiltShopInterior,
  ShopInteriorStation,
} from "@/lib/world/three-shop-interiors";
import type { BuiltShowcaseProp } from "@/lib/world/three-showcase-props";
import type { buildThreeTownShops } from "@/lib/world/three-town-shops";
import type { createWorldVfxSystem } from "@/lib/world/three-vfx";
import type {
  MotoMontageCameraOut,
  MotoMontageRuntimeState,
} from "@/lib/world/vehicles/moto-montage";
import type {
  MotoDriveMode,
  MotorcycleDrivetrainState,
  MotoTurnSignal,
} from "@/lib/world/vehicles/motorcycle-physics";
import type { VehicleHumpSuspensionState } from "@/lib/world/vehicles/speed-hump-physics";
import type { BuiltBadmintonArena } from "@/lib/world/outdoors/badminton-arena";
import type { BuiltBasketballArena } from "@/lib/world/outdoors/basketball-arena";
import type { BuiltKartGpArena } from "@/lib/world/outdoors/karting-gp-arena";
import type { KartRaceConfig, KartRaceLiveFrame, KartRaceState } from "@/lib/world/vehicles/kart-physics";
import type { FpsEngineRuntime } from "@/lib/world/engine/engine-fps";
import type {
  FpsBuyItemId, FpsControlSettings, FpsLiveFrame, FpsMatchConfig, FpsPrimaryWeaponId,
  FpsRealtimeFireEvent, FpsRealtimeLeaveEvent, FpsRealtimeMoveEvent, FpsWeaponSlot,
} from "@/lib/world/fps/fps-types";
import type {
  GymMinigameId,
  GymWorkoutLiveState,
  StoreLiveVisualState,
  StoreStationActionId,
  WorldAvatarActivity,
  WorldAvatarState,
  WorldAvatarStyle,
  WorldCameraMode,
  WorldDeskSlot,
  WorldEmoteId,
  WorldGraphicsQuality,
  WorldMemberSnapshot,
  WorldMotoMontageState,
  WorldRenderSettings,
  WorldShopInteriorInfo,
  WorldShopZoneId,
  WorldShowcaseAnim,
  WorldShowcasePropId,
  WorldSkyMood,
  WorldSoundscape,
  WorldVehicleHudState,
  WorldZoneId,
} from "@/lib/world/types";

export const MAX_TRAIL_PIPS = 28;

export interface World3DHandle {
  say: (text: string, fromUserChat?: boolean) => void;
  setKeeperSpeech: (text: string) => void;
  interactNpc: (npcId: string, action: NpcBondActionKind) => NpcInteractionResult | null;
  getNpcLiveStates: () => NpcLiveSnapshot[];
  emote: (emote: WorldEmoteId) => void;
  playItemShowcase: (prop: WorldShowcasePropId, anim: WorldShowcaseAnim) => void;
  preloadShop: (shopId: WorldShopZoneId) => void;
  enterShop: (shopId: WorldShopZoneId) => Promise<void>;
  exitShop: () => void;
  walkToInteriorStation: (stationId: string) => void;
  setGymWorkoutPose: (pose: GymWorkoutLiveState | null) => void;
  setBoxingPose: (pose: BoxingLivePose | null) => void;
  finishGymWorkout: () => void;
  setStoreVisual: (visual: StoreLiveVisualState | null) => void;
  jump: () => void;
  setVirtualMove: (dx: number, dy: number) => void;
  setMotoControl: (patch: { throttle?: number; brake?: number; drift?: number; steer?: number; bomba?: number }) => void;
  toggleSitAtMyDesk: () => void;
  sitOnLounge: () => void;
  sitAtCampfire: () => void;
  focusMemberDesk: (memberId: string) => void;
  setDeskShowcase: (opts: { memberId: string; preset?: DeskShowcasePreset } | null) => void;
  boopMemberDesk: (memberId: string) => void;
  spawnAtDeskIndex: (deskIndex: number) => void;
  walkToZone: (zoneId: string) => void;
  walkToPoint: (wx: number, wy: number) => void;
  teleportToZone: (zoneId: string) => void;
  shootBasketball: () => { made: boolean; points: 2 | 3; streak: number };
  setBasketballPose: (pose: BasketballLivePose | null) => void;
  setFullCourtFrame: (frame: FullCourtLiveFrame | null) => void;
  launchKurokoShot: (shot: BasketballShotLaunch) => void;
  finishBasketballMatch: () => void;
  setRacquetFrame: (frame: RacquetLiveFrame | null) => void;
  startKartRace: (config?: KartRaceConfig) => void;
  restartKartRace: (config?: KartRaceConfig) => void;
  stopKartRace: () => void;
  setKartControl: (patch: { throttle?: number; brake?: number; drift?: number; steer?: number; useItem?: boolean; useAbility?: boolean }) => void;
  startFpsMatch: (config?: Partial<FpsMatchConfig>) => void;
  stopFpsMatch: () => void;
  setFpsPrimaryWeapon: (weapon: FpsPrimaryWeaponId) => void;
  buyFpsItem: (itemId: FpsBuyItemId) => void;
  setFpsControl: (patch: { moveX?: number; moveZ?: number; fireHeld?: boolean; crouchHeld?: boolean; sprintHeld?: boolean; jump?: boolean; scope?: boolean; reload?: boolean; throwHe?: boolean; throwFlash?: boolean; switchSlot?: FpsWeaponSlot; quickSwitch?: boolean }) => void;
  pushFpsLookDelta: (dx: number, dy: number) => void;
  setFpsControlSettings: (settings: FpsControlSettings) => void;
  applyFpsRemoteEvent: (ev: FpsRealtimeMoveEvent | FpsRealtimeFireEvent | FpsRealtimeLeaveEvent) => void;
  mountMotorcycle: (bikeId: string) => void;
  boardJeepney: (dest: WorldZoneId | "cruise", summonToStopId?: WorldZoneId) => void;
  setJeepneyDestination: (dest: WorldZoneId | "cruise") => void;
  cycleJeepneyLivery: () => void;
  dismountVehicle: () => void;
  honkVehicle: () => void;
  setVehicleDriveMode: (mode: MotoDriveMode) => void;
  shiftVehicleGear: (delta: 1 | -1) => void;
  toggleVehicleShiftAssist: () => void;
  toggleVehicleFeature: () => void;
  toggleVehicleSignal: (dir: Exclude<MotoTurnSignal, "off">) => void;
  toggleVehicleHighBeam: () => void;
  toggleMotoMontage: () => void;
  nextMotoMontageShot: () => void;
  toggleMotoMontageMute: () => void;
  stopMotoMontage: () => void;
  getCanvasElement: () => HTMLCanvasElement | null;
  spawnCoffeeSteamBurst: () => void;
  triggerPondSplash: () => void;
  triggerNearbyInteract: () => void;
  zoomBy: (delta: number) => void;
  resetCamera: () => void;
  capturePostcard: (title: string) => void;
  getLiveBroadcastSnapshot: () => Omit<WorldMovePayload, "userId"> & { style: WorldAvatarStyle };
}

export interface World3DEngineState {
  members: readonly WorldMemberSnapshot[];
  desks: readonly WorldDeskSlot[];
  memberById: ReadonlyMap<string, WorldMemberSnapshot>;
  corkboardCount: number;
  unreadNotificationsCount: number;
  pendingReviewCount: number;
  isAdmin: boolean;
  isModalOpen: boolean;
  isBackgroundOccluded?: boolean;
  isOnboarding?: boolean;
  skyMood: WorldSkyMood;
  soundscape?: WorldSoundscape;
  cameraMode: WorldCameraMode;
  renderSettings: WorldRenderSettings;
  isDarkUi: boolean;
  selfStyle: WorldAvatarStyle;
  selfActivity?: WorldAvatarActivity | null;
  onFpsSample?: (fps: number) => void;
  onPerfSample?: (telemetry: WorldPerfTelemetry) => void;
  onReady?: () => void;
  onShopInteriorChange?: (info: WorldShopInteriorInfo | null) => void;
  onRequestExitShop?: () => void;
  onRequestPeerSync?: () => void;
  onStartGymMinigame?: (minigameId: GymMinigameId) => void;
  onStoreStationAction?: (action: StoreStationActionId, stationLabel: string) => void;
  onInteriorSeatChange?: (stationId: string | null) => void;
  onBroadcastMove: (payload: Omit<WorldMovePayload, "userId">) => void;
  onNearbyChange: (nearby: NearbyInteractable | null) => void;
  onInteract: (target: NearbyInteractable) => void;
  onSittingChange: (sitting: boolean) => void;
  onVehicleChange?: (vehicle: WorldVehicleHudState | null) => void;
  onMotoMontageChange?: (montage: WorldMotoMontageState | null) => void;
  onKartRaceChange?: (kart: KartRaceLiveFrame | null) => void;
  onFpsFrameChange?: (fps: FpsLiveFrame | null) => void;
  onFpsRealtimeSend?: (ev: FpsRealtimeMoveEvent | FpsRealtimeFireEvent | FpsRealtimeLeaveEvent) => void;
  onPlayerPosChange?: (pos: { x: number; y: number }) => void;
  onToggleFirstPerson?: () => void;
}

export interface World3DEngineInstance {
  handle: World3DHandle;
  updateState: (next: World3DEngineState) => void;
  destroy: () => void;
}

export interface StartThreeOfficeEngineOptions {
  three: typeof THREE;
  container: HTMLDivElement;
  labelsHost: HTMLDivElement;
  currentUser: WorldMemberSnapshot;
  initialSpawn: { x: number; y: number };
  remoteAvatarsRef: RefObject<Map<string, WorldAvatarState>>;
  initialState: World3DEngineState;
}

export interface OutdoorWalkTarget {
  waypoints: PathPoint2D[];
  index: number;
  goalX: number;
  goalY: number;
  repathed: boolean;
  thenInteract?: NearbyInteractable;
}

export interface InteriorWalkTarget {
  waypoints: PathPoint2D[];
  index: number;
  goalX: number;
  goalZ: number;
  repathed: boolean;
  thenStation?: ShopInteriorStation;
}

export interface ActiveShowcase {
  built: BuiltShowcaseProp;
  anim: WorldShowcaseAnim;
  startMs: number;
  durationMs: number;
}

export type ActiveVehicleState =
  | {
      kind: "motorcycle";
      bikeId: string;
      model: MotorcycleModelId;
      entry: RideableBikeEntry;
      drivetrain: MotorcycleDrivetrainState;
      humpState: VehicleHumpSuspensionState;
      prevSignalBlink: boolean;
      lastSkidMs: number;
    }
  | {
      kind: "jeepney";
      destinationId: WorldZoneId | "cruise" | null;
    };

export interface PointerDragState {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  dragged: boolean;
}

export interface EngineContext {
  readonly three: typeof THREE;
  readonly container: HTMLDivElement;
  readonly labelsHost: HTMLDivElement;
  readonly currentUser: WorldMemberSnapshot;
  readonly remoteAvatarsRef: RefObject<Map<string, WorldAvatarState>>;
  readonly reducedMotion: boolean;
  readonly isCompactDevice: boolean;
  readonly bootedPotato: boolean;
  readonly maxAniso: number;
  readonly defaultDist: number;
  arrivalStartMs: number;

  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly envCache: ReturnType<typeof createProceduralEnvCache>;
  readonly camera: THREE.PerspectiveCamera;
  readonly ambientLight: THREE.AmbientLight;
  readonly hemiLight: THREE.HemisphereLight;
  readonly sunLight: THREE.DirectionalLight;
  readonly rimLight: THREE.DirectionalLight;

  readonly outdoorRoot: THREE.Group;
  readonly outdoors: ReturnType<typeof buildThreeIslandOutdoors>;
  readonly room: ReturnType<typeof buildThreeOfficeRoom>;
  readonly desks3d: ReturnType<typeof buildThreeDesks>;
  readonly shops: ReturnType<typeof buildThreeTownShops>;
  readonly allHitProxies: THREE.Object3D[];
  readonly floorTargets: THREE.Object3D[];

  readonly rippleMat: THREE.MeshBasicMaterial;
  readonly rippleMesh: THREE.Mesh;
  readonly pathTrailDummy: THREE.Object3D;
  readonly pathTrailInst: THREE.InstancedMesh;
  readonly vfx: ReturnType<typeof createWorldVfxSystem>;
  readonly avatarKit: ReturnType<typeof createAvatarSharedKit>;
  readonly townNpcs: TownNpcsHandles;
  readonly avatarRigs: Map<string, ThreeAvatarRig>;
  readonly remoteBikeMeshes: Map<string, { model: MotorcycleModelId; built: BuiltMotorcycle }>;
  readonly selfAvatar: WorldAvatarState;

  readonly orbit: {
    yaw: number;
    targetYaw: number;
    pitch: number;
    targetPitch: number;
    distance: number;
    targetDistance: number;
    lookAt: THREE.Vector3;
  };
  readonly fpCam: {
    yaw: number;
    targetYaw: number;
    pitch: number;
    targetPitch: number;
  };

  readonly desiredTargetScratch: THREE.Vector3;
  readonly activeRigIdsScratch: Set<string>;
  readonly activeRemoteBikeIdsScratch: Set<string>;
  readonly labelAnchorsScratch: LabelAnchorData[];
  readonly sceneBgColor: THREE.Color;
  readonly sceneFog: THREE.Fog;

  readonly keys: Set<string>;
  readonly virtualMove: { x: number; y: number };
  readonly activePointers: Map<number, { x: number; y: number }>;
  readonly raycaster: THREE.Raycaster;
  readonly pointerNdc: THREE.Vector2;
  readonly projector: WorldLabelProjector;
  readonly interiorPlayer: {
    x: number;
    z: number;
    yaw: number;
    seatedStation: ShopInteriorStation | null;
  };

  state: World3DEngineState;
  hitboxGrid: ReturnType<typeof buildWorldHitboxGrid>;
  outdoorPathfinder: WorldPathfinder;
  interiorPathfinder: WorldPathfinder | null;
  viewW: number;
  viewH: number;

  activeInterior: BuiltShopInterior | null;
  interiorLoadToken: number;
  isDestroyed: boolean;
  interiorWalkTarget: InteriorWalkTarget | null;
  interiorExitLockedUntilMs: number;
  interiorExitTriggered: boolean;

  activeWorkoutStation: ShopInteriorStation | null;
  activeWorkoutPose: GymWorkoutLiveState | null;
  activeBoxingPose: BoxingLivePose | null;
  lastWorkoutImpactSeq: number;
  workoutLeftProp: THREE.Group | null;
  workoutRightProp: THREE.Group | null;

  activeBasketballArena: BuiltBasketballArena | null; activeBadmintonArena: BuiltBadmintonArena | null;
  activeBasketballPose: BasketballLivePose | null;
  activeFullCourtFrame: FullCourtLiveFrame | null;
  lastFullCourtShakeSeq: number;
  lastBasketballAnkleSeq: number;
  lastBasketballZoneSeq: number;
  lastBasketballDunkSeq: number;
  lastBasketballBlockSeq: number;
  lastBasketballStealSeq: number;
  basketballCameraShake: number;

  activeVehicle: ActiveVehicleState | null;
  lastVehicleHudMs: number;
  motoMontage: MotoMontageRuntimeState | null;
  readonly montageCamScratch: MotoMontageCameraOut;
  activeRacquetFrame: RacquetLiveFrame | null;
  racquetHandProp: THREE.Group | null;
  racquetHandSport: "badminton" | "pickleball" | null;
  racquetCameraShake: number;
  lastRacquetImpactSeq: number;
  lastRacquetWallSeq: number;
  prevRacquetJumpY: number;
  prevRacquetDashT: number;
  readonly racquetPoseScratch: RacquetAvatarPose;
  readonly selfPoseScratch: AvatarPoseOptions;
  readonly selfVehiclePoseScratch: NonNullable<AvatarPoseOptions["vehiclePose"]>;
  readonly deskPoseScratch: AvatarPoseOptions;
  activeKartArena: BuiltKartGpArena | null;
  activeKartConfig: KartRaceConfig;
  activeKartRace: KartRaceState | null;
  activeKartFrame: KartRaceLiveFrame | null;
  lastKartHudMs: number;
  kartTouch: { throttle: number; brake: number; drift: number; steer: number; useItem: boolean; useAbility?: boolean };
  readonly fps: FpsEngineRuntime;
  wasPickleballGlam: boolean;

  activeStoreVisual: StoreLiveVisualState | null;
  storeCarryMesh: THREE.Group | null;
  storeCarryKey: string;
  tableFoodGroup: THREE.Group | null;
  tableFoodKey: string;
  storeActionStartMs: number;
  lastStoreActionSeq: number;

  keeperChatText: string | null;
  keeperChatExpiresAt: number;
  savedOutdoorOrbit: { yaw: number; pitch: number; distance: number } | null;

  rippleAge: number;
  lastTrailSyncDist: number;
  selfGroundY: number;
  selfLandingSquash: number;
  prevPlayerYaw: number;
  lastReportedPosX: number;
  lastReportedPosY: number;
  lastReportedPosMs: number;

  arrivalEndMs: number;
  notifiedReady: boolean;
  wasFirstPerson: boolean;
  currentSky: ReturnType<typeof getSkyPalette>;
  baseSkyTarget: ReturnType<typeof getSkyPalette>;
  skyTransition: {
    from: ReturnType<typeof getSkyPalette>;
    to: ReturnType<typeof getSkyPalette>;
    t: number;
  } | null;
  lastWeatherSkyWetness: number;
  drsState: DrsState;
  activeQuality: WorldGraphicsQuality;

  pinchStartDist: number;
  pinchStartZoom: number;
  walkTarget: OutdoorWalkTarget | null;
  walkStuckSec: number;
  currentNearby: NearbyInteractable | null;
  lastNearbyKey: string;
  hoveredDeskId: string | null;
  lastHoverRaycastMs: number;
  steamAcc: number;
  sprintDustAcc: number;
  activeShowcase: ActiveShowcase | null;
  activeDeskShowcase: {
    memberId: string;
    preset: DeskShowcasePreset;
    yawOffset: number;
    pitchOffset: number;
  } | null;
  readonly deskShowcaseCamScratch: DeskShowcaseCameraOut;
  dragState: PointerDragState | null;

  isViewportVisible: boolean;
  rafId: number;
  pendingQualityRafId: number;
  prevMs: number;
  lastClockSyncMs: number;
  frameCounter: number;
  fpsFrameCount: number;
  fpsWindowStartMs: number;
  lastRenderMs: number;
  lastRawRafMs: number;
  measuredRawHz: number;
  rawTickSamples: number;
  rawTickSumMs: number;
  rawMinTickMs: number;

  // Per-frame scratch scalars shared between avatar pass & camera pass (zero allocs)
  framePlayerX: number;
  framePlayerZ: number;
  frameGroundY: number;
  frameShowcaseSec: number;
  lastShadowAnchorX: number;
  lastShadowAnchorZ: number;
  lastShadowBakeMs: number;
  lastStepCount: number;
  lastSpatialAudioMs: number;
  vehicleBumpShake: number;
  virtualThrottle: number;
  virtualBrake: number;
  virtualDrift: number;
  virtualSteer: number;
  virtualBomba: number;
}
