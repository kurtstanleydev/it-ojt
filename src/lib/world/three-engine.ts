import type * as THREE from "three";
import { GYM_MINIGAME_SPECS } from "@/lib/world/gym-minigames";
import {
  WorldLabelProjector,
  type LabelAnchorData,
} from "@/lib/world/label-projector";
import {
  AVATAR_RADIUS,
  BASKETBALL_HOOP_POS,
  buildWorldHitboxGrid,
  CAMPFIRE_SEAT,
  CAMPFIRE_UNSEAT,
  findNearestInteractable,
  getGroundElevation,
  getMemberAccentColor,
  isOnInteriorExitMat,
  OFFICE_FLOOR_Y,
  OUTDOOR_WORLD_BOUNDS,
  resolveAvatarMovement,
  resolveInteriorMovement,
  SHOP_INTERIOR_BOUNDS,
  SPRINT_MULTIPLIER,
  STUDIO_LOUNGE_SEAT,
  STUDIO_LOUNGE_UNSEAT,
  toInteriorWorldBounds,
  WALK_SPEED,
  WALL_THICKNESS,
  WALL_TOP,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  WORLD_ZONES,
  type NearbyInteractable,
} from "@/lib/world/layout";
import { WorldPathfinder, type PathPoint2D } from "@/lib/world/pathfinding";
import { playJumpBoing } from "@/lib/world/sfx";
import { getManilaClockParts, getSkyPalette } from "@/lib/world/sky";
import {
  createAvatarSharedKit,
  createThreeAvatarRig,
  type ThreeAvatarRig,
} from "@/lib/world/three-avatar";
import { buildThreeDesks } from "@/lib/world/three-desks";
import {
  createProceduralEnvCache,
  getRimLightParams,
} from "@/lib/world/three-graphics";
import { buildThreeIslandOutdoors } from "@/lib/world/three-outdoors";
import {
  buildThreeOfficeRoom,
  from3dX,
  from3dZ,
  SCALE_3D,
  to3dX,
  to3dZ,
} from "@/lib/world/three-room";
import {
  loadShopInterior,
  preloadShopInterior,
  type BuiltShopInterior,
  type ShopInteriorStation,
} from "@/lib/world/three-shop-interiors";
import {
  buildShowcaseProp,
  type BuiltShowcaseProp,
} from "@/lib/world/three-showcase-props";
import { buildThreeTownShops } from "@/lib/world/three-town-shops";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import { createWorldVfxSystem } from "@/lib/world/three-vfx";
import type {
  GymMinigameId,
  GymWorkoutLiveState,
  StoreCarryKind,
  StoreLiveVisualState,
  StoreStationActionId,
  WorldAvatarState,
  WorldAvatarStyle,
  WorldCameraMode,
  WorldDeskSlot,
  WorldEmoteId,
  WorldGraphicsQuality,
  WorldMemberSnapshot,
  WorldRenderSettings,
  WorldShopInteriorInfo,
  WorldShopZoneId,
  WorldShowcaseAnim,
  WorldShowcasePropId,
  WorldSkyMood,
} from "@/lib/world/types";

export interface World3DHandle {
  say: (text: string) => void;
  setKeeperSpeech: (text: string) => void;
  emote: (emote: WorldEmoteId) => void;
  playItemShowcase: (prop: WorldShowcasePropId, anim: WorldShowcaseAnim) => void;
  preloadShop: (shopId: WorldShopZoneId) => void;
  enterShop: (shopId: WorldShopZoneId) => Promise<void>;
  exitShop: () => void;
  walkToInteriorStation: (stationId: string) => void;
  setGymWorkoutPose: (pose: GymWorkoutLiveState | null) => void;
  finishGymWorkout: () => void;
  setStoreVisual: (visual: StoreLiveVisualState | null) => void;
  jump: () => void;
  setVirtualMove: (dx: number, dy: number) => void;
  toggleSitAtMyDesk: () => void;
  sitOnLounge: () => void;
  sitAtCampfire: () => void;
  focusMemberDesk: (memberId: string) => void;
  walkToZone: (zoneId: string) => void;
  walkToPoint: (wx: number, wy: number) => void;
  teleportToZone: (zoneId: string) => void;
  shootBasketball: () => { made: boolean; points: 2 | 3; streak: number };
  spawnCoffeeSteamBurst: () => void;
  triggerPondSplash: () => void;
  triggerNearbyInteract: () => void;
  zoomBy: (delta: number) => void;
  resetCamera: () => void;
  capturePostcard: (title: string) => void;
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
  skyMood: WorldSkyMood;
  cameraMode: WorldCameraMode;
  renderSettings: WorldRenderSettings;
  isDarkUi: boolean;
  selfStyle: WorldAvatarStyle;
  onFpsSample?: (fps: number) => void;
  onReady?: () => void;
  onShopInteriorChange?: (info: WorldShopInteriorInfo | null) => void;
  onRequestExitShop?: () => void;
  onStartGymMinigame?: (minigameId: GymMinigameId) => void;
  onStoreStationAction?: (action: StoreStationActionId, stationLabel: string) => void;
  onInteriorSeatChange?: (stationId: string | null) => void;
  onBroadcastMove: (payload: {
    x: number;
    y: number;
    facing: WorldAvatarState["facing"];
    sittingAtDeskUserId: string | null;
    sittingSpot: "lounge" | "campfire" | null;
  }) => void;
  onNearbyChange: (nearby: NearbyInteractable | null) => void;
  onInteract: (target: NearbyInteractable) => void;
  onSittingChange: (sitting: boolean) => void;
  onPlayerPosChange?: (pos: { x: number; y: number }) => void;
}

