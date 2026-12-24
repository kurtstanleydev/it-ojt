import type * as THREE from "three";
import { createFpsEngineRuntime } from "@/lib/world/engine/engine-fps";
import { createDrsState } from "@/lib/world/engine/dynamic-resolution";
import { createPathTrailAndRipple } from "@/lib/world/engine/engine-path-trail";
import type {
  EngineContext,
  StartThreeOfficeEngineOptions,
} from "@/lib/world/engine/engine-types";
import { WorldLabelProjector } from "@/lib/world/label-projector";
import {
  AVATAR_RADIUS,
  buildWorldHitboxGrid,
  getGroundElevation,
  OUTDOOR_WORLD_BOUNDS,
  SHOP_INTERIOR_BOUNDS,
} from "@/lib/world/layout";
import { buildTownNpcs } from "@/lib/world/npc/town-npcs";
import { WorldPathfinder } from "@/lib/world/pathfinding";
import { getSkyPalette } from "@/lib/world/sky";
import {
  createAvatarSharedKit,
  type ThreeAvatarRig,
} from "@/lib/world/three-avatar";
import type { buildThreeDesks } from "@/lib/world/three-desks";
import type { createProceduralEnvCache } from "@/lib/world/three-graphics";
import type { buildThreeIslandOutdoors } from "@/lib/world/three-outdoors";
import {
  to3dX,
  to3dZ,
  type buildThreeOfficeRoom,
} from "@/lib/world/three-room";
import type { buildThreeTownShops } from "@/lib/world/three-town-shops";
import { createDeskShowcaseCameraOut } from "@/lib/world/studio/desk-showcase-camera";
import { createWorldVfxSystem } from "@/lib/world/three-vfx";
import { createMotoMontageCameraOut } from "@/lib/world/vehicles/moto-montage";
import type { WorldAvatarState } from "@/lib/world/types";

export interface EngineSceneDeps {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  envCache: ReturnType<typeof createProceduralEnvCache>;
  camera: THREE.PerspectiveCamera;
  ambientLight: THREE.AmbientLight;
  hemiLight: THREE.HemisphereLight;
  sunLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  outdoorRoot: THREE.Group;
  outdoors: ReturnType<typeof buildThreeIslandOutdoors>;
  room: ReturnType<typeof buildThreeOfficeRoom>;
  desks3d: ReturnType<typeof buildThreeDesks>;
  shops: ReturnType<typeof buildThreeTownShops>;
  allHitProxies: THREE.Object3D[];
  floorTargets: THREE.Object3D[];
  reducedMotion: boolean;
  isCompactDevice: boolean;
  maxAniso: number;
  viewW: number;
  viewH: number;
}