export interface World3DEngineInstance {
  handle: World3DHandle;
  updateState: (next: World3DEngineState) => void;
  destroy: () => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function startThreeOfficeEngine(options: {
  three: typeof THREE;
  container: HTMLDivElement;
  labelsHost: HTMLDivElement;
  currentUser: WorldMemberSnapshot;
  initialSpawn: { x: number; y: number };
  remoteAvatarsRef: React.RefObject<Map<string, WorldAvatarState>>;
  initialState: World3DEngineState;
}): World3DEngineInstance {
  const {
    three,
    container,
    labelsHost,
    currentUser,
    initialSpawn,
    remoteAvatarsRef,
  } = options;
  let state = options.initialState;
  let hitboxGrid = buildWorldHitboxGrid(state.desks);
  let outdoorPathfinder = new WorldPathfinder(
    hitboxGrid,
    OUTDOOR_WORLD_BOUNDS,
    20,
    AVATAR_RADIUS,
  );
  let interiorPathfinder: WorldPathfinder | null = null;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const isCompactDevice =
    window.innerWidth < 768 ||
    window.matchMedia("(pointer: coarse)").matches;

  const initQuality = state.renderSettings.quality;
  const initDpr = window.devicePixelRatio || 1;
  const initPixelRatio =
    initQuality === "eco"
      ? 0.75
      : initQuality === "high"
        ? Math.min(Math.max(initDpr, 1.25), 1.5)
        : Math.min(initDpr, 1.0);

  // 1. High-Throughput WebGL Renderer (baked static shadows + exact initial quality -> zero throwaway shadow map!)
  const renderer = new three.WebGLRenderer({
    antialias: !isCompactDevice || initDpr <= 1.5,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(initPixelRatio);
  renderer.shadowMap.enabled = initQuality !== "eco";
  renderer.shadowMap.type = three.PCFSoftShadowMap;
  // Static shadow baking: buildings/trees/desks cast crisp soft shadows with 0% per-frame shadow pass!
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = three.ACESFilmicToneMapping;
  renderer.domElement.className = "block h-full w-full touch-none";
  container.appendChild(renderer.domElement);

  const maxAniso = Math.min(
    isCompactDevice ? 4 : 8,
    renderer.capabilities.getMaxAnisotropy(),
  );

  const scene = new three.Scene();
  const envCache = createProceduralEnvCache(three, renderer, scene);
  let viewW = Math.max(280, container.clientWidth);
  let viewH = Math.max(240, container.clientHeight);
  renderer.setSize(viewW, viewH, false);

  // Near=0.8 (4x depth buffer precision vs 0.2 -> completely eliminates Z-fighting!)
  const camera = new three.PerspectiveCamera(42, viewW / viewH, 0.8, 195);

  // 2. Cozy Luminous ACNH Lighting Rig + Opposite Rim/Fill Light for Crisp 3D Separation
  const ambientLight = new three.AmbientLight("#FFFDF7", 0.42);
  scene.add(ambientLight);

  const hemiLight = new three.HemisphereLight("#DFF4FF", "#8DB87C", 1.15);
  scene.add(hemiLight);

  const sunLight = new three.DirectionalLight("#FFF9E6", 1.75);
  sunLight.castShadow = initQuality !== "eco";
  const shadowRes = initQuality === "high" ? 2048 : 1024;
  sunLight.shadow.mapSize.set(shadowRes, shadowRes);
  sunLight.shadow.radius = 2.4;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 96;
  sunLight.shadow.camera.left = -38;
  sunLight.shadow.camera.right = 38;
  sunLight.shadow.camera.top = 30;
  sunLight.shadow.camera.bottom = -30;
  sunLight.shadow.bias = -0.0012;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight);

  const rimLight = new three.DirectionalLight("#B8E6FF", 0.54);
  rimLight.position.set(-14, 12, 16);
  scene.add(rimLight);

  // 3. Build Instanced Outdoors, Cottage Interior, Shared Desks & 4 Animal Crossing Shops inside outdoorRoot!
  const outdoorRoot = new three.Group();
  scene.add(outdoorRoot);
  const outdoors = buildThreeIslandOutdoors(three, outdoorRoot, isCompactDevice, maxAniso);
  const room = buildThreeOfficeRoom(three, outdoorRoot, state.members, state.isDarkUi, maxAniso);
  const desks3d = buildThreeDesks(three, outdoorRoot, state.desks, state.memberById);
  const shops = buildThreeTownShops(three, outdoorRoot, maxAniso);
  room.syncCorkCount(state.corkboardCount);
  room.reviewBeacon.visible = state.isAdmin && state.pendingReviewCount > 0;
  outdoors.setMailboxUnread(state.unreadNotificationsCount > 0);

  // Lightweight flat hit-proxy list (~22 simple invisible boxes -> 50x faster raycasting!)
  const allHitProxies: THREE.Object3D[] = [
    ...desks3d.interactables,
    ...room.interactables,
    ...outdoors.interactables,
    ...shops.interactables,
  ];

  // Walkable floor surfaces (just 4 clean meshes!)
  const floorTargets: THREE.Object3D[] = [];
  outdoorRoot.traverse((obj) => {
    if (obj.userData.isFloor) floorTargets.push(obj);
  });

  // Animal Crossing Walkable Shop Interior State (lazy code-split & built on enter, 0 idle GPU/RAM!)
  let activeInterior: BuiltShopInterior | null = null;
  let interiorLoadToken = 0;
  let isDestroyed = false;
  const interiorPlayer: {
    x: number;
    z: number;
    yaw: number;
    seatedStation: ShopInteriorStation | null;
  } = {
    x: 0,
    z: SHOP_INTERIOR_BOUNDS.spawnZ,
    yaw: Math.PI,
    seatedStation: null,
  };
  let interiorWalkTarget: {
    waypoints: PathPoint2D[];
    index: number;
    goalX: number;
    goalZ: number;
    repathed: boolean;
    thenStation?: ShopInteriorStation;
  } | null = null;
  let interiorExitLockedUntilMs = 0;
  let interiorExitTriggered = false;
  let activeWorkoutStation: ShopInteriorStation | null = null;
  let activeWorkoutPose: GymWorkoutLiveState | null = null;
  let lastWorkoutImpactSeq = 0;
  let workoutLeftProp: THREE.Group | null = null;
  let workoutRightProp: THREE.Group | null = null;
  let activeStoreVisual: StoreLiveVisualState | null = null;
  let storeCarryMesh: THREE.Group | null = null;
  let storeCarryKey = "";
  let tableFoodGroup: THREE.Group | null = null;
  let tableFoodKey = "";
  let storeActionStartMs = 0;
  let lastStoreActionSeq = 0;
  let keeperChatText: string | null = null;
  let keeperChatExpiresAt = 0;
  let savedOutdoorOrbit: { yaw: number; pitch: number; distance: number } | null = null;

  // Expanding floor tap target ring
  const rippleMat = new three.MeshBasicMaterial({
    color: "#FACC15",
    transparent: true,
    opacity: 0,
    side: three.DoubleSide,
    depthWrite: false,
  });
  const rippleMesh = new three.Mesh(
    new three.RingGeometry(0.18, 0.32, 20),
    rippleMat,
  );
  rippleMesh.rotation.x = -Math.PI / 2;
  rippleMesh.position.y = 0.04;
  rippleMesh.visible = false;
  scene.add(rippleMesh);
  let rippleAge = 1;

  // Lightweight 1-draw-call dotted ground path preview (hidden when idle; zero per-frame allocs!)
  const MAX_TRAIL_PIPS = 28;
  const pathTrailDummy = new three.Object3D();
  const pathTrailInst = new three.InstancedMesh(
    new three.CircleGeometry(0.11, 10),
    new three.MeshBasicMaterial({
      color: "#FEF08A",
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    MAX_TRAIL_PIPS,
  );
  pathTrailInst.visible = false;
  pathTrailInst.frustumCulled = false;
  scene.add(pathTrailInst);
  let lastTrailSyncDist = 0;

  function clearPathTrail() {
    pathTrailInst.visible = false;
    pathTrailInst.count = 0;
  }

  function syncOutdoorPathTrail(fromX: number, fromY: number, waypoints: readonly PathPoint2D[], startIdx: number) {
    if (startIdx >= waypoints.length) {
      clearPathTrail();
      return;
    }
    const spacing = 48; // ~1.2m between trail pips outdoors
    let pipCount = 0;
    let carry = spacing * 0.65;
    let prevX = fromX;
    let prevY = fromY;

    for (let i = startIdx; i < waypoints.length && pipCount < MAX_TRAIL_PIPS; i += 1) {
      const wp = waypoints[i]!;
      const dx = wp.x - prevX;
      const dy = wp.y - prevY;
      const segLen = Math.hypot(dx, dy);
      if (segLen > 1) {
        let d = carry;
        while (d < segLen - 12 && pipCount < MAX_TRAIL_PIPS) {
          const t = d / segLen;
          const px = prevX + dx * t;
          const py = prevY + dy * t;
          pathTrailDummy.position.set(to3dX(px), getGroundElevation(px, py) + 0.036, to3dZ(py));
          pathTrailDummy.rotation.set(-Math.PI / 2, 0, 0);
          pathTrailDummy.scale.setScalar(1);
          pathTrailDummy.updateMatrix();
          pathTrailInst.setMatrixAt(pipCount, pathTrailDummy.matrix);
          pipCount += 1;
          d += spacing;
        }
        carry = Math.max(0, d - segLen);
      }
      prevX = wp.x;
      prevY = wp.y;
    }
    pathTrailInst.count = pipCount;
    pathTrailInst.visible = pipCount > 0;
    if (pipCount > 0) pathTrailInst.instanceMatrix.needsUpdate = true;
  }

  function syncInteriorPathTrail(fromX: number, fromZ: number, waypoints: readonly PathPoint2D[], startIdx: number) {
    if (startIdx >= waypoints.length) {
      clearPathTrail();
      return;
    }
    const spacing = 0.95;
    let pipCount = 0;
    let carry = spacing * 0.6;
    let prevX = fromX;
    let prevZ = fromZ;

    for (let i = startIdx; i < waypoints.length && pipCount < MAX_TRAIL_PIPS; i += 1) {
      const wp = waypoints[i]!;
      const dx = wp.x - prevX;
      const dz = wp.y - prevZ;
      const segLen = Math.hypot(dx, dz);
      if (segLen > 0.05) {
        let d = carry;
        while (d < segLen - 0.28 && pipCount < MAX_TRAIL_PIPS) {
          const t = d / segLen;
          pathTrailDummy.position.set(prevX + dx * t, 0.036, prevZ + dz * t);
          pathTrailDummy.rotation.set(-Math.PI / 2, 0, 0);
          pathTrailDummy.scale.setScalar(0.82);
          pathTrailDummy.updateMatrix();
          pathTrailInst.setMatrixAt(pipCount, pathTrailDummy.matrix);
          pipCount += 1;
          d += spacing;
        }
        carry = Math.max(0, d - segLen);
      }
      prevX = wp.x;
      prevZ = wp.y;
    }
    pathTrailInst.count = pipCount;
    pathTrailInst.visible = pipCount > 0;
    if (pipCount > 0) pathTrailInst.instanceMatrix.needsUpdate = true;
  }

  // Zero-Allocation Instanced 3D Particle & Shockwave VFX System (dust, emotes, landing rings!)
  const vfx = createWorldVfxSystem(three, scene);

  function spawnDust3d(x3: number, baseY: number, z3: number, count = 3) {
    if (reducedMotion) return;
    vfx.spawnDust(x3, baseY, z3, count);
  }

  function spawnDust(wx: number, wy: number, count = 3) {
    spawnDust3d(to3dX(wx), getGroundElevation(wx, wy) + 0.06, to3dZ(wy), count);
  }

  // 4. Shared Geometry Kit + Articulated Animal Crossing Villager Rigs
  const avatarKit = createAvatarSharedKit(three);
  const avatarRigs = new Map<string, ThreeAvatarRig>();
  function getOrCreateRig(
    userId: string,
    style: WorldAvatarStyle,
  ): ThreeAvatarRig {
    const existing = avatarRigs.get(userId);
    if (existing) {
      existing.applyStyle(style);
      return existing;
    }
    const rig = createThreeAvatarRig(three, avatarKit, style);
    scene.add(rig.root);
    avatarRigs.set(userId, rig);
    return rig;
  }

  const selfAvatar: WorldAvatarState = {
    userId: currentUser.id,
    fullName: currentUser.fullName,
    firstName: currentUser.firstName,
    avatarUrl: currentUser.avatarUrl,
    x: initialSpawn.x,
    y: initialSpawn.y,
    targetX: initialSpawn.x,
    targetY: initialSpawn.y,
    facing: "down",
    yaw: 0,
    jumpY: 0,
    jumpVy: 0,
    sittingAtDeskUserId: null,
    sittingSpot: null,
    chatText: null,
    chatExpiresAt: 0,
    emote: null,
    emoteExpiresAt: 0,
    isMoving: false,
    isSprinting: false,
    walkPhase: 0,
    style: state.selfStyle,
  };
  getOrCreateRig(currentUser.id, state.selfStyle);
  let selfGroundY = getGroundElevation(selfAvatar.x, selfAvatar.y);
  let selfLandingSquash = 0;
  let prevPlayerYaw = 0;
  let lastReportedPosX = selfAvatar.x;
  let lastReportedPosY = selfAvatar.y;
  let lastReportedPosMs = 0;

  // 5. Damped 3D Camera (Defaults directly onto player in cozy Follow mode + cute arrival swoop!)
  const defaultDist = isCompactDevice ? 14.5 : 17.5;
  const orbit = {
    yaw: 0.22,
    targetYaw: 0.22,
    pitch: 0.66,
    targetPitch: 0.66,
    distance: defaultDist,
    targetDistance: defaultDist,
    lookAt: new three.Vector3(
      to3dX(selfAvatar.x),
      selfGroundY + 1.05,
      to3dZ(selfAvatar.y),
    ),
  };
  // Silky aerial arrival swoop when entering /world!
  let arrivalEndMs = reducedMotion ? 0 : performance.now() + 1650;
  const arrivalStartMs = performance.now();
  let notifiedReady = false;
  if (!reducedMotion) {
    orbit.distance = 44;
    orbit.pitch = 1.08;
    orbit.yaw = -0.35;
    selfAvatar.emote = "wave";
    selfAvatar.emoteExpiresAt = Date.now() + 2600;
  }
  // First-Person View (FPV) 360° camera angles
  const fpCam = {
    yaw: 0,
    targetYaw: 0,
    pitch: -0.05,
    targetPitch: -0.05,
  };
  let wasFirstPerson = state.cameraMode === "first-person";
  const desiredTargetScratch = new three.Vector3();
  const activeRigIdsScratch = new Set<string>();
  const labelAnchorsScratch: LabelAnchorData[] = [];

  let currentSky = getSkyPalette(state.skyMood);
  const sceneBgColor = new three.Color(currentSky.sceneBg);
  const sceneFog = new three.Fog(currentSky.fogColor, 62, 152);
  scene.background = sceneBgColor;
  scene.fog = sceneFog;

  let activeQuality: WorldGraphicsQuality = state.renderSettings.quality;
  function applyRenderQuality(quality: WorldGraphicsQuality, isBoot = false) {
    activeQuality = quality;
    const dpr = window.devicePixelRatio || 1;
    const targetRatio =
      quality === "eco"
        ? 0.75
        : quality === "high"
          ? Math.min(Math.max(dpr, 1.25), 1.5)
          : Math.min(dpr, 1.0);
    if (!isBoot) {
      renderer.setPixelRatio(targetRatio);
      renderer.setSize(viewW, viewH, false);
    }

    const prevShadows = renderer.shadowMap.enabled;
    const castShadows = quality !== "eco";
    sunLight.castShadow = castShadows;
    renderer.shadowMap.enabled = castShadows;

    if (castShadows) {
      const targetShadowSize = quality === "high" ? 2048 : 1024;
      if (sunLight.shadow.mapSize.width !== targetShadowSize) {
        sunLight.shadow.mapSize.set(targetShadowSize, targetShadowSize);
        if (sunLight.shadow.map) {
          sunLight.shadow.map.dispose();
          sunLight.shadow.map = null;
        }
      }
      renderer.shadowMap.needsUpdate = true;
    }

    const targetAniso =
      quality === "eco" ? 2 : quality === "high" ? maxAniso : Math.min(4, maxAniso);
    const shadowsChanged = !isBoot && prevShadows !== castShadows;
    if (!isBoot || quality === "eco" || quality === "high") {
      const seenMats = new Set<THREE.Material>();
      const seenTexs = new Set<THREE.Texture>();
      scene.traverse((obj) => {
        if (obj instanceof three.Mesh) {
          const list = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of list) {
            if (seenMats.has(m)) continue;
            seenMats.add(m);
            if (shadowsChanged) m.needsUpdate = true;
            if ("map" in m && m.map instanceof three.Texture && m.map.generateMipmaps) {
              if (!seenTexs.has(m.map)) {
                seenTexs.add(m.map);
                if (m.map.anisotropy !== targetAniso) {
                  m.map.anisotropy = targetAniso;
                  m.map.needsUpdate = true;
                }
              }
            }
          }
        }
      });
    }

    sceneFog.near = quality === "eco" ? 48 : quality === "high" ? 74 : 62;
    sceneFog.far = quality === "eco" ? 118 : quality === "high" ? 175 : 152;
    const showBalancedDetails = quality !== "eco";
    const showHighDetails = quality === "high";
    room.balancedDetailGroup.visible = showBalancedDetails;
    room.highDetailGroup.visible = showHighDetails;
    desks3d.balancedDetailGroup.visible = showBalancedDetails;
    desks3d.highDetailGroup.visible = showHighDetails;
    shops.balancedDetailGroup.visible = showBalancedDetails;
    shops.highDetailGroup.visible = showHighDetails;
    outdoors.setQuality(quality);
    activeInterior?.setQuality(quality);
  }
  applyRenderQuality(state.renderSettings.quality, true);

  function applyInteriorLighting(interior: BuiltShopInterior) {
    sceneBgColor.set(interior.sceneBg);
    sceneFog.color.set(interior.fogColor);
    const highBoost = activeQuality === "high" ? 0.06 : 0;
    renderer.toneMappingExposure = 1.04 + highBoost;
    ambientLight.color.set(interior.ambientHex);
    ambientLight.intensity = interior.ambientIntensity;
    hemiLight.color.set(interior.hemiSkyHex);
    hemiLight.groundColor.set(interior.hemiGroundHex);
    hemiLight.intensity = interior.hemiIntensity + (activeQuality === "high" ? 0.1 : 0);
    sunLight.color.set("#FFFDF7");
    sunLight.intensity = interior.sunIntensity;
    sunLight.position.set(6, 16, 10);
    rimLight.color.set("#FFE8C8");
    rimLight.intensity = activeQuality === "eco" ? 0.25 : 0.46;
    rimLight.position.set(-8, 10, -8);
    envCache.applyInterior(interior.hemiSkyHex, interior.hemiGroundHex, activeQuality !== "eco");
    // Tighten shadow frustum dynamically to match shop interior room dimensions!
    const span = interior.cameraConfig.shadowSpan;
    sunLight.shadow.camera.left = -span;
    sunLight.shadow.camera.right = span;
    sunLight.shadow.camera.top = span;
    sunLight.shadow.camera.bottom = -span;
    sunLight.shadow.camera.far = interior.cameraConfig.shadowFar;
    sunLight.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  }

  function clearWorkoutHandProps() {
    const rig = avatarRigs.get(currentUser.id);
    if (workoutLeftProp) {
      if (rig) rig.leftHandMount.remove(workoutLeftProp);
      disposeObject3DTree(three, workoutLeftProp);
      workoutLeftProp = null;
    }
    if (workoutRightProp) {
      if (rig) rig.rightHandMount.remove(workoutRightProp);
      disposeObject3DTree(three, workoutRightProp);
      workoutRightProp = null;
    }
  }

  function clearStoreCarryProp() {
    const rig = avatarRigs.get(currentUser.id);
    if (storeCarryMesh) {
      if (rig) rig.rightHandMount.remove(storeCarryMesh);
      disposeObject3DTree(three, storeCarryMesh);
      storeCarryMesh = null;
      storeCarryKey = "";
    }
  }

  function clearTableFoodProps() {
    if (tableFoodGroup) {
      tableFoodGroup.parent?.remove(tableFoodGroup);
      disposeObject3DTree(three, tableFoodGroup);
      tableFoodGroup = null;
      tableFoodKey = "";
    }
  }

  function syncStoreCarryProp(kind: StoreCarryKind | null, count: number) {
    const nextKey = kind ? `${kind}:${Math.min(4, count)}` : "";
    if (nextKey === storeCarryKey) return;
    clearStoreCarryProp();
    if (!kind) return;
    const rig = getOrCreateRig(currentUser.id, state.selfStyle);
    const g = new three.Group();
    if (kind === "jabili-tray" || kind === "jabili-empty-tray") {
      g.rotation.x = Math.PI * 0.5;
      g.position.set(-0.319, -0.16, 0.04);
      const redM = new three.MeshLambertMaterial({ color: "#E11D2E" });
      const whiteM = new three.MeshLambertMaterial({ color: "#FFFFFF" });
      const goldM = new three.MeshLambertMaterial({ color: "#D97706" });
      const yellowM = new three.MeshLambertMaterial({ color: "#FACC15" });
      const tray = new three.Mesh(new three.BoxGeometry(0.56, 0.035, 0.42), redM);
      g.add(tray);
      if (kind === "jabili-tray") {
        const bucket = new three.Mesh(new three.CylinderGeometry(0.11, 0.085, 0.19, 10), whiteM);
        bucket.position.set(-0.11, 0.11, 0);
        g.add(bucket);
        const bBand = new three.Mesh(new three.CylinderGeometry(0.112, 0.095, 0.07, 10), redM);
        bBand.position.set(-0.11, 0.12, 0);
        g.add(bBand);
        const chkn = new three.Mesh(new three.SphereGeometry(0.08, 8, 6), goldM);
        chkn.position.set(-0.11, 0.22, 0);
        g.add(chkn);
        if (count >= 2) {
          const spag = new three.Mesh(new three.CylinderGeometry(0.1, 0.07, 0.08, 10), yellowM);
          spag.position.set(0.12, 0.06, 0.05);
          g.add(spag);
        }
        const drink = new three.Mesh(new three.CylinderGeometry(0.055, 0.042, 0.18, 10), redM);
        drink.position.set(0.14, 0.11, -0.1);
        g.add(drink);
      } else {
        const paper = new three.Mesh(new three.BoxGeometry(0.36, 0.015, 0.26), whiteM);
        paper.position.y = 0.025;
        g.add(paper);
        const cup = new three.Mesh(new three.CylinderGeometry(0.05, 0.04, 0.14, 8), yellowM);
        cup.rotation.z = Math.PI * 0.46;
        cup.position.set(0.08, 0.07, 0);
        g.add(cup);
      }
    } else if (kind === "starsbak-tray" || kind === "starsbak-empty-tray") {
      g.rotation.x = Math.PI * 0.5;
      g.position.set(-0.319, -0.16, 0.04);
      const walnutM = new three.MeshLambertMaterial({ color: "#6B442A" });
      const greenM = new three.MeshLambertMaterial({ color: "#00704A" });
      const creamM = new three.MeshLambertMaterial({ color: "#F8FAFC" });
      const pastryM = new three.MeshLambertMaterial({ color: "#D97706" });
      const tray = new three.Mesh(new three.BoxGeometry(0.54, 0.032, 0.38), walnutM);
      g.add(tray);
      if (kind === "starsbak-tray") {
        const cup = new three.Mesh(new three.CylinderGeometry(0.062, 0.048, 0.2, 10), creamM);
        cup.position.set(-0.11, 0.11, 0);
        g.add(cup);
        const sleeve = new three.Mesh(new three.CylinderGeometry(0.064, 0.056, 0.07, 10), greenM);
        sleeve.position.set(-0.11, 0.11, 0);
        g.add(sleeve);
        if (count >= 2) {
          const pastry = new three.Mesh(new three.SphereGeometry(0.085, 8, 6), pastryM);
          pastry.scale.set(1.2, 0.62, 0.9);
          pastry.position.set(0.12, 0.065, 0.02);
          g.add(pastry);
        }
      } else {
        const napkin = new three.Mesh(new three.BoxGeometry(0.24, 0.014, 0.2), creamM);
        napkin.position.y = 0.024;
        g.add(napkin);
        const cup = new three.Mesh(new three.CylinderGeometry(0.052, 0.04, 0.16, 8), greenM);
        cup.rotation.z = Math.PI * 0.45;
        cup.position.set(0.08, 0.065, 0);
        g.add(cup);
      }
    } else if (kind === "sev-basket") {
      g.position.set(0, -0.16, 0.04);
      const greenM = new three.MeshLambertMaterial({ color: "#008163" });
      const orangeM = new three.MeshLambertMaterial({ color: "#F97316" });
      const body = new three.Mesh(new three.BoxGeometry(0.32, 0.2, 0.24), greenM);
      body.position.y = -0.04;
      g.add(body);
      const rim = new three.Mesh(new three.BoxGeometry(0.34, 0.03, 0.26), orangeM);
      rim.position.y = 0.06;
      g.add(rim);
      const handle = new three.Mesh(
        new three.TorusGeometry(0.11, 0.014, 6, 12, Math.PI),
        new three.MeshLambertMaterial({ color: "#E2E8F0" }),
      );
      handle.position.y = 0.06;
      g.add(handle);
      const boxColors = ["#EF4444", "#38BDF8", "#FACC15", "#F97316"];
      const boxGeo = new three.BoxGeometry(0.09, 0.11, 0.09);
      for (let i = 0; i < Math.min(4, count); i += 1) {
        const b = new three.Mesh(boxGeo, new three.MeshLambertMaterial({ color: boxColors[i]! }));
        b.position.set(-0.07 + (i % 2) * 0.14, 0.06, i < 2 ? -0.04 : 0.05);
        g.add(b);
      }
    } else {
      g.position.set(0, -0.17, 0.04);
      const whiteM = new three.MeshLambertMaterial({ color: "#FFFFFF" });
      const greenM = new three.MeshLambertMaterial({ color: "#008163" });
      const bag = new three.Mesh(new three.BoxGeometry(0.24, 0.26, 0.16), whiteM);
      bag.position.y = -0.05;
      g.add(bag);
      const stripe = new three.Mesh(new three.BoxGeometry(0.246, 0.06, 0.166), greenM);
      stripe.position.y = -0.02;
      g.add(stripe);
      if (count > 0) {
        const cup = new three.Mesh(
          new three.CylinderGeometry(0.05, 0.04, 0.14, 8),
          new three.MeshLambertMaterial({ color: "#38BDF8" }),
        );
        cup.position.set(0.04, 0.1, 0);
        g.add(cup);
      }
    }
    storeCarryMesh = g;
    storeCarryKey = nextKey;
    rig.rightHandMount.add(storeCarryMesh);
  }

  function syncTableFoodProps(
    station: ShopInteriorStation | null,
    items: readonly WorldShowcasePropId[],
    hasEmptyTray: boolean,
    hasLaptop = false,
  ) {
    if (
      !activeInterior ||
      !station ||
      station.tableX === undefined ||
      station.tableY === undefined ||
      station.tableZ === undefined ||
      (items.length === 0 && !hasEmptyTray && !hasLaptop)
    ) {
      clearTableFoodProps();
      return;
    }
    const nextKey = `${station.id}:${items.slice(0, 3).join(",")}:${hasEmptyTray ? 1 : 0}:${hasLaptop ? 1 : 0}`;
    if (nextKey === tableFoodKey) return;
    clearTableFoodProps();

    const g = new three.Group();
    g.position.set(station.tableX, station.tableY, station.tableZ);
    g.rotation.y = station.seatYaw ?? 0;

    if (items.length > 0 || hasEmptyTray) {
      const matColor =
        activeInterior.shopId === "jabili"
          ? "#E11D2E"
          : activeInterior.shopId === "starsbak"
            ? "#6B442A"
            : "#008163";
      const trayOffsetX = hasLaptop ? 0.24 : 0;
      const tray = new three.Mesh(
        new three.BoxGeometry(hasLaptop ? 0.48 : 0.68, 0.026, 0.44),
        new three.MeshLambertMaterial({ color: matColor }),
      );
      tray.position.set(trayOffsetX, 0.013, 0);
      g.add(tray);

      const offsets = hasLaptop
        ? ([
            [0.14, 0.04],
            [0.34, -0.04],
            [0.24, -0.12],
          ] as const)
        : ([
            [-0.18, 0.02],
            [0.18, 0.04],
            [0, -0.11],
          ] as const);
      items.slice(0, 3).forEach((propId, idx) => {
        const built = buildShowcaseProp(three, propId, false);
        built.group.scale.setScalar(0.56);
        const [ox, oz] = offsets[idx]!;
        built.group.position.set(ox, 0.026, oz);
        g.add(built.group);
      });
    }

    if (hasLaptop) {
      const bodyMat = new three.MeshLambertMaterial({ color: "#CBD5E1" });
      const screenMat = new three.MeshBasicMaterial({ color: "#38BDF8" });
      const lapX = items.length > 0 || hasEmptyTray ? -0.24 : 0;
      const base = new three.Mesh(new three.BoxGeometry(0.38, 0.022, 0.26), bodyMat);
      base.position.set(lapX, 0.011, -0.02);
      g.add(base);
      const lid = new three.Mesh(new three.BoxGeometry(0.38, 0.24, 0.02), bodyMat);
      lid.position.set(lapX, 0.125, 0.11);
      lid.rotation.x = 0.22;
      const screen = new three.Mesh(new three.PlaneGeometry(0.33, 0.2), screenMat);
      screen.position.set(0, 0, -0.012);
      screen.rotation.y = Math.PI;
      lid.add(screen);
      g.add(lid);
    }

    activeInterior.root.add(g);
    tableFoodGroup = g;
    tableFoodKey = nextKey;
  }

  function mountWorkoutHandProps(kind: "dumbbells" | "gloves") {
    clearWorkoutHandProps();
    const rig = getOrCreateRig(currentUser.id, state.selfStyle);
    const buildProp = () => {
      const g = new three.Group();
      if (kind === "dumbbells") {
        const bar = new three.Mesh(
          new three.CylinderGeometry(0.018, 0.018, 0.22, 6),
          new three.MeshLambertMaterial({ color: "#E2E8F0" }),
        );
        bar.rotation.z = Math.PI / 2;
        g.add(bar);
        const hexGeo = new three.CylinderGeometry(0.058, 0.058, 0.052, 6);
        const plateMat = new three.MeshLambertMaterial({ color: "#1E293B" });
        const trimMat = new three.MeshLambertMaterial({ color: "#F97316" });
        for (const ox of [-0.09, 0.09]) {
          const w = new three.Mesh(hexGeo, plateMat);
          w.rotation.z = Math.PI / 2;
          w.position.x = ox;
          g.add(w);
          const ring = new three.Mesh(new three.CylinderGeometry(0.061, 0.061, 0.014, 6), trimMat);
          ring.rotation.z = Math.PI / 2;
          ring.position.x = ox;
          g.add(ring);
        }
      } else {
        const glove = new three.Mesh(
          new three.SphereGeometry(0.088, 10, 8),
          new three.MeshLambertMaterial({ color: "#DC2626" }),
        );
        glove.scale.set(0.95, 1.05, 1.25);
        g.add(glove);
        const wrist = new three.Mesh(
          new three.CylinderGeometry(0.055, 0.052, 0.06, 8),
          new three.MeshLambertMaterial({ color: "#F8FAFC" }),
        );
        wrist.position.y = 0.05;
        g.add(wrist);
      }
      return g;
    };
    workoutLeftProp = buildProp();
    workoutRightProp = buildProp();
    rig.leftHandMount.add(workoutLeftProp);
    rig.rightHandMount.add(workoutRightProp);
  }

  function stopActiveWorkout(unseat = true) {
    clearWorkoutHandProps();
    if (unseat && activeWorkoutStation) {
      if (
        activeWorkoutStation.unseatX !== undefined &&
        activeWorkoutStation.unseatZ !== undefined
      ) {
        interiorPlayer.x = activeWorkoutStation.unseatX;
        interiorPlayer.z = activeWorkoutStation.unseatZ;
      }
    }
    activeWorkoutStation = null;
    activeWorkoutPose = null;
    lastWorkoutImpactSeq = 0;
  }

  function teardownInterior() {
    stopActiveWorkout(false);
    clearStoreCarryProp();
    clearTableFoodProps();
    activeStoreVisual = null;
    if (!activeInterior) return;
    scene.remove(activeInterior.root);
    activeInterior.dispose();
    activeInterior = null;
    interiorPathfinder = null;
    interiorWalkTarget = null;
    clearPathTrail();
    interiorPlayer.seatedStation = null;
    state.onInteriorSeatChange?.(null);
  }

  function applySkyMood(mood: WorldSkyMood) {
    currentSky = getSkyPalette(mood);
    sceneBgColor.set(currentSky.sceneBg);
    sceneFog.color.set(currentSky.fogColor);
    const highBoost = activeQuality === "high" ? 0.06 : 0;
    renderer.toneMappingExposure = currentSky.exposure + highBoost;
    ambientLight.color.set(currentSky.ambientColor);
    ambientLight.intensity = currentSky.ambientIntensity;
    hemiLight.color.set(currentSky.hemiSkyColor);
    hemiLight.groundColor.set(currentSky.hemiGroundColor);
    hemiLight.intensity = currentSky.hemiIntensity + (activeQuality === "high" ? 0.1 : 0);
    sunLight.color.set(currentSky.sunColor);
    sunLight.intensity = currentSky.sunIntensity;
    sunLight.position.set(
      currentSky.sunPos[0],
      currentSky.sunPos[1],
      currentSky.sunPos[2],
    );
    const rim = getRimLightParams(currentSky.phase);
    rimLight.color.set(rim.color);
    rimLight.intensity = activeQuality === "eco" ? rim.intensity * 0.5 : rim.intensity;
    rimLight.position.set(rim.position[0], rim.position[1], rim.position[2]);
    envCache.applyOutdoorSky(currentSky, activeQuality !== "eco");
    sunLight.shadow.camera.left = -38;
    sunLight.shadow.camera.right = 38;
    sunLight.shadow.camera.top = 30;
    sunLight.shadow.camera.bottom = -30;
    sunLight.shadow.camera.far = 96;
    sunLight.shadow.camera.updateProjectionMatrix();

    room.studioLight.intensity = Math.max(0.45, currentSky.pendantIntensity * 1.1);
    room.pendantBulbMat.emissiveIntensity = currentSky.isNight
      ? 1.7
      : Math.max(0.35, currentSky.pendantIntensity);
    room.fairyBulbMat.emissiveIntensity = currentSky.isNight
      ? 1.85
      : currentSky.phase === "uwian"
        ? 1.1
        : 0.25;
    room.windowSpillMat.color.set(
      currentSky.isNight
        ? "#93C5FD"
        : currentSky.phase === "uwian"
          ? "#FDBA74"
          : "#FFF4CC",
    );
    room.windowSpillMat.opacity =
      activeQuality === "eco"
        ? 0.05
        : currentSky.isNight
          ? 0.14
          : activeQuality === "high"
            ? 0.24
            : 0.16;
    desks3d.lampShadeMat.emissiveIntensity = currentSky.isNight ? 1.5 : 0.45;
    for (const mat of shops.shopWindowMats) {
      mat.emissiveIntensity = currentSky.isNight
        ? 1.25
        : currentSky.phase === "uwian"
          ? 0.85
          : 0.3;
    }
    const poolOpacity = currentSky.isNight
      ? 0.72
      : currentSky.phase === "uwian"
        ? 0.36
        : 0;
    for (const mat of shops.shopGlowPoolMats) {
      mat.opacity = poolOpacity;
    }
    outdoors.applySky(currentSky);
    // Re-bake static shadow map once when sun angle changes
    renderer.shadowMap.needsUpdate = true;
  }
  applySkyMood(state.skyMood);

  // 6. Inputs, Multi-Touch Pinch-to-Zoom, Virtual Stick & Throttled Proxy Raycasting
  const keys = new Set<string>();
  const virtualMove = { x: 0, y: 0 };
  const activePointers = new Map<number, { x: number; y: number }>();
  let pinchStartDist = 0;
  let pinchStartZoom = defaultDist;

  const raycaster = new three.Raycaster();
  const pointerNdc = new three.Vector2();
  const projector = new WorldLabelProjector(labelsHost);
  let walkTarget: {
    waypoints: PathPoint2D[];
    index: number;
    goalX: number;
    goalY: number;
    repathed: boolean;
    thenInteract?: NearbyInteractable;
  } | null = null;
  let walkStuckSec = 0;

  function cancelWalkTargets() {
    walkTarget = null;
    interiorWalkTarget = null;
    walkStuckSec = 0;
    clearPathTrail();
  }

  function startOutdoorWalk(
    goalX: number,
    goalY: number,
    thenInteract?: NearbyInteractable,
  ) {
    if (selfAvatar.sittingAtDeskUserId || selfAvatar.sittingSpot) {
      unseatOutdoorPlayer();
    }
    const waypoints = outdoorPathfinder.findPath(selfAvatar.x, selfAvatar.y, goalX, goalY);
    if (waypoints.length === 0) {
      cancelWalkTargets();
      return;
    }
    const finalPt = waypoints[waypoints.length - 1]!;
    walkStuckSec = 0;
    lastTrailSyncDist = 0;
    walkTarget = {
      waypoints,
      index: 0,
      goalX: finalPt.x,
      goalY: finalPt.y,
      repathed: false,
      thenInteract,
    };
    placeRipple(finalPt.x, finalPt.y);
    syncOutdoorPathTrail(selfAvatar.x, selfAvatar.y, waypoints, 0);
  }

  function startInteriorWalk(
    goalX: number,
    goalZ: number,
    thenStation?: ShopInteriorStation,
  ) {
    if (!activeInterior || !interiorPathfinder) return;
    if (interiorPlayer.seatedStation) unseatInteriorPlayer();
    const waypoints = interiorPathfinder.findPath(
      interiorPlayer.x,
      interiorPlayer.z,
      goalX,
      goalZ,
    );
    if (waypoints.length === 0) {
      cancelWalkTargets();
      return;
    }
    const finalPt = waypoints[waypoints.length - 1]!;
    walkStuckSec = 0;
    lastTrailSyncDist = 0;
    interiorWalkTarget = {
      waypoints,
      index: 0,
      goalX: finalPt.x,
      goalZ: finalPt.y,
      repathed: false,
      thenStation,
    };
    placeRipple3d(finalPt.x, 0.03, finalPt.y);
    syncInteriorPathTrail(interiorPlayer.x, interiorPlayer.z, waypoints, 0);
  }
  let currentNearby: NearbyInteractable | null = null;
  let lastNearbyKey = "";
  let hoveredDeskId: string | null = null;
  let lastHoverRaycastMs = 0;
  let steamAcc = 0;
  let sprintDustAcc = 0;
  let activeShowcase: {
    built: BuiltShowcaseProp;
    anim: WorldShowcaseAnim;
    startMs: number;
    durationMs: number;
  } | null = null;

  function endShowcase() {
    if (!activeShowcase) return;
    const rig = avatarRigs.get(currentUser.id);
    if (rig) rig.showcaseMount.remove(activeShowcase.built.group);
    activeShowcase.built.dispose();
    activeShowcase = null;
  }

  function setSitting(
    deskUserId: string | null,
    spot: "lounge" | "campfire" | null,
  ) {
    selfAvatar.sittingAtDeskUserId = deskUserId;
    selfAvatar.sittingSpot = spot;
    state.onSittingChange(Boolean(deskUserId || spot));
    state.onBroadcastMove({
      x: selfAvatar.x,
      y: selfAvatar.y,
      facing: selfAvatar.facing,
      sittingAtDeskUserId: deskUserId,
      sittingSpot: spot,
    });
  }

  function unseatInteriorPlayer() {
    const st = interiorPlayer.seatedStation;
    if (!st) return;
    if (st.unseatX !== undefined && st.unseatZ !== undefined) {
      interiorPlayer.x = st.unseatX;
      interiorPlayer.z = st.unseatZ;
    }
    interiorPlayer.seatedStation = null;
    clearTableFoodProps();
    state.onInteriorSeatChange?.(null);
    state.onSittingChange(false);
  }

  function unseatOutdoorPlayer() {
    if (selfAvatar.sittingAtDeskUserId) {
      const desk = state.desks.find((d) => d.memberId === selfAvatar.sittingAtDeskUserId);
      if (desk) {
        selfAvatar.x = desk.interactX;
        selfAvatar.y = desk.interactY;
      }
      setSitting(null, null);
      return;
    }
    if (selfAvatar.sittingSpot === "lounge") {
      selfAvatar.x = STUDIO_LOUNGE_UNSEAT.x;
      selfAvatar.y = STUDIO_LOUNGE_UNSEAT.y;
      setSitting(null, null);
      return;
    }
    if (selfAvatar.sittingSpot === "campfire") {
      selfAvatar.x = CAMPFIRE_UNSEAT.x;
      selfAvatar.y = CAMPFIRE_UNSEAT.y;
      setSitting(null, null);
    }
  }

  function triggerJump() {
    if (selfAvatar.jumpY > 0.02) return;
    if (interiorPlayer.seatedStation) {
      unseatInteriorPlayer();
    }
    if (selfAvatar.sittingAtDeskUserId || selfAvatar.sittingSpot) {
      unseatOutdoorPlayer();
    }
    selfAvatar.jumpVy = 5.6;
    if (activeInterior) {
      spawnDust3d(interiorPlayer.x, 0.06, interiorPlayer.z, 4);
    } else {
      spawnDust(selfAvatar.x, selfAvatar.y, 4);
    }
    playJumpBoing();
  }

  function placeRipple3d(x3: number, y3: number, z3: number) {
    rippleMesh.position.set(x3, y3, z3);
    rippleMesh.visible = true;
    rippleAge = 0;
  }

  function placeRipple(wx: number, wy: number) {
    placeRipple3d(to3dX(wx), getGroundElevation(wx, wy) + 0.03, to3dZ(wy));
  }

  function actOnInteriorStation(station: ShopInteriorStation) {
    if (!activeInterior) return;
    if (station.kind === "exit") {
      if (!interiorExitTriggered) {
        interiorExitTriggered = true;
        state.onRequestExitShop?.();
      }
      return;
    }
    if (station.kind === "workout" && station.minigameId) {
      endShowcase();
      cancelWalkTargets();
      if (interiorPlayer.seatedStation) unseatInteriorPlayer();
      if (station.actionX !== undefined && station.actionZ !== undefined) {
        interiorPlayer.x = station.actionX;
        interiorPlayer.z = station.actionZ;
        interiorPlayer.yaw = station.actionYaw ?? 0;
      }
      activeWorkoutStation = station;
      activeWorkoutPose = {
        kind: station.minigameId,
        phase: 0,
        intensity: 0,
        side: 0,
        impactSeq: 0,
        trackProgress: 0,
      };
      lastWorkoutImpactSeq = 0;
      if (station.minigameId === "dumbbell-curl" || station.minigameId === "incline-db-press") {
        mountWorkoutHandProps("dumbbells");
      } else if (station.minigameId === "boxing-bag") {
        mountWorkoutHandProps("gloves");
      }
      state.onStartGymMinigame?.(station.minigameId);
      return;
    }
    if (station.kind === "experience" && station.experienceAction) {
      endShowcase();
      cancelWalkTargets();
      if (interiorPlayer.seatedStation) unseatInteriorPlayer();
      if (station.actionX !== undefined && station.actionZ !== undefined) {
        interiorPlayer.x = station.actionX;
        interiorPlayer.z = station.actionZ;
        interiorPlayer.yaw = station.actionYaw ?? 0;
      }
      state.onStoreStationAction?.(station.experienceAction, station.label);
      return;
    }
    if (station.kind === "seat" && station.seatX !== undefined && station.seatZ !== undefined) {
      if (interiorPlayer.seatedStation?.id === station.id) {
        unseatInteriorPlayer();
      } else {
        interiorPlayer.x = station.seatX;
        interiorPlayer.z = station.seatZ;
        interiorPlayer.yaw = station.seatYaw ?? 0;
        interiorPlayer.seatedStation = station;
        state.onInteriorSeatChange?.(station.id);
        state.onSittingChange(true);
      }
      return;
    }
    state.onInteract({
      kind: "zone",
      id: activeInterior.shopId,
      label: activeInterior.meta.title,
      hint: station.hint,
      dist: 0,
    });
  }

  const handle: World3DHandle = {
    say(text: string) {
      selfAvatar.chatText = text;
      selfAvatar.chatExpiresAt = Date.now() + 6500;
    },
    setKeeperSpeech(text: string) {
      keeperChatText = text;
      keeperChatExpiresAt = Date.now() + 5500;
    },
    emote(emote: WorldEmoteId) {
      selfAvatar.emote = emote;
      selfAvatar.emoteExpiresAt = Date.now() + 3600;
      const ex = activeInterior ? interiorPlayer.x : to3dX(selfAvatar.x);
      const ey = activeInterior ? 0 : getGroundElevation(selfAvatar.x, selfAvatar.y);
      const ez = activeInterior ? interiorPlayer.z : to3dZ(selfAvatar.y);
      if (!reducedMotion) vfx.spawnEmoteBurst(ex, ey, ez, emote);
      if (emote === "cheer" || emote === "uwian") triggerJump();
    },
    playItemShowcase(prop: WorldShowcasePropId, anim: WorldShowcaseAnim) {
      endShowcase();
      cancelWalkTargets();
      if (interiorPlayer.seatedStation) {
        unseatInteriorPlayer();
      }
      if (selfAvatar.sittingAtDeskUserId || selfAvatar.sittingSpot) {
        unseatOutdoorPlayer();
      }
      const rig = getOrCreateRig(currentUser.id, state.selfStyle);
      const built = buildShowcaseProp(three, prop);
      rig.showcaseMount.add(built.group);
      selfAvatar.yaw = 0;
      interiorPlayer.yaw = 0;
      selfAvatar.facing = "down";
      if (activeInterior) {
        keeperChatText =
          activeInterior.shopId === "gym"
            ? "Awesome form! Keep crushing it!"
            : activeInterior.shopId === "jabili"
              ? "Bida ang saya! Enjoy your hot Jabili meal!"
              : activeInterior.shopId === "seven-evelyn"
                ? "Thank you po! Open 24/7 whenever you need fuel!"
                : "Enjoy! Come back anytime!";
        keeperChatExpiresAt = Date.now() + 4200;
      }
      activeShowcase = {
        built,
        anim,
        startMs: performance.now(),
        durationMs: 2700,
      };
    },
    preloadShop(shopId: WorldShopZoneId) {
      preloadShopInterior(shopId);
    },
    async enterShop(shopId: WorldShopZoneId) {
      const token = ++interiorLoadToken;
      endShowcase();
      cancelWalkTargets();
      arrivalEndMs = 0;
      if (selfAvatar.sittingAtDeskUserId || selfAvatar.sittingSpot) {
        setSitting(null, null);
      }
      if (!activeInterior) {
        savedOutdoorOrbit = {
          yaw: orbit.targetYaw,
          pitch: orbit.targetPitch,
          distance: orbit.targetDistance,
        };
      }
      const built = await loadShopInterior(three, shopId, avatarKit, maxAniso);
      if (isDestroyed || token !== interiorLoadToken) {
        built.dispose();
        return;
      }
      teardownInterior();
      outdoorRoot.visible = false;
      built.setQuality(activeQuality);
      scene.add(built.root);
      activeInterior = built;
      interiorPathfinder = new WorldPathfinder(
        built.hitboxGrid,
        toInteriorWorldBounds(built.bounds),
        0.35,
        0.36,
      );

      interiorPlayer.x = built.bounds.spawnX;
      interiorPlayer.z = built.bounds.spawnZ;
      interiorPlayer.yaw = Math.PI;
      interiorPlayer.seatedStation = null;
      cancelWalkTargets();
      interiorExitLockedUntilMs = performance.now() + 950;
      interiorExitTriggered = false;
      keeperChatText = built.meta.greeting;
      keeperChatExpiresAt = Date.now() + 6500;

      orbit.yaw = 0;
      orbit.targetYaw = 0;
      orbit.pitch = 0.56;
      orbit.targetPitch = 0.56;
      const shopDist = isCompactDevice
        ? built.cameraConfig.compactDist
        : built.cameraConfig.defaultDist;
      orbit.distance = shopDist;
      orbit.targetDistance = shopDist;
      orbit.lookAt.set(0, 1.0, built.cameraConfig.orbitLookZ);
      fpCam.yaw = Math.PI;
      fpCam.targetYaw = Math.PI;
      fpCam.pitch = -0.02;
      fpCam.targetPitch = -0.02;

      applyInteriorLighting(built);
      lastNearbyKey = "";
      state.onShopInteriorChange?.(built.meta);
    },
    exitShop() {
      interiorLoadToken += 1;
      if (!activeInterior) return;
      const prevShopId = activeInterior.shopId;
      endShowcase();
      teardownInterior();
      state.onSittingChange(false);
      outdoorRoot.visible = true;
      interiorExitTriggered = false;

      const zone = WORLD_ZONES.find((z) => z.id === prevShopId);
      if (zone) {
        selfAvatar.x = zone.interactPoint.x;
        selfAvatar.y = Math.min(WORLD_HEIGHT - WALL_THICKNESS - 20, zone.interactPoint.y + 8);
        selfAvatar.yaw = 0;
        selfAvatar.facing = "down";
      }
      if (savedOutdoorOrbit) {
        orbit.yaw = savedOutdoorOrbit.yaw;
        orbit.targetYaw = savedOutdoorOrbit.yaw;
        orbit.pitch = savedOutdoorOrbit.pitch;
        orbit.targetPitch = savedOutdoorOrbit.pitch;
        orbit.distance = savedOutdoorOrbit.distance;
        orbit.targetDistance = savedOutdoorOrbit.distance;
        savedOutdoorOrbit = null;
      }
      orbit.lookAt.set(to3dX(selfAvatar.x), getGroundElevation(selfAvatar.x, selfAvatar.y) + 1.05, to3dZ(selfAvatar.y));
      fpCam.yaw = 0;
      fpCam.targetYaw = 0;
      applySkyMood(state.skyMood);
      lastNearbyKey = "";
      state.onShopInteriorChange?.(null);
    },
    walkToInteriorStation(stationId: string) {
      if (!activeInterior) return;
      stopActiveWorkout(true);
      if (interiorPlayer.seatedStation) unseatInteriorPlayer();
      const st = activeInterior.stations.find((s) => s.id === stationId);
      if (!st) return;
      const dist = Math.hypot(
        interiorPlayer.x - st.interactX,
        interiorPlayer.z - st.interactZ,
      );
      if (dist < 1.35) {
        actOnInteriorStation(st);
      } else {
        startInteriorWalk(st.interactX, st.interactZ, st);
      }
    },
    setGymWorkoutPose(pose: GymWorkoutLiveState | null) {
      activeWorkoutPose = pose;
    },
    finishGymWorkout() {
      stopActiveWorkout(true);
    },
    setStoreVisual(visual: StoreLiveVisualState | null) {
      activeStoreVisual = visual;
      if (visual && visual.actionSeq !== lastStoreActionSeq) {
        lastStoreActionSeq = visual.actionSeq;
        storeActionStartMs = performance.now();
      }
    },
    jump: triggerJump,
    setVirtualMove(dx: number, dy: number) {
      virtualMove.x = dx;
      virtualMove.y = dy;
      if (Math.hypot(dx, dy) > 0.05) {
        cancelWalkTargets();
      }
    },
    toggleSitAtMyDesk() {
      if (activeInterior) {
        if (interiorPlayer.seatedStation) {
          unseatInteriorPlayer();
          return;
        }
        handle.exitShop();
      }
      if (selfAvatar.sittingAtDeskUserId || selfAvatar.sittingSpot) {
        unseatOutdoorPlayer();
        return;
      }
      const myDesk = state.desks.find((d) => d.memberId === currentUser.id);
      if (!myDesk) return;
      cancelWalkTargets();
      selfAvatar.x = myDesk.seatX;
      selfAvatar.y = myDesk.seatY;
      selfAvatar.yaw = Math.PI;
      selfAvatar.facing = "up";
      setSitting(currentUser.id, null);
    },
    sitOnLounge() {
      if (activeInterior) handle.exitShop();
      cancelWalkTargets();
      if (selfAvatar.sittingSpot === "lounge") {
        unseatOutdoorPlayer();
        return;
      }
      selfAvatar.x = STUDIO_LOUNGE_SEAT.x;
      selfAvatar.y = STUDIO_LOUNGE_SEAT.y;
      selfAvatar.yaw = 0;
      selfAvatar.facing = "down";
      setSitting(null, "lounge");
    },
    sitAtCampfire() {
      if (activeInterior) handle.exitShop();
      cancelWalkTargets();
      if (selfAvatar.sittingSpot === "campfire") {
        unseatOutdoorPlayer();
        return;
      }
      selfAvatar.x = CAMPFIRE_SEAT.x;
      selfAvatar.y = CAMPFIRE_SEAT.y;
      selfAvatar.yaw = 0;
      selfAvatar.facing = "down";
      setSitting(null, "campfire");
    },
    focusMemberDesk(memberId: string) {
      if (activeInterior) handle.exitShop();
      const desk = state.desks.find((d) => d.memberId === memberId);
      if (!desk) return;
      startOutdoorWalk(desk.interactX, desk.interactY);
    },
    walkToZone(zoneId: string) {
      if (activeInterior) handle.exitShop();
      const zone = WORLD_ZONES.find((z) => z.id === zoneId);
      if (!zone) return;
      startOutdoorWalk(zone.interactPoint.x, zone.interactPoint.y);
    },
    walkToPoint(wx: number, wy: number) {
      if (activeInterior) handle.exitShop();
      const cx = Math.max(WALL_THICKNESS + 18, Math.min(WORLD_WIDTH - WALL_THICKNESS - 18, wx));
      const cy = Math.max(WALL_TOP + 20, Math.min(WORLD_HEIGHT - WALL_THICKNESS - 14, wy));
      startOutdoorWalk(cx, cy);
    },
    teleportToZone(zoneId: string) {
      if (activeInterior) handle.exitShop();
      if (selfAvatar.sittingAtDeskUserId || selfAvatar.sittingSpot) unseatOutdoorPlayer();
      const zone = WORLD_ZONES.find((z) => z.id === zoneId);
      if (!zone) return;
      cancelWalkTargets();
      selfAvatar.x = zone.interactPoint.x;
      selfAvatar.y = zone.interactPoint.y;
      selfAvatar.yaw = 0;
      selfAvatar.facing = "down";
      orbit.lookAt.set(
        to3dX(selfAvatar.x),
        getGroundElevation(selfAvatar.x, selfAvatar.y) + 1.05,
        to3dZ(selfAvatar.y),
      );
      spawnDust(selfAvatar.x, selfAvatar.y, 6);
      placeRipple(selfAvatar.x, selfAvatar.y);
      lastReportedPosX = selfAvatar.x;
      lastReportedPosY = selfAvatar.y;
      state.onPlayerPosChange?.({ x: selfAvatar.x, y: selfAvatar.y });
      state.onBroadcastMove({
        x: selfAvatar.x,
        y: selfAvatar.y,
        facing: "down",
        sittingAtDeskUserId: null,
        sittingSpot: null,
      });
    },
    shootBasketball() {
      if (activeInterior) return { made: false, points: 2 as const, streak: 0 };
      const px = to3dX(selfAvatar.x);
      const pz = to3dZ(selfAvatar.y);
      const hx = to3dX(BASKETBALL_HOOP_POS.x);
      const hz = to3dZ(BASKETBALL_HOOP_POS.y);
      selfAvatar.yaw = Math.atan2(hx - px, hz - pz);
      triggerJump();
      const res = outdoors.shootBasketball(px, pz);
      if (res.made && !reducedMotion) {
        vfx.spawnEmoteBurst(hx, 2.52, hz + 0.9, "cheer");
      }
      return res;
    },
    spawnCoffeeSteamBurst() {
      room.spawnSteam(8);
    },
    triggerPondSplash() {
      outdoors.triggerPondSplash();
    },
    triggerNearbyInteract() {
      if (activeInterior && currentNearby) {
        const st = activeInterior.stations.find((s) => s.id === currentNearby!.id);
        if (st) actOnInteriorStation(st);
        return;
      }
      if (!currentNearby) return;
      if (currentNearby.kind === "zone" && currentNearby.id === "lounge") {
        handle.sitOnLounge();
        return;
      }
      state.onInteract(currentNearby);
    },
    zoomBy(delta: number) {
      arrivalEndMs = 0;
      const maxD = activeInterior ? activeInterior.cameraConfig.maxDist : 56;
      const minD = activeInterior ? activeInterior.cameraConfig.minDist : 5;
      orbit.targetDistance = Math.max(minD, Math.min(maxD, orbit.targetDistance + delta));
    },
    resetCamera() {
      if (activeInterior) {
        orbit.targetYaw = 0;
        orbit.targetPitch = 0.56;
        orbit.targetDistance = isCompactDevice
          ? activeInterior.cameraConfig.compactDist
          : activeInterior.cameraConfig.defaultDist;
        fpCam.targetYaw = interiorPlayer.yaw;
        fpCam.targetPitch = -0.02;
        return;
      }
      orbit.targetYaw = 0.22;
      orbit.targetPitch = 0.68;
      orbit.targetDistance = defaultDist;
      fpCam.targetYaw = selfAvatar.yaw;
      fpCam.targetPitch = -0.04;
    },
    capturePostcard(title: string) {
      renderer.render(scene, camera);
      const out = document.createElement("canvas");
      const pad = 28;
      const footer = 56;
      out.width = renderer.domElement.width + pad * 2;
      out.height = renderer.domElement.height + pad + footer;
      const ctx = out.getContext("2d");
      if (!ctx) return;
      try {
        ctx.fillStyle = "#FFFDF8";
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.drawImage(renderer.domElement, pad, pad);
        ctx.fillStyle = "#1E293B";
        ctx.font = `600 ${Math.max(16, Math.round(out.width * 0.018))}px ui-sans-serif, system-ui, sans-serif`;
        ctx.fillText(`${title} · OJT World 3D`, pad, out.height - 20);
        ctx.fillStyle = "#64748B";
        ctx.textAlign = "right";
        ctx.fillText(getManilaClockParts().formatted, out.width - pad, out.height - 20);
        const link = document.createElement("a");
        link.download = "ojt-world-postcard.png";
        link.href = out.toDataURL("image/png");
        link.click();
      } finally {
        out.width = 0;
        out.height = 0;
      }
    },
  };

  let dragState: {
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    dragged: boolean;
  } | null = null;

  function updatePointerNdc(clientX: number, clientY: number) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  function onPointerDown(e: PointerEvent) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    renderer.domElement.setPointerCapture(e.pointerId);

    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      pinchStartDist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
      pinchStartZoom = orbit.targetDistance;
      dragState = null;
      return;
    }

    if (activePointers.size === 1) {
      dragState = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        dragged: false,
      };
    }
  }

  function onPointerMove(e: PointerEvent) {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointers.size === 2 && pinchStartDist > 10) {
      arrivalEndMs = 0;
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
      const ratio = pinchStartDist / Math.max(10, dist);
      const minD = activeInterior ? activeInterior.cameraConfig.minDist : 5;
      const maxD = activeInterior ? activeInterior.cameraConfig.maxDist : 56;
      orbit.targetDistance = Math.max(minD, Math.min(maxD, pinchStartZoom * ratio));
      return;
    }

    if (dragState && dragState.pointerId === e.pointerId) {
      const dx = e.clientX - dragState.lastX;
      const dy = e.clientY - dragState.lastY;
      if (Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) > 7) {
        dragState.dragged = true;
      }
      if (dragState.dragged) {
        arrivalEndMs = 0;
        if (state.cameraMode === "first-person") {
          // Smooth unlimited 360° First-Person drag-look (mouse + touch!)
          fpCam.targetYaw -= dx * 0.0055;
          fpCam.targetPitch = Math.max(
            -0.55,
            Math.min(0.72, fpCam.targetPitch - dy * 0.0045),
          );
        } else if (activeInterior) {
          // Cutaway shop diorama arc so camera never clips behind opaque north/side shop walls!
          orbit.targetYaw = Math.max(
            -1.08,
            Math.min(1.08, orbit.targetYaw - dx * 0.007),
          );
          orbit.targetPitch = Math.max(
            0.32,
            Math.min(1.18, orbit.targetPitch + dy * 0.0058),
          );
        } else {
          // Full unrestricted 360° Orbit & Follow rotation outdoors!
          orbit.targetYaw -= dx * 0.007;
          orbit.targetPitch = Math.max(
            0.18,
            Math.min(1.32, orbit.targetPitch + dy * 0.0058),
          );
        }
        renderer.domElement.style.cursor = "grabbing";
      }
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
      return;
    }

    // Throttled non-recursive proxy hover check (<= 15Hz, ~22 simple boxes!)
    if (e.pointerType === "mouse") {
      const now = performance.now();
      if (now - lastHoverRaycastMs < 65) return;
      lastHoverRaycastMs = now;

      updatePointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      if (activeInterior) {
        const hits = raycaster.intersectObjects(activeInterior.interactables, false);
        hoveredDeskId = null;
        renderer.domElement.style.cursor = hits.length > 0 ? "pointer" : "grab";
        return;
      }
      const hits = raycaster.intersectObjects(allHitProxies, false);
      const first = hits[0]?.object;
      if (first?.userData.interactKind === "desk") {
        hoveredDeskId = String(first.userData.interactId);
        renderer.domElement.style.cursor = "pointer";
      } else if (first?.userData.interactKind === "zone") {
        hoveredDeskId = null;
        renderer.domElement.style.cursor = "pointer";
      } else {
        hoveredDeskId = null;
        renderer.domElement.style.cursor = "grab";
      }
    }
  }

  function onPointerUp(e: PointerEvent) {
    activePointers.delete(e.pointerId);
    if (!dragState || dragState.pointerId !== e.pointerId) return;
    const wasClick = !dragState.dragged;
    dragState = null;
    renderer.domElement.style.cursor = "grab";
    if (!wasClick) return;

    updatePointerNdc(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNdc, camera);

    // Inside Animal Crossing Shop Interior click handling (stations + click-to-walk floor!)
    if (activeInterior) {
      if (activeWorkoutStation) return;
      const iHits = raycaster.intersectObjects(activeInterior.interactables, false);
      const hitStationId = iHits[0]?.object.userData.interiorId;
      if (typeof hitStationId === "string") {
        const st = activeInterior.stations.find((s) => s.id === hitStationId);
        if (st) {
          const dist = Math.hypot(
            interiorPlayer.x - st.interactX,
            interiorPlayer.z - st.interactZ,
          );
          if (dist < 2.55) {
            actOnInteriorStation(st);
          } else {
            startInteriorWalk(st.interactX, st.interactZ, st);
          }
          return;
        }
      }
      const fHits = raycaster.intersectObject(activeInterior.floorMesh, false);
      const pt = fHits[0]?.point;
      if (pt) {
        const b = activeInterior.bounds;
        const tx = Math.max(b.minX, Math.min(b.maxX, pt.x));
        const tz = Math.max(b.minZ, Math.min(b.maxZ, pt.z));
        startInteriorWalk(tx, tz);
      }
      return;
    }

    const objHits = raycaster.intersectObjects(allHitProxies, false);
    const hitObj = objHits[0]?.object;

    if (hitObj?.userData.interactKind === "zone") {
      const zone = WORLD_ZONES.find(
        (z) => z.id === String(hitObj.userData.interactId),
      );
      if (zone) {
        const target: NearbyInteractable = {
          kind: "zone",
          id: zone.id,
          label: zone.label,
          hint: zone.shortHint,
          dist: 0,
        };
        const dist = Math.hypot(
          selfAvatar.x - zone.interactPoint.x,
          selfAvatar.y - zone.interactPoint.y,
        );
        if (dist < 135 && outdoorPathfinder.hasClearLine(selfAvatar.x, selfAvatar.y, zone.interactPoint.x, zone.interactPoint.y)) {
          if (zone.id === "lounge") handle.sitOnLounge();
          else state.onInteract(target);
        } else {
          startOutdoorWalk(zone.interactPoint.x, zone.interactPoint.y, target);
        }
        return;
      }
    }

    if (hitObj?.userData.interactKind === "desk") {
      const memberId = String(hitObj.userData.interactId);
      const desk = state.desks.find((d) => d.memberId === memberId);
      const member = state.memberById.get(memberId);
      if (desk && member) {
        const target: NearbyInteractable = {
          kind: "desk",
          id: member.id,
          label: `${member.firstName}'s Desk`,
          hint: `${member.totalRenderedHours.toFixed(1)}h / ${member.requiredHours}h`,
          dist: 0,
        };
        const dist = Math.hypot(
          selfAvatar.x - desk.interactX,
          selfAvatar.y - desk.interactY,
        );
        if (dist < 135 && outdoorPathfinder.hasClearLine(selfAvatar.x, selfAvatar.y, desk.interactX, desk.interactY)) {
          state.onInteract(target);
        } else {
          startOutdoorWalk(desk.interactX, desk.interactY, target);
        }
        return;
      }
    }

    const floorHits = raycaster.intersectObjects(floorTargets, false);
    const pt = floorHits[0]?.point;
    if (pt) {
      const wx = Math.max(
        WALL_THICKNESS + AVATAR_RADIUS,
        Math.min(WORLD_WIDTH - WALL_THICKNESS - AVATAR_RADIUS, from3dX(pt.x)),
      );
      const wy = Math.max(
        WALL_TOP + AVATAR_RADIUS,
        Math.min(WORLD_HEIGHT - WALL_THICKNESS - AVATAR_RADIUS, from3dZ(pt.z)),
      );
      startOutdoorWalk(wx, wy);
    }
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault();
    arrivalEndMs = 0;
    const maxD = activeInterior ? activeInterior.cameraConfig.maxDist : 56;
    const minD = activeInterior ? activeInterior.cameraConfig.minDist : 5;
    const step = Math.max(1.0, orbit.targetDistance * 0.14);
    const dir = e.deltaY > 0 ? 1 : -1;
    orbit.targetDistance = Math.max(minD, Math.min(maxD, orbit.targetDistance + dir * step));
  }

  function clearTransientInputs() {
    keys.clear();
    virtualMove.x = 0;
    virtualMove.y = 0;
    activePointers.clear();
    dragState = null;
    renderer.domElement.style.cursor = "grab";
  }

  function onKeyDown(e: KeyboardEvent) {
    if (state.isModalOpen || isEditableElement(e.target)) return;
    if (e.key === " ") {
      e.preventDefault();
      triggerJump();
      return;
    }
    const key = e.key.toLowerCase();
    if (key === "e" && currentNearby) {
      e.preventDefault();
      handle.triggerNearbyInteract();
      return;
    }
    if (
      key === "shift" ||
      key === "w" ||
      key === "a" ||
      key === "s" ||
      key === "d" ||
      key === "arrowup" ||
      key === "arrowdown" ||
      key === "arrowleft" ||
      key === "arrowright"
    ) {
      if (key !== "shift") {
        e.preventDefault();
        cancelWalkTargets();
      }
      keys.add(key);
    }
  }

  function onKeyUp(e: KeyboardEvent) {
    keys.delete(e.key.toLowerCase());
  }

  const resizeObserver = new ResizeObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    viewW = Math.max(260, Math.floor(entry.contentRect.width));
    viewH = Math.max(220, Math.floor(entry.contentRect.height));
    camera.aspect = viewW / viewH;
    camera.updateProjectionMatrix();
    renderer.setSize(viewW, viewH, false);
  });
  resizeObserver.observe(container);

  let isViewportVisible = true;
  const intersectionObserver = new IntersectionObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    isViewportVisible = entry.isIntersecting;
    if (isViewportVisible && document.visibilityState === "visible" && rafId === 0) {
      prevMs = performance.now();
      rafId = window.requestAnimationFrame(frame);
    }
  });
  intersectionObserver.observe(container);

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("pointercancel", onPointerUp);
  renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clearTransientInputs);

  let rafId = 0;
  let prevMs = performance.now();
  let lastClockSyncMs = 0;
  let fpsFrameCount = 0;
  let fpsWindowStartMs = prevMs;
  let lastRenderMs = prevMs;
  let lastRawRafMs = prevMs;
  let measuredRawHz = 60;
  let rawTickSamples = 0;
  let rawTickSumMs = 0;

  function syncAnalogClock() {
    const clk = getManilaClockParts();
    room.clockMinuteHand.rotation.z = -(clk.minute / 60) * Math.PI * 2;
    room.clockHourHand.rotation.z =
      -(((clk.hour24 % 12) + clk.minute / 60) / 12) * Math.PI * 2;
  }
  syncAnalogClock();

  function frame(nowMs: number) {
    if (document.visibilityState === "hidden" || !isViewportVisible) {
      rafId = 0;
      return;
    }

    // Detect display's real native refresh rate (60Hz / 120Hz / 144Hz / 240Hz)
    const rawDelta = nowMs - lastRawRafMs;
    lastRawRafMs = nowMs;
    if (rawDelta > 2 && rawDelta < 40) {
      rawTickSumMs += rawDelta;
      rawTickSamples += 1;
      if (rawTickSamples >= 12) {
        measuredRawHz = Math.round(1000 / (rawTickSumMs / rawTickSamples));
        rawTickSumMs = 0;
        rawTickSamples = 0;
      }
    }

    // ONLY skip rAF frames when requested cap is strictly below display's native refresh!
    // (Prevents 60 FPS on a 60Hz monitor from ever dropping to 30 FPS on minor timer jitter!)
    const targetFps = state.renderSettings.fpsCap;
    if (targetFps < measuredRawHz - 6) {
      const minInterval = (1000 / targetFps) * 0.84;
      if (nowMs - lastRenderMs < minInterval) {
        rafId = window.requestAnimationFrame(frame);
        return;
      }
    }
    lastRenderMs = nowMs;

    const dt = Math.min(0.05, (nowMs - prevMs) / 1000);
    prevMs = nowMs;
    const nowSec = nowMs / 1000;
    const wallNowMs = Date.now();

    if (state.renderSettings.showFps && state.onFpsSample) {
      fpsFrameCount += 1;
      const elapsed = nowMs - fpsWindowStartMs;
      if (elapsed >= 450) {
        state.onFpsSample(Math.round((fpsFrameCount * 1000) / elapsed));
        fpsFrameCount = 0;
        fpsWindowStartMs = nowMs;
      }
    } else {
      fpsFrameCount = 0;
      fpsWindowStartMs = nowMs;
    }

    if (wallNowMs - lastClockSyncMs > 15000) {
      syncAnalogClock();
      lastClockSyncMs = wallNowMs;
    }

    // Jump spring physics + landing squash-and-stretch impulse
    if (selfLandingSquash > 0) {
      selfLandingSquash = Math.max(0, selfLandingSquash - dt * 6.5);
    }
    if (selfAvatar.jumpY > 0 || selfAvatar.jumpVy !== 0) {
      selfAvatar.jumpY += selfAvatar.jumpVy * dt;
      selfAvatar.jumpVy -= 18 * dt;
      if (selfAvatar.jumpY <= 0) {
        selfAvatar.jumpY = 0;
        selfAvatar.jumpVy = 0;
        selfLandingSquash = 1;
        if (activeInterior) {
          spawnDust3d(interiorPlayer.x, 0.06, interiorPlayer.z, 4);
          if (!reducedMotion) vfx.spawnLandingRing(interiorPlayer.x, 0, interiorPlayer.z);
        } else {
          spawnDust(selfAvatar.x, selfAvatar.y, 4);
          if (!reducedMotion) {
            vfx.spawnLandingRing(
              to3dX(selfAvatar.x),
              getGroundElevation(selfAvatar.x, selfAvatar.y),
              to3dZ(selfAvatar.y),
            );
          }
        }
      }
    }

    // Camera-relative keyboard + mobile thumbstick movement
    let inputX = virtualMove.x;
    let inputZ = virtualMove.y;
    if (keys.has("w") || keys.has("arrowup")) inputZ -= 1;
    if (keys.has("s") || keys.has("arrowdown")) inputZ += 1;
    if (keys.has("a") || keys.has("arrowleft")) inputX -= 1;
    if (keys.has("d") || keys.has("arrowright")) inputX += 1;

    const sprinting = keys.has("shift");
    selfAvatar.isSprinting = sprinting;

    let vx = 0;
    let vy = 0;
    const isFirstPerson = state.cameraMode === "first-person";
    if (isFirstPerson && !wasFirstPerson) {
      fpCam.yaw = activeInterior ? interiorPlayer.yaw : selfAvatar.yaw;
      fpCam.targetYaw = fpCam.yaw;
      fpCam.pitch = -0.04;
      fpCam.targetPitch = -0.04;
    }
    wasFirstPerson = isFirstPerson;

    if (Math.hypot(inputX, inputZ) > 0.05) {
      if (isFirstPerson) {
        const forward = -inputZ;
        const strafe = inputX;
        const sinY = Math.sin(fpCam.yaw);
        const cosY = Math.cos(fpCam.yaw);
        vx = forward * sinY - strafe * cosY;
        vy = forward * cosY + strafe * sinY;
      } else {
        const cos = Math.cos(orbit.yaw);
        const sin = Math.sin(orbit.yaw);
        vx = inputX * cos + inputZ * sin;
        vy = -inputX * sin + inputZ * cos;
      }
    } else if (activeInterior && interiorWalkTarget) {
      while (interiorWalkTarget.index < interiorWalkTarget.waypoints.length - 1) {
        const wp = interiorWalkTarget.waypoints[interiorWalkTarget.index]!;
        if (Math.hypot(wp.x - interiorPlayer.x, wp.y - interiorPlayer.z) <= 0.38) {
          interiorWalkTarget.index += 1;
          syncInteriorPathTrail(
            interiorPlayer.x,
            interiorPlayer.z,
            interiorWalkTarget.waypoints,
            interiorWalkTarget.index,
          );
        } else {
          break;
        }
      }
      const curWp = interiorWalkTarget.waypoints[interiorWalkTarget.index]!;
      const dx = curWp.x - interiorPlayer.x;
      const dz = curWp.y - interiorPlayer.z;
      const dist = Math.hypot(dx, dz);
      const isFinal = interiorWalkTarget.index === interiorWalkTarget.waypoints.length - 1;
      if (isFinal && dist <= 0.24) {
        const pendingSt = interiorWalkTarget.thenStation;
        cancelWalkTargets();
        if (pendingSt) actOnInteriorStation(pendingSt);
      } else if (dist > 1e-4) {
        vx = dx / dist;
        vy = dz / dist;
      }
    } else if (!activeInterior && walkTarget) {
      while (walkTarget.index < walkTarget.waypoints.length - 1) {
        const wp = walkTarget.waypoints[walkTarget.index]!;
        if (Math.hypot(wp.x - selfAvatar.x, wp.y - selfAvatar.y) <= 18) {
          walkTarget.index += 1;
          syncOutdoorPathTrail(
            selfAvatar.x,
            selfAvatar.y,
            walkTarget.waypoints,
            walkTarget.index,
          );
        } else {
          break;
        }
      }
      const curWp = walkTarget.waypoints[walkTarget.index]!;
      const dx = curWp.x - selfAvatar.x;
      const dy = curWp.y - selfAvatar.y;
      const dist = Math.hypot(dx, dy);
      const isFinal = walkTarget.index === walkTarget.waypoints.length - 1;
      if (isFinal && dist <= 10) {
        const pending = walkTarget.thenInteract;
        cancelWalkTargets();
        if (pending) {
          if (pending.kind === "zone" && pending.id === "lounge") handle.sitOnLounge();
          else state.onInteract(pending);
        }
      } else if (dist > 1e-4) {
        vx = dx / dist;
        vy = dy / dist;
      }
    }

    const mag = Math.hypot(vx, vy);
    if (activeInterior) {
      if (activeWorkoutStation) {
        selfAvatar.isMoving = false;
        const equipRes = activeInterior.applyWorkoutPose?.(activeWorkoutPose, dt);
        if (equipRes?.overridePlayerPos) {
          interiorPlayer.x = equipRes.overridePlayerPos.x;
          interiorPlayer.z = equipRes.overridePlayerPos.z;
        }
        if (activeWorkoutPose && activeWorkoutPose.impactSeq !== lastWorkoutImpactSeq) {
          lastWorkoutImpactSeq = activeWorkoutPose.impactSeq;
          spawnDust3d(interiorPlayer.x, 0.14, interiorPlayer.z, 3);
        }
      } else {
        activeInterior.applyWorkoutPose?.(null, dt);
        activeInterior.applyStoreVisual?.(activeStoreVisual, dt);
        if (mag > 0.01 && !activeStoreVisual?.isPhotoOpMode) {
          if (activeShowcase) endShowcase();
          if (interiorPlayer.seatedStation) {
            unseatInteriorPlayer();
          }
          const speed3d = WALK_SPEED * SCALE_3D * (sprinting ? SPRINT_MULTIPLIER : 1);
          const moved = resolveInteriorMovement(
            interiorPlayer.x,
            interiorPlayer.z,
            (vx / mag) * speed3d * dt,
            (vy / mag) * speed3d * dt,
            activeInterior.hitboxGrid,
            0.36,
            activeInterior.bounds,
          );
          const movedDist = Math.hypot(moved.x - interiorPlayer.x, moved.z - interiorPlayer.z);
          interiorPlayer.x = moved.x;
          interiorPlayer.z = moved.z;
          selfAvatar.isMoving = movedDist > 0.008;
          if (selfAvatar.isMoving) {
            walkStuckSec = 0;
            if (interiorWalkTarget) {
              lastTrailSyncDist += movedDist;
              if (lastTrailSyncDist >= 0.7) {
                lastTrailSyncDist = 0;
                syncInteriorPathTrail(
                  interiorPlayer.x,
                  interiorPlayer.z,
                  interiorWalkTarget.waypoints,
                  interiorWalkTarget.index,
                );
              }
            }
            selfAvatar.walkPhase += dt * (sprinting ? 17 : 12.5);
            const desiredYaw = Math.atan2(vx, vy);
            let diff = desiredYaw - interiorPlayer.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            interiorPlayer.yaw += diff * Math.min(1, dt * 14);
            if (
              nowMs > interiorExitLockedUntilMs &&
              !interiorExitTriggered &&
              isOnInteriorExitMat(interiorPlayer.x, interiorPlayer.z, activeInterior.bounds)
            ) {
              interiorExitTriggered = true;
              state.onRequestExitShop?.();
            }
          } else if (interiorWalkTarget) {
            walkStuckSec += dt;
            if (walkStuckSec > 0.28) {
              if (!interiorWalkTarget.repathed && interiorPathfinder) {
                const retry = interiorPathfinder.findPath(
                  interiorPlayer.x,
                  interiorPlayer.z,
                  interiorWalkTarget.goalX,
                  interiorWalkTarget.goalZ,
                );
                if (retry.length > 0) {
                  interiorWalkTarget = {
                    ...interiorWalkTarget,
                    waypoints: retry,
                    index: 0,
                    repathed: true,
                  };
                  walkStuckSec = 0;
                  syncInteriorPathTrail(interiorPlayer.x, interiorPlayer.z, retry, 0);
                } else {
                  cancelWalkTargets();
                }
              } else {
                cancelWalkTargets();
              }
            }
          }
        } else {
          selfAvatar.isMoving = false;
        }
      }

      // Find nearest interactive station inside the shop (hidden during mini-game or photo-op)
      let nearestSt: NearbyInteractable | null = null;
      if (!activeWorkoutStation && !activeStoreVisual?.isPhotoOpMode) {
        for (const st of activeInterior.stations) {
          const d = Math.hypot(interiorPlayer.x - st.interactX, interiorPlayer.z - st.interactZ);
          if (d <= 2.25 && (!nearestSt || d < nearestSt.dist)) {
            nearestSt = {
              kind: "zone",
              id: st.id,
              label: st.label,
              hint: st.hint,
              dist: d,
            };
          }
        }
      }
      currentNearby = nearestSt;
      const nearbyKey = nearestSt ? `int:${nearestSt.id}` : "";
      if (nearbyKey !== lastNearbyKey) {
        lastNearbyKey = nearbyKey;
        state.onNearbyChange(nearestSt);
      }
    } else {
      if (mag > 0.01) {
        arrivalEndMs = 0;
        if (activeShowcase) endShowcase();
        if (selfAvatar.sittingAtDeskUserId || selfAvatar.sittingSpot) {
          unseatOutdoorPlayer();
        }
        const speed = WALK_SPEED * (sprinting ? SPRINT_MULTIPLIER : 1);
        const moved = resolveAvatarMovement(
          selfAvatar.x,
          selfAvatar.y,
          (vx / mag) * speed * dt,
          (vy / mag) * speed * dt,
          hitboxGrid,
        );
        const movedDist = Math.hypot(moved.x - selfAvatar.x, moved.y - selfAvatar.y);
        selfAvatar.x = moved.x;
        selfAvatar.y = moved.y;
        selfAvatar.isMoving = movedDist > 0.25;
        if (selfAvatar.isMoving) {
          walkStuckSec = 0;
          if (walkTarget) {
            lastTrailSyncDist += movedDist;
            if (lastTrailSyncDist >= 38) {
              lastTrailSyncDist = 0;
              syncOutdoorPathTrail(
                selfAvatar.x,
                selfAvatar.y,
                walkTarget.waypoints,
                walkTarget.index,
              );
            }
          }
          selfAvatar.walkPhase += dt * (sprinting ? 17 : 12.5);
          if (sprinting) {
            sprintDustAcc += dt;
            if (sprintDustAcc > 0.16) {
              sprintDustAcc = 0;
              spawnDust(selfAvatar.x, selfAvatar.y, 1);
            }
          }
          const desiredYaw = Math.atan2(vx, vy);
          let diff = desiredYaw - selfAvatar.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          selfAvatar.yaw += diff * Math.min(1, dt * 14);
          selfAvatar.facing =
            Math.abs(vx) > Math.abs(vy)
              ? vx > 0
                ? "right"
                : "left"
              : vy > 0
                ? "down"
                : "up";
          state.onBroadcastMove({
            x: selfAvatar.x,
            y: selfAvatar.y,
            facing: selfAvatar.facing,
            sittingAtDeskUserId: null,
            sittingSpot: null,
          });
        } else if (walkTarget) {
          walkStuckSec += dt;
          if (walkStuckSec > 0.28) {
            if (!walkTarget.repathed) {
              const retry = outdoorPathfinder.findPath(
                selfAvatar.x,
                selfAvatar.y,
                walkTarget.goalX,
                walkTarget.goalY,
              );
              if (retry.length > 0) {
                walkTarget = {
                  ...walkTarget,
                  waypoints: retry,
                  index: 0,
                  repathed: true,
                };
                walkStuckSec = 0;
                syncOutdoorPathTrail(selfAvatar.x, selfAvatar.y, retry, 0);
              } else {
                cancelWalkTargets();
              }
            } else {
              cancelWalkTargets();
            }
          }
        }
      } else if (selfAvatar.isMoving) {
        selfAvatar.isMoving = false;
        state.onBroadcastMove({
          x: selfAvatar.x,
          y: selfAvatar.y,
          facing: selfAvatar.facing,
          sittingAtDeskUserId: selfAvatar.sittingAtDeskUserId,
          sittingSpot: selfAvatar.sittingSpot,
        });
      }

      const nearest = findNearestInteractable(
        selfAvatar.x,
        selfAvatar.y,
        state.desks,
        state.memberById,
      );
      currentNearby = nearest;
      const nearbyKey = nearest ? `${nearest.kind}:${nearest.id}` : "";
      if (nearbyKey !== lastNearbyKey) {
        lastNearbyKey = nearbyKey;
        state.onNearbyChange(nearest);
      }

      if (
        state.onPlayerPosChange &&
        nowMs - lastReportedPosMs >= 160 &&
        Math.hypot(selfAvatar.x - lastReportedPosX, selfAvatar.y - lastReportedPosY) >= 12
      ) {
        lastReportedPosX = selfAvatar.x;
        lastReportedPosY = selfAvatar.y;
        lastReportedPosMs = nowMs;
        state.onPlayerPosChange({ x: selfAvatar.x, y: selfAvatar.y });
      }

      for (const [id, ring] of desks3d.highlightRings.entries()) {
        const mat = ring.material as THREE.MeshBasicMaterial;
        const active =
          hoveredDeskId === id || (nearest?.kind === "desk" && nearest.id === id);
        mat.opacity += ((active ? 0.78 : 0) - mat.opacity) * Math.min(1, dt * 12);
      }
    }

    activeRigIdsScratch.clear();
    activeRigIdsScratch.add(currentUser.id);
    labelAnchorsScratch.length = 0;

    const selfRig = getOrCreateRig(currentUser.id, state.selfStyle);
    const selfEmote =
      selfAvatar.emote && wallNowMs < selfAvatar.emoteExpiresAt
        ? selfAvatar.emote
        : null;
    // Update or finish active Animal Crossing close-up item showcase cutscene!
    let showcaseSec = 0;
    if (activeShowcase) {
      const elapsedMs = nowMs - activeShowcase.startMs;
      if (elapsedMs >= activeShowcase.durationMs) {
        endShowcase();
      } else {
        showcaseSec = elapsedMs / 1000;
        const propItem = activeShowcase.built.group.children[0];
        if (propItem && !reducedMotion) {
          propItem.rotation.y =
            activeShowcase.anim === "lift" ? 0 : showcaseSec * 2.8;
        }
        const tNorm = elapsedMs / activeShowcase.durationMs;
        activeShowcase.built.sparkles.forEach((star, idx) => {
          const a = (Math.PI * 2 * idx) / activeShowcase!.built.sparkles.length + showcaseSec * 2.4;
          const rad = 0.34 + Math.sin(tNorm * Math.PI) * 0.32;
          star.position.set(
            Math.cos(a) * rad,
            0.22 + Math.sin(showcaseSec * 6 + idx) * 0.14,
            Math.sin(a) * rad,
          );
          star.rotation.y = showcaseSec * 5;
          star.scale.setScalar(Math.max(0.01, Math.sin(tNorm * Math.PI) * 1.15));
        });
      }
    }

    const targetSelfGroundY = activeInterior
      ? 0
      : getGroundElevation(selfAvatar.x, selfAvatar.y);
    selfGroundY += (targetSelfGroundY - selfGroundY) * Math.min(1, dt * 18);
    const hideSelfForFpv =
      isFirstPerson &&
      !activeShowcase &&
      !activeWorkoutStation &&
      !activeStoreVisual?.isPhotoOpMode;
    selfRig.root.visible = !hideSelfForFpv;
    const playerWorldX = activeInterior ? interiorPlayer.x : to3dX(selfAvatar.x);
    const playerWorldZ = activeInterior ? interiorPlayer.z : to3dZ(selfAvatar.y);
    const playerYaw = activeInterior ? interiorPlayer.yaw : selfAvatar.yaw;
    const effectiveGroundY = activeInterior ? 0 : selfGroundY;

    const activeCarry =
      activeInterior && !activeWorkoutStation && !interiorPlayer.seatedStation && !activeShowcase
        ? (activeStoreVisual?.carry ?? null)
        : null;
    syncStoreCarryProp(activeCarry, activeStoreVisual?.carryItemCount ?? 0);
    syncTableFoodProps(
      interiorPlayer.seatedStation,
      activeStoreVisual?.tableItems ?? [],
      Boolean(activeStoreVisual?.tableHasEmptyTray),
      Boolean(activeStoreVisual?.tableHasLaptop),
    );
    const storeActionSec =
      activeStoreVisual?.activeAction ? (nowMs - storeActionStartMs) / 1000 : 0;

    let yawDelta = playerYaw - prevPlayerYaw;
    while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
    while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
    const playerTurnRate = Math.max(-1, Math.min(1, yawDelta / Math.max(0.008, dt) / 6));
    prevPlayerYaw = playerYaw;

    selfRig.root.position.set(playerWorldX, effectiveGroundY, playerWorldZ);
    selfRig.root.rotation.y = hideSelfForFpv ? fpCam.yaw : playerYaw;
    selfRig.updatePose({
      isMoving: selfAvatar.isMoving,
      isSprinting: selfAvatar.isSprinting,
      walkPhase: selfAvatar.walkPhase,
      jumpY: selfAvatar.jumpY,
      jumpVy: selfAvatar.jumpVy,
      landingSquash: selfLandingSquash,
      turnRate: playerTurnRate,
      isSittingDesk: !activeInterior && Boolean(selfAvatar.sittingAtDeskUserId),
      isSittingSpot: activeInterior
        ? interiorPlayer.seatedStation
          ? "lounge"
          : null
        : selfAvatar.sittingSpot,
      activeEmote: selfEmote,
      showcaseAnim: activeShowcase?.anim ?? null,
      showcaseTime: showcaseSec,
      workoutPose: activeWorkoutPose,
      carryKind: activeCarry,
      storeAction: activeStoreVisual?.activeAction ?? null,
      storeActionTime: storeActionSec,
      nowSec,
      dt,
      reducedMotion,
    });
    if (!hideSelfForFpv) {
      const liveSelf = state.memberById.get(currentUser.id);
      labelAnchorsScratch.push({
        id: currentUser.id,
        worldX: playerWorldX,
        worldY: effectiveGroundY + 1.82 + selfAvatar.jumpY,
        worldZ: playerWorldZ,
        firstName: selfAvatar.firstName,
        avatarUrl: selfAvatar.avatarUrl,
        isSelf: true,
        isOnline: true,
        isClockedIn: liveSelf?.shiftStatus === "clocked_in",
        chatText:
          selfAvatar.chatText && wallNowMs < selfAvatar.chatExpiresAt
            ? selfAvatar.chatText
            : null,
        emote: selfEmote,
      });
    }

    if (activeInterior) {
      activeInterior.animate(nowSec, dt, interiorPlayer.x, interiorPlayer.z, reducedMotion);
      labelAnchorsScratch.push({
        id: `keeper-${activeInterior.shopId}`,
        worldX: activeInterior.keeperPos.x,
        worldY: 1.82,
        worldZ: activeInterior.keeperPos.z,
        firstName: activeInterior.keeperName,
        avatarUrl: null,
        isSelf: false,
        isOnline: true,
        isClockedIn: true,
        chatText:
          keeperChatText && wallNowMs < keeperChatExpiresAt ? keeperChatText : null,
        emote: null,
      });
      for (const [id, rig] of avatarRigs.entries()) {
        if (id !== currentUser.id) rig.root.visible = false;
      }
    } else {
      for (const [id, rig] of avatarRigs.entries()) {
        if (id !== currentUser.id) rig.root.visible = true;
      }
    }

    if (!activeInterior) {
      for (const remote of remoteAvatarsRef.current.values()) {
        activeRigIdsScratch.add(remote.userId);
        const dx = remote.targetX - remote.x;
        const dy = remote.targetY - remote.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.8) {
          const factor = Math.min(1, dt * 11);
          remote.x += dx * factor;
          remote.y += dy * factor;
          remote.isMoving = dist > 2.5;
          remote.walkPhase += dt * 12.5;
          remote.yaw = Math.atan2(dx, dy);
        } else {
          remote.isMoving = false;
        }

        const remoteEmote =
          remote.emote && wallNowMs < remote.emoteExpiresAt ? remote.emote : null;
        const remoteGroundY = getGroundElevation(remote.x, remote.y);
        const rig = getOrCreateRig(remote.userId, remote.style);
        rig.root.position.set(to3dX(remote.x), remoteGroundY, to3dZ(remote.y));
        rig.root.rotation.y = remote.sittingAtDeskUserId ? Math.PI : remote.yaw;
        rig.updatePose({
          isMoving: remote.isMoving,
          isSprinting: false,
          walkPhase: remote.walkPhase,
          jumpY: 0,
          isSittingDesk: Boolean(remote.sittingAtDeskUserId),
          isSittingSpot: remote.sittingSpot,
          activeEmote: remoteEmote,
          nowSec,
          dt,
          reducedMotion,
        });

        const snap = state.memberById.get(remote.userId);
        labelAnchorsScratch.push({
          id: remote.userId,
          worldX: rig.root.position.x,
          worldY: remoteGroundY + 1.82,
          worldZ: rig.root.position.z,
          firstName: remote.firstName,
          avatarUrl: remote.avatarUrl,
          isSelf: false,
          isOnline: true,
          isClockedIn: snap?.shiftStatus === "clocked_in",
          chatText:
            remote.chatText && wallNowMs < remote.chatExpiresAt
              ? remote.chatText
              : null,
          emote: remoteEmote,
        });
      }

      for (const desk of state.desks) {
        if (!desk.memberId || activeRigIdsScratch.has(desk.memberId)) continue;
        const m = state.memberById.get(desk.memberId);
        if (!m || m.shiftStatus !== "clocked_in") continue;
        activeRigIdsScratch.add(m.id);
        const rig = getOrCreateRig(m.id, {
          shirtColor: getMemberAccentColor(m.id),
          skinColor: "#F5D0B5",
          accessory: m.percentComplete >= 100 ? "crown" : "headphones",
        });
        rig.root.position.set(to3dX(desk.seatX), OFFICE_FLOOR_Y, to3dZ(desk.seatY));
        rig.root.rotation.y = Math.PI;
        rig.updatePose({
          isMoving: false,
          isSprinting: false,
          walkPhase: 0,
          jumpY: 0,
          isSittingDesk: true,
          isSittingSpot: null,
          activeEmote: null,
          nowSec,
          reducedMotion,
        });
        labelAnchorsScratch.push({
          id: m.id,
          worldX: rig.root.position.x,
          worldY: OFFICE_FLOOR_Y + 1.76,
          worldZ: rig.root.position.z,
          firstName: m.firstName,
          avatarUrl: m.avatarUrl,
          isSelf: false,
          isOnline: false,
          isClockedIn: true,
          chatText: null,
          emote: null,
        });
      }

      for (const [id, rig] of avatarRigs.entries()) {
        if (!activeRigIdsScratch.has(id)) {
          scene.remove(rig.root);
          rig.dispose();
          avatarRigs.delete(id);
        }
      }
    }

    if (!activeInterior) {
      for (const led of room.serverLeds) {
        led.mesh.visible = Math.sin(nowSec * led.speed + led.phase) > -0.25;
      }
      if (room.reviewBeacon.visible && !reducedMotion) {
        const pulse = 0.85 + Math.sin(nowSec * 5.2) * 0.25;
        room.reviewBeacon.scale.setScalar(pulse);
      }
      if (!reducedMotion) {
        for (const trophy of desks3d.trophies) {
          trophy.rotation.y = nowSec * 1.4;
          trophy.position.y = 0.38 + Math.sin(nowSec * 3) * 0.04;
        }
        for (const bee of shops.mascotBees) {
          bee.rotation.y = Math.sin(nowSec * 1.8) * 0.2;
          bee.position.y = 0.16 + Math.abs(Math.sin(nowSec * 3.2)) * 0.04;
        }
        if (activeQuality !== "eco") {
          room.ceilingFanPivot.rotation.y += dt * 1.15;
          for (const fan of shops.gymFanBlades) {
            fan.rotation.y += dt * 4.5;
          }
        }
      }

      steamAcc += dt;
      if (steamAcc >= 0.85) {
        steamAcc = 0;
        room.spawnSteam(1);
      }
      for (const s of room.steamPool) {
        if (!s.active) continue;
        s.age += dt;
        if (s.age >= s.maxAge) {
          s.active = false;
          s.mesh.visible = false;
          continue;
        }
        s.mesh.position.y += 0.55 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.z += s.vz * dt;
        const t = s.age / s.maxAge;
        s.mesh.scale.setScalar(1 + t * 1.25);
        (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.48;
      }

      outdoors.animate(nowSec, dt, currentSky.isNight, reducedMotion, playerWorldX, playerWorldZ);
    }

    vfx.update(dt, reducedMotion);

    if (rippleAge < 0.6) {
      rippleAge += dt;
      const t = Math.min(1, rippleAge / 0.6);
      rippleMesh.scale.setScalar(0.6 + t * 2.1);
      rippleMat.opacity = (1 - t) * 0.85;
    } else if (rippleMesh.visible) {
      rippleMesh.visible = false;
    }

    // Damped 3D Camera — supports Wii-Style Gym Action Camera, Close-Up Item Showcase, Interior Diorama, Orbit, Follow, Close & First-Person!
    const damp = Math.min(1, dt * 10);
    const targetFov = activeShowcase || activeWorkoutStation ? 46 : isFirstPerson ? 64 : 42;
    const targetNear = activeShowcase || activeWorkoutStation || isFirstPerson || activeInterior ? 0.25 : 0.8;
    if (Math.abs(camera.fov - targetFov) > 0.15 || Math.abs(camera.near - targetNear) > 0.02) {
      camera.fov += (targetFov - camera.fov) * damp;
      camera.near = targetNear;
      camera.updateProjectionMatrix();
    }

    if (activeWorkoutStation && activeWorkoutPose) {
      const spec = GYM_MINIGAME_SPECS[activeWorkoutPose.kind];
      const camX = playerWorldX + spec.cameraOffset[0];
      const camY = spec.cameraOffset[1];
      const camZ = playerWorldZ + spec.cameraOffset[2];
      camera.position.lerp(desiredTargetScratch.set(camX, camY, camZ), Math.min(1, dt * 7));
      desiredTargetScratch.set(
        playerWorldX + spec.cameraLookOffset[0],
        spec.cameraLookOffset[1],
        playerWorldZ + spec.cameraLookOffset[2],
      );
      orbit.lookAt.lerp(desiredTargetScratch, Math.min(1, dt * 9));
      camera.lookAt(orbit.lookAt);
    } else if (activeInterior && activeStoreVisual?.isPhotoOpMode) {
      // Dedicated Jabili Bee Photo-Op Stage camera framing both your villager & Jabili Bee!
      camera.position.lerp(
        desiredTargetScratch.set(playerWorldX - 1.05, 1.66, playerWorldZ + 2.55),
        Math.min(1, dt * 7),
      );
      desiredTargetScratch.set(playerWorldX + 0.7, 1.04, playerWorldZ);
      orbit.lookAt.lerp(desiredTargetScratch, Math.min(1, dt * 9));
      camera.lookAt(orbit.lookAt);
    } else if (activeShowcase) {
      const heroCamX = playerWorldX + Math.sin(showcaseSec * 0.45) * 0.45;
      const heroCamY = effectiveGroundY + 1.58;
      const heroCamZ = activeInterior
        ? Math.min(activeInterior.bounds.maxZ + 0.1, playerWorldZ + 2.95)
        : playerWorldZ + 3.15;
      camera.position.lerp(desiredTargetScratch.set(heroCamX, heroCamY, heroCamZ), Math.min(1, dt * 7));
      desiredTargetScratch.set(playerWorldX, effectiveGroundY + 1.18, playerWorldZ + 0.12);
      orbit.lookAt.lerp(desiredTargetScratch, Math.min(1, dt * 10));
      camera.lookAt(orbit.lookAt);
    } else if (isFirstPerson) {
      fpCam.yaw += (fpCam.targetYaw - fpCam.yaw) * Math.min(1, dt * 14);
      fpCam.pitch += (fpCam.targetPitch - fpCam.pitch) * Math.min(1, dt * 14);
      const isSeated = activeInterior
        ? Boolean(interiorPlayer.seatedStation)
        : Boolean(selfAvatar.sittingAtDeskUserId || selfAvatar.sittingSpot);
      const walkBob =
        selfAvatar.isMoving && !reducedMotion && !isSeated
          ? Math.abs(Math.sin(selfAvatar.walkPhase)) * 0.055
          : 0;
      const eyeY = effectiveGroundY + (isSeated ? 0.94 : 1.32) + selfAvatar.jumpY + walkBob;
      const cosP = Math.cos(fpCam.pitch);

      camera.position.set(playerWorldX, eyeY, playerWorldZ);
      desiredTargetScratch.set(
        playerWorldX + Math.sin(fpCam.yaw) * cosP * 6,
        eyeY + Math.sin(fpCam.pitch) * 6,
        playerWorldZ + Math.cos(fpCam.yaw) * cosP * 6,
      );
      camera.lookAt(desiredTargetScratch);
    } else {
      const isArriving = !activeInterior && arrivalEndMs > nowMs;
      const zoomDamp = isArriving
        ? Math.min(1, dt * (2.6 + ((nowMs - arrivalStartMs) / 1650) * 3.5))
        : Math.min(1, dt * 12);
      orbit.yaw += (orbit.targetYaw - orbit.yaw) * (isArriving ? zoomDamp : damp);
      orbit.pitch += (orbit.targetPitch - orbit.pitch) * (isArriving ? zoomDamp : damp);
      const modeDist =
        state.cameraMode === "close"
          ? Math.min(orbit.targetDistance, 7.6)
          : orbit.targetDistance;
      orbit.distance += (modeDist - orbit.distance) * zoomDamp;

      if (state.cameraMode === "orbit") {
        if (activeInterior) desiredTargetScratch.set(0, 1.0, activeInterior.cameraConfig.orbitLookZ);
        else desiredTargetScratch.set(0, 0.7, 1.4);
      } else {
        desiredTargetScratch.set(playerWorldX, effectiveGroundY + 1.05, playerWorldZ);
      }
      orbit.lookAt.lerp(desiredTargetScratch, damp);

      const horiz = Math.cos(orbit.pitch) * orbit.distance;
      camera.position.set(
        orbit.lookAt.x + Math.sin(orbit.yaw) * horiz,
        orbit.lookAt.y + Math.sin(orbit.pitch) * orbit.distance,
        orbit.lookAt.z + Math.cos(orbit.yaw) * horiz,
      );
      camera.lookAt(orbit.lookAt);
    }

    renderer.render(scene, camera);
    if (!notifiedReady) {
      notifiedReady = true;
      state.onReady?.();
    }
    projector.sync(three, camera, viewW, viewH, labelAnchorsScratch);

    rafId = window.requestAnimationFrame(frame);
  }

  function handleVisibilityChange() {
    if (document.visibilityState === "hidden") {
      clearTransientInputs();
      return;
    }
    if (document.visibilityState === "visible" && isViewportVisible && rafId === 0) {
      prevMs = performance.now();
      rafId = window.requestAnimationFrame(frame);
    }
  }
  document.addEventListener("visibilitychange", handleVisibilityChange);

  rafId = window.requestAnimationFrame(frame);

  return {
    handle,
    updateState(next) {
      const prevMood = state.skyMood;
      const prevQuality = state.renderSettings.quality;
      const prevCorkCount = state.corkboardCount;
      const prevUnread = state.unreadNotificationsCount;
      const prevPending = state.pendingReviewCount;
      const prevDesks = state.desks;
      const prevMembers = state.members;
      const wasModalOpen = state.isModalOpen;
      state = next;
      selfAvatar.style = next.selfStyle;

      if (next.isModalOpen && !wasModalOpen) {
        clearTransientInputs();
      }
      if (next.desks !== prevDesks) {
        hitboxGrid = buildWorldHitboxGrid(next.desks);
        outdoorPathfinder = new WorldPathfinder(
          hitboxGrid,
          OUTDOOR_WORLD_BOUNDS,
          20,
          AVATAR_RADIUS,
        );
      }
      if (next.members !== prevMembers) {
        for (const m of next.members) {
          desks3d.updateDeskStatus(m.id, m.shiftStatus);
        }
      }
      if (next.unreadNotificationsCount !== prevUnread) {
        outdoors.setMailboxUnread(next.unreadNotificationsCount > 0);
      }
      if (next.pendingReviewCount !== prevPending) {
        room.reviewBeacon.visible = next.isAdmin && next.pendingReviewCount > 0;
      }
      if (next.renderSettings.quality !== prevQuality) {
        applyRenderQuality(next.renderSettings.quality);
        if (activeInterior) applyInteriorLighting(activeInterior);
        else applySkyMood(next.skyMood);
      } else if (next.skyMood !== prevMood) {
        if (activeInterior) currentSky = getSkyPalette(next.skyMood);
        else applySkyMood(next.skyMood);
      }
      if (next.corkboardCount !== prevCorkCount) {
        room.syncCorkCount(next.corkboardCount);
      }
    },
    destroy() {
      isDestroyed = true;
      interiorLoadToken += 1;
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearTransientInputs);
      projector.dispose();

      endShowcase();
      teardownInterior();
      envCache.dispose();
      vfx.dispose();
      for (const rig of avatarRigs.values()) rig.dispose();
      avatarRigs.clear();
      avatarKit.dispose();

      // Deduplicated exhaustive VRAM sweep (handles Mesh + InstancedMesh + emissiveMap!)
      disposeObject3DTree(three, scene, false);

      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