export function createInitialEngineContext(
  options: StartThreeOfficeEngineOptions,
  deps: EngineSceneDeps,
): EngineContext {
  const {
    three,
    container,
    labelsHost,
    currentUser,
    initialSpawn,
    remoteAvatarsRef,
    initialState,
  } = options;
  const { scene, reducedMotion, isCompactDevice } = deps;

  const hitboxGrid = buildWorldHitboxGrid(initialState.desks);
  const outdoorPathfinder = new WorldPathfinder(
    hitboxGrid,
    OUTDOOR_WORLD_BOUNDS,
    28,
    AVATAR_RADIUS,
  );

  const { rippleMat, rippleMesh, pathTrailDummy, pathTrailInst } =
    createPathTrailAndRipple(three, scene);
  const vfx = createWorldVfxSystem(three, scene);
  const avatarKit = createAvatarSharedKit(three);
  const townNpcs = buildTownNpcs(three, deps.outdoorRoot, avatarKit);
  deps.allHitProxies.push(...townNpcs.interactables);

  const selfAvatar: WorldAvatarState = {
    userId: currentUser.id,
    fullName: currentUser.fullName,
    firstName: currentUser.firstName,
    avatarUrl: currentUser.avatarUrl,
    x: initialSpawn.x,
    y: initialSpawn.y,
    targetX: initialSpawn.x,
    targetY: initialSpawn.y,
    vx: 0,
    vy: 0,
    lastNetMs: 0,
    facing: "down",
    yaw: 0,
    targetYaw: 0,
    jumpY: 0,
    jumpVy: 0,
    jumpSeq: 0,
    landingSquash: 0,
    sittingAtDeskUserId: null,
    sittingSpot: null,
    activeShopId: null,
    interiorX: 0,
    interiorZ: SHOP_INTERIOR_BOUNDS.spawnZ,
    targetInteriorX: 0,
    targetInteriorZ: SHOP_INTERIOR_BOUNDS.spawnZ,
    interiorSeated: false,
    vehicleKind: null,
    vehicleModel: null,
    vehicleLean: 0,
    vehicleSpeedNorm: 0,
    chatText: null,
    chatExpiresAt: 0,
    emote: null,
    emoteExpiresAt: 0,
    isMoving: false,
    isSprinting: false,
    walkPhase: 0,
    style: initialState.selfStyle,
  };
  const selfGroundY = getGroundElevation(selfAvatar.x, selfAvatar.y);

  // Damped 3D Camera (Defaults directly onto player in cozy Follow mode + cute arrival swoop!)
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
  const arrivalStartMs = performance.now();
  const arrivalEndMs = 0;
  if (!reducedMotion) {
    // Compact arrival vantage keeps far outer-expressway chunks outside the initial swoop frustum
    orbit.distance = 21.5;
    orbit.pitch = 0.82;
    orbit.yaw = -0.22;
  }

  const currentSky = getSkyPalette(initialState.skyMood);
  const sceneBgColor = new three.Color(currentSky.sceneBg);
  const sceneFog = new three.Fog(currentSky.fogColor, 96, 255);
  scene.background = sceneBgColor;
  scene.fog = sceneFog;

  const bootNowMs = performance.now();
  return {
    three,
    container,
    labelsHost,
    currentUser,
    remoteAvatarsRef,
    reducedMotion,
    isCompactDevice,
    bootedPotato: initialState.renderSettings.quality === "potato",
    maxAniso: deps.maxAniso,
    defaultDist,
    arrivalStartMs,
    renderer: deps.renderer,
    scene,
    envCache: deps.envCache,
    camera: deps.camera,
    ambientLight: deps.ambientLight,
    hemiLight: deps.hemiLight,
    sunLight: deps.sunLight,
    rimLight: deps.rimLight,
    outdoorRoot: deps.outdoorRoot,
    outdoors: deps.outdoors,
    room: deps.room,
    desks3d: deps.desks3d,
    shops: deps.shops,
    allHitProxies: deps.allHitProxies,
    floorTargets: deps.floorTargets,
    rippleMat,
    rippleMesh,
    pathTrailDummy,
    pathTrailInst,
    vfx,
    avatarKit,
    townNpcs,
    avatarRigs: new Map<string, ThreeAvatarRig>(),
    remoteBikeMeshes: new Map(),
    selfAvatar,
    orbit,
    fpCam: { yaw: 0, targetYaw: 0, pitch: -0.05, targetPitch: -0.05 },
    desiredTargetScratch: new three.Vector3(),
    activeRigIdsScratch: new Set<string>(),
    activeRemoteBikeIdsScratch: new Set<string>(),
    labelAnchorsScratch: [],
    sceneBgColor,
    sceneFog,
    keys: new Set<string>(),
    virtualMove: { x: 0, y: 0 },
    activePointers: new Map(),
    raycaster: new three.Raycaster(),
    pointerNdc: new three.Vector2(),
    projector: new WorldLabelProjector(labelsHost),
    interiorPlayer: {
      x: 0,
      z: SHOP_INTERIOR_BOUNDS.spawnZ,
      yaw: Math.PI,
      seatedStation: null,
    },
    state: initialState,
    hitboxGrid,
    outdoorPathfinder,
    interiorPathfinder: null,
    viewW: deps.viewW,
    viewH: deps.viewH,
    activeInterior: null,
    interiorLoadToken: 0,
    isDestroyed: false,
    interiorWalkTarget: null,
    interiorExitLockedUntilMs: 0,
    interiorExitTriggered: false,
    activeWorkoutStation: null,
    activeWorkoutPose: null,
    activeBoxingPose: null,
    lastWorkoutImpactSeq: 0,
    workoutLeftProp: null,
    workoutRightProp: null,
    activeBasketballArena: null,
    activeBasketballPose: null,
    activeFullCourtFrame: null,
    lastFullCourtShakeSeq: 0,
    lastBasketballAnkleSeq: 0,
    lastBasketballZoneSeq: 0,
    lastBasketballDunkSeq: 0,
    lastBasketballBlockSeq: 0,
    lastBasketballStealSeq: 0,
    basketballCameraShake: 0,
    activeVehicle: null,
    lastVehicleHudMs: 0,
    motoMontage: null,
    montageCamScratch: createMotoMontageCameraOut(),
    activeRacquetFrame: null,
    activeBadmintonArena: null,
    racquetHandProp: null,
    racquetHandSport: null,
    racquetCameraShake: 0,
    lastRacquetImpactSeq: 0,
    lastRacquetWallSeq: 0,
    prevRacquetJumpY: 0,
    prevRacquetDashT: 0,
    racquetPoseScratch: {
      isGuest: false, vx: 0, vz: 0, walkPhase: 0, jumpY: 0, landingSquash: 0,
      swing: 0, swingKind: "drive", sideHand: 1, charge: 0, dashT: 0, dashDirX: 0, dashDirZ: -1,
      ballDx: 0, ballY: 1, ballDz: -4, awakened: false, awakenBurstT: 0, diveSlideT: 0, isSelfSet: false, tension: 0,
      emoteT: 0, bubbleActive: false,
      pointReaction: "none",
    },
    selfPoseScratch: {
      isMoving: false, isSprinting: false, walkPhase: 0, jumpY: 0, jumpVy: 0, landingSquash: 0,
      turnRate: 0, lookTargetYaw: null, isSittingDesk: false, isSittingSpot: null, activeEmote: null,
      showcaseAnim: null, showcaseTime: 0, workoutPose: null, basketballPose: null, racquetPose: null,
      vehiclePose: null, carryKind: null, storeAction: null, storeActionTime: 0, activeActivity: null,
      pickleballGlam: false, nowSec: 0, dt: 0, reducedMotion: false,
    },
    selfVehiclePoseScratch: { kind: "jeepney-passenger", lean: 0, speedNorm: 0 },
    deskPoseScratch: {
      isMoving: false, isSprinting: false, walkPhase: 0, jumpY: 0,
      isSittingDesk: true, isSittingSpot: null, activeEmote: null,
      nowSec: 0, reducedMotion: false,
    },
    activeKartArena: null,
    activeKartConfig: {},
    activeKartRace: null,
    activeKartFrame: null,
    lastKartHudMs: 0,
    kartTouch: { throttle: 0, brake: 0, drift: 0, steer: 0, useItem: false },
    fps: createFpsEngineRuntime(),
    wasPickleballGlam: false,
    activeStoreVisual: null,
    storeCarryMesh: null,
    storeCarryKey: "",
    tableFoodGroup: null,
    tableFoodKey: "",
    storeActionStartMs: 0,
    lastStoreActionSeq: 0,
    keeperChatText: null,
    keeperChatExpiresAt: 0,
    savedOutdoorOrbit: null,
    rippleAge: 1,
    lastTrailSyncDist: 0,
    selfGroundY,
    selfLandingSquash: 0,
    prevPlayerYaw: 0,
    lastReportedPosX: selfAvatar.x,
    lastReportedPosY: selfAvatar.y,
    lastReportedPosMs: 0,
    arrivalEndMs,
    notifiedReady: false,
    wasFirstPerson: initialState.cameraMode === "first-person",
    currentSky,
    baseSkyTarget: currentSky,
    skyTransition: null,
    lastWeatherSkyWetness: 0,
    drsState: createDrsState(),
    activeQuality: initialState.renderSettings.quality,
    pinchStartDist: 0,
    pinchStartZoom: defaultDist,
    walkTarget: null,
    walkStuckSec: 0,
    currentNearby: null,
    lastNearbyKey: "",
    hoveredDeskId: null,
    lastHoverRaycastMs: 0,
    steamAcc: 0,
    sprintDustAcc: 0,
    activeShowcase: null,
    activeDeskShowcase: null,
    deskShowcaseCamScratch: createDeskShowcaseCameraOut(),
    dragState: null,
    isViewportVisible: true,
    rafId: 0,
    pendingQualityRafId: 0,
    prevMs: bootNowMs,
    lastClockSyncMs: 0,
    frameCounter: 0,
    fpsFrameCount: 0,
    fpsWindowStartMs: bootNowMs,
    lastRenderMs: bootNowMs,
    lastRawRafMs: bootNowMs,
    measuredRawHz: 60,
    rawTickSamples: 0,
    rawTickSumMs: 100,
    rawMinTickMs: 100,
    framePlayerX: to3dX(selfAvatar.x),
    framePlayerZ: to3dZ(selfAvatar.y),
    frameGroundY: selfGroundY,
    frameShowcaseSec: 0,
    lastShadowAnchorX: Math.round(to3dX(selfAvatar.x) / 4) * 4,
    lastShadowAnchorZ: Math.round(to3dZ(selfAvatar.y) / 4) * 4,
    lastShadowBakeMs: 0,
    lastStepCount: 0,
    lastSpatialAudioMs: 0,
    vehicleBumpShake: 0,
    virtualThrottle: 0,
    virtualBrake: 0,
    virtualDrift: 0,
    virtualSteer: 0,
    virtualBomba: 0,
  };
}
