import type * as THREE from "three";
import {
  aabbFromCenter,
  aabbFromRect,
  circleHitbox,
  SpatialHitboxGrid,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import {
  MOBY_GYM_INTERIOR_BOUNDS,
  toInteriorWorldBounds,
} from "@/lib/world/layout";
import {
  createThreeAvatarRig,
  type AvatarSharedKit,
} from "@/lib/world/three-avatar";
import {
  createCedarSlatTexture,
  createCharcoalBrickTexture,
  createCircularEmblemTexture,
  createExitMatTexture,
  createGymTimerTexture,
  createGymTurfTexture,
  createShopBoardTexture,
  createShopFloorTileTexture,
} from "@/lib/world/three-textures";
import {
  createHitProxyKit,
  disposeObject3DTree,
  makeFrontSignBox as makeFrontPanel,
} from "@/lib/world/three-utils";
import type {
  BuiltShopInterior,
  ShopInteriorStation,
} from "@/lib/world/three-shop-interiors";
import type {
  GymWorkoutLiveState,
  WorldGraphicsQuality,
} from "@/lib/world/types";

export const MOBY_GYM_META = {
  shopId: "gym" as const,
  title: "Moby Gym",
  keeperName: "Coach Marcus",
  greeting:
    "Welcome to Moby Gym! Hit the squat rack, sprint the turf, or grab a shake at the bar!",
};

export const MOBY_GYM_CAMERA_CONFIG = {
  defaultDist: 14.5,
  compactDist: 13.2,
  minDist: 4.5,
  maxDist: 24.0,
  shadowSpan: 11.5,
  shadowFar: 42,
  orbitLookZ: -0.3,
} as const;

/**
 * Pure geometry-matched Moby Gym interior hitboxes & stations (exported for deterministic unit tests).
 */
export function buildMobyGymLayoutData(): {
  hitboxes: WorldHitbox[];
  stations: ShopInteriorStation[];
} {
  const hitboxes: WorldHitbox[] = [
    // Reception & Protein Juice Bar (North-Center)
    aabbFromRect(-2.8, -6.4, 5.6, 2.02),
    // NW Olympic Squat Cage + Bench & Plate Storage Tree + Chalk Bucket
    aabbFromRect(-7.52, -5.85, 2.04, 1.85),
    circleHitbox(-4.45, -5.85, 0.42),
    circleHitbox(-8.35, -5.65, 0.34),
    // West Mirror Wall 2-Tier Dumbbell Rack + 2 Adjustable Free-Weight Benches
    aabbFromRect(-8.85, -1.65, 0.85, 4.3),
    aabbFromCenter(-6.2, -0.55, 1.48, 0.66),
    aabbFromCenter(-6.2, 1.55, 1.48, 0.66),
    // SW Mobility & Foam Roller Rack
    aabbFromCenter(-8.55, 4.7, 0.55, 1.4),
    // Center Dual-Tower Cable Crossover (wide 3.88m open center passage!)
    aabbFromCenter(-2.35, -2.15, 0.82, 1.0),
    aabbFromCenter(2.35, -2.15, 0.82, 1.0),
    // Functional Turf Push Sled + Plyo Box / Kettlebell Rack
    aabbFromCenter(0.95, 0.35, 0.85, 1.15),
    aabbFromCenter(-2.85, 1.65, 0.9, 2.35),
    // NE Lockers, Slatted Oak Bench, Water Fountain & Snake Plant
    aabbFromRect(4.35, -6.65, 4.5, 0.72),
    aabbFromCenter(6.55, -4.55, 2.4, 0.56),
    circleHitbox(8.55, -4.65, 0.38),
    circleHitbox(4.05, -6.15, 0.36),
    // East Boxing Bag, 3 Treadmills, Assault Air Bike & Concept2 Rower
    circleHitbox(7.85, -1.75, 0.34),
    aabbFromRect(6.55, -0.58, 2.35, 3.86),
    aabbFromCenter(7.65, 4.65, 1.35, 0.72),
    aabbFromCenter(4.85, 4.25, 0.68, 2.15),
    // South NFC Entry Turnstile Pillars
    aabbFromCenter(-1.85, 5.45, 0.36, 0.65),
    aabbFromCenter(1.85, 5.45, 0.36, 0.65),
  ];

  const stations: ShopInteriorStation[] = [
    {
      id: "exit-door",
      kind: "exit",
      label: "Step Outside",
      hint: "Back to OJT Island",
      interactX: 0,
      interactZ: 5.65,
    },
    {
      id: "shop-counter",
      kind: "counter",
      label: `Talk to ${MOBY_GYM_META.keeperName}`,
      hint: "Workouts & Shakes",
      interactX: 0,
      interactZ: -3.72,
    },
    {
      id: "gym-squat-bench",
      kind: "workout",
      minigameId: "squat-bench",
      label: "Barbell Bench Press",
      hint: "5-Rep Press Mini-Game",
      interactX: -4.85,
      interactZ: -4.55,
      actionX: -6.5,
      actionZ: -4.78,
      actionYaw: 0,
      unseatX: -4.85,
      unseatZ: -4.55,
    },
    {
      id: "gym-incline-press",
      kind: "workout",
      minigameId: "incline-db-press",
      label: "Incline Dumbbell Press",
      hint: "5-Rep Incline Press",
      interactX: -4.95,
      interactZ: -0.55,
      actionX: -6.28,
      actionZ: -0.55,
      actionYaw: -Math.PI * 0.5,
      unseatX: -4.95,
      unseatZ: -0.55,
    },
    {
      id: "gym-db-bench",
      kind: "workout",
      minigameId: "dumbbell-curl",
      label: "Seated Dumbbell Bicep Curls",
      hint: "L/R Curl Rhythm",
      interactX: -4.95,
      interactZ: 1.55,
      actionX: -6.48,
      actionZ: 1.55,
      actionYaw: -Math.PI * 0.5,
      unseatX: -4.95,
      unseatZ: 1.55,
    },
    {
      id: "gym-boxing-bag",
      kind: "workout",
      minigameId: "boxing-bag",
      label: "Heavy Bag Boxing",
      hint: "Jab / Cross / Hook",
      interactX: 6.75,
      interactZ: -1.75,
      actionX: 7.05,
      actionZ: -1.75,
      actionYaw: Math.PI * 0.5,
      unseatX: 6.75,
      unseatZ: -1.75,
    },
    {
      id: "gym-turf-sled",
      kind: "workout",
      minigameId: "turf-sled",
      label: "Prowler Sled Push",
      hint: "5m Turf Sprint",
      interactX: 0.95,
      interactZ: 1.65,
      actionX: 0.95,
      actionZ: 3.31,
      actionYaw: Math.PI,
      unseatX: 0.0,
      unseatZ: 1.65,
    },
    {
      id: "gym-treadmill",
      kind: "workout",
      minigameId: "treadmill-run",
      label: "Treadmill Tempo Run",
      hint: "Pace-Keeper Run",
      interactX: 5.8,
      interactZ: 1.35,
      actionX: 7.55,
      actionZ: 1.35,
      actionYaw: Math.PI * 0.5,
      unseatX: 5.8,
      unseatZ: 1.35,
    },
    {
      id: "gym-rower",
      kind: "workout",
      minigameId: "ergo-row",
      label: "Indoor Rowing Ergometer",
      hint: "Drive & Release",
      interactX: 3.95,
      interactZ: 4.25,
      actionX: 4.85,
      actionZ: 4.48,
      actionYaw: Math.PI,
      unseatX: 3.95,
      unseatZ: 4.25,
    },
    {
      id: "gym-cable-crossover",
      kind: "workout",
      minigameId: "cable-fly",
      label: "Cable Crossover Chest Fly",
      hint: "Peak Squeeze Mini-Game",
      interactX: 0,
      interactZ: -1.25,
      actionX: 0,
      actionZ: -1.78,
      actionYaw: 0,
      unseatX: 0,
      unseatZ: -1.25,
    },
    {
      id: "gym-stretch-mat",
      kind: "workout",
      minigameId: "mobility-stretch",
      label: "Mat Mobility & Balance",
      hint: "Balance Mini-Game",
      interactX: -6.8,
      interactZ: 3.35,
      actionX: -7.55,
      actionZ: 4.75,
      actionYaw: 0,
      unseatX: -6.8,
      unseatZ: 3.35,
    },
    {
      id: "gym-locker-bench",
      kind: "seat",
      label: "Rest at Locker Bench",
      hint: "Recovery & Lockers",
      interactX: 6.55,
      interactZ: -3.72,
      seatX: 6.55,
      seatZ: -4.55,
      seatYaw: 0,
      unseatX: 6.55,
      unseatZ: -3.72,
    },
  ];

  return { hitboxes, stations };
}

/**
 * Expanded, fully outfitted modern-industrial Moby Gym interior (18.4m x 13.6m):
 * Reception & Protein Bar, Olympic Squat Cage + Platform, Backlit Mirror + 24 Instanced Dumbbells,
 * Dual-Tower Cable Crossover, Emerald Sprint Turf + Push Sled, 3 Treadmills, Air Bike, Rower,
 * Boxing Bag, 8 Instanced Lockers, Stretching Mats & HVLS Fans — lazy-built & disposed cleanly!
 */
export function buildMobyGymInterior(
  three: typeof THREE,
  avatarKit: AvatarSharedKit,
  anisotropy: number,
): BuiltShopInterior {
  const root = new three.Group();
  const balancedGroup = new three.Group();
  const highGroup = new three.Group();
  root.add(balancedGroup, highGroup);

  const proxyKit = createHitProxyKit(three);
  const makeProxy = (
    kind: "counter" | "seat" | "exit" | "workout",
    id: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => proxyKit.create("interiorKind", kind, "interiorId", id, w, h, d, x, y, z);

  const { hitboxes, stations } = buildMobyGymLayoutData();
  const interactables: THREE.Object3D[] = [];
  const spinFans: THREE.Object3D[] = [];
  const dummy = new three.Object3D();

  const roomW = 18.4;
  const roomD = 13.6;
  const wallH = 4.1;
  const halfW = roomW * 0.5;
  const halfD = roomD * 0.5;

  // Shared PBR-lite industrial materials (Lambert + selective Standard -> locked 60/120 FPS!)
  const brickWallMat = new three.MeshLambertMaterial({
    map: createCharcoalBrickTexture(three, anisotropy),
  });
  const wainscotMat = new three.MeshLambertMaterial({ color: "#151C28" });
  const steelDarkMat = new three.MeshLambertMaterial({ color: "#18212F" });
  const slateMat = new three.MeshLambertMaterial({ color: "#273345" });
  const rubberMat = new three.MeshLambertMaterial({ color: "#111827" });
  const orangeMat = new three.MeshLambertMaterial({ color: "#F97316" });
  const orangeBrightMat = new three.MeshBasicMaterial({ color: "#FB923C" });
  const whiteMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const oakMat = new three.MeshLambertMaterial({ color: "#C69060" });
  const cedarMat = new three.MeshLambertMaterial({
    map: createCedarSlatTexture(three, anisotropy),
  });
  const redPlateMat = new three.MeshLambertMaterial({ color: "#DC2626" });
  const bluePlateMat = new three.MeshLambertMaterial({ color: "#2563EB" });
  const tealMat = new three.MeshLambertMaterial({ color: "#0D9488" });
  const leafMat = new three.MeshLambertMaterial({ color: "#2E8B57" });
  const screenGlowMat = new three.MeshBasicMaterial({ color: "#38BDF8" });
  const greenLedMat = new three.MeshBasicMaterial({ color: "#4ADE80" });
  const ledWhiteMat = new three.MeshBasicMaterial({ color: "#F8FAFC" });
  const chromeMat = new three.MeshStandardMaterial({
    color: "#E2E8F0",
    metalness: 0.72,
    roughness: 0.22,
  });
  const mirrorMat = new three.MeshStandardMaterial({
    color: "#CFE8F7",
    emissive: "#0284C7",
    emissiveIntensity: 0.14,
    metalness: 0.82,
    roughness: 0.1,
  });

  // 1. Heavy-Duty Speckled Rubber Gym Floor (raycast walkable surface!)
  const floorTex = createShopFloorTileTexture(three, "gym", anisotropy, 9, 6.5);
  const floorMesh = new three.Mesh(
    new three.BoxGeometry(roomW, 0.2, roomD),
    [
      steelDarkMat,
      steelDarkMat,
      new three.MeshLambertMaterial({ map: floorTex }),
      steelDarkMat,
      steelDarkMat,
      steelDarkMat,
    ],
  );
  floorMesh.position.set(0, -0.1, 0);
  floorMesh.receiveShadow = true;
  floorMesh.userData.isFloor = true;
  root.add(floorMesh);

  // 2. Industrial Brick Cutaway Diorama Walls + Steel Pilasters + South Entrance Portal
  const northWall = new three.Mesh(new three.BoxGeometry(roomW + 0.56, wallH, 0.28), brickWallMat);
  northWall.position.set(0, wallH * 0.5, -halfD - 0.14);
  northWall.receiveShadow = true;
  root.add(northWall);
  const northWain = new three.Mesh(new three.BoxGeometry(roomW, 0.96, 0.08), wainscotMat);
  northWain.position.set(0, 0.48, -halfD + 0.04);
  root.add(northWain);
  const northStripe = new three.Mesh(new three.BoxGeometry(roomW, 0.1, 0.12), orangeMat);
  northStripe.position.set(0, 0.98, -halfD + 0.06);
  root.add(northStripe);

  for (const side of [-1, 1] as const) {
    const sWall = new three.Mesh(new three.BoxGeometry(0.28, wallH, roomD), brickWallMat);
    sWall.position.set(side * (halfW + 0.14), wallH * 0.5, 0);
    sWall.receiveShadow = true;
    root.add(sWall);
    const sWain = new three.Mesh(new three.BoxGeometry(0.08, 0.96, roomD - 0.06), wainscotMat);
    sWain.position.set(side * (halfW - 0.04), 0.48, 0);
    root.add(sWain);
    const sStripe = new three.Mesh(new three.BoxGeometry(0.12, 0.1, roomD - 0.06), orangeMat);
    sStripe.position.set(side * (halfW - 0.06), 0.98, 0);
    root.add(sStripe);
  }

  // Structural Industrial Steel Wall Columns
  const colGeo = new three.BoxGeometry(0.28, wallH, 0.28);
  for (const cx of [-4.1, 4.1]) {
    const c = new three.Mesh(colGeo, steelDarkMat);
    c.position.set(cx, wallH * 0.5, -halfD + 0.1);
    root.add(c);
  }
  for (const cz of [-2.8, 3.2]) {
    for (const side of [-1, 1] as const) {
      const c = new three.Mesh(colGeo, steelDarkMat);
      c.position.set(side * (halfW - 0.1), wallH * 0.5, cz);
      root.add(c);
    }
  }

  // Low South Cutaway Sill + Wide Portal Columns + NFC Turnstile Check-In Pillars + EXIT Mat
  for (const side of [-1, 1] as const) {
    const sill = new three.Mesh(new three.BoxGeometry(7.3, 0.26, 0.24), wainscotMat);
    sill.position.set(side * 5.55, 0.13, halfD + 0.06);
    root.add(sill);
    const pCol = new three.Mesh(new three.BoxGeometry(0.32, 2.7, 0.32), orangeMat);
    pCol.position.set(side * 1.78, 1.35, halfD + 0.06);
    root.add(pCol);
    // NFC Turnstile Gate Pillars flanking wide entry corridor
    const turnBody = new three.Mesh(new three.BoxGeometry(0.28, 0.95, 0.58), slateMat);
    turnBody.position.set(side * 1.85, 0.475, 5.45);
    turnBody.castShadow = true;
    root.add(turnBody);
    const tapPad = new three.Mesh(new three.BoxGeometry(0.16, 0.04, 0.18), greenLedMat);
    tapPad.position.set(side * 1.85, 0.97, 5.56);
    root.add(tapPad);
  }
  const exitHeader = new three.Mesh(new three.BoxGeometry(3.88, 0.28, 0.34), orangeMat);
  exitHeader.position.set(0, 2.75, halfD + 0.06);
  root.add(exitHeader);

  const exitMatTex = createExitMatTexture(three, "#F97316", anisotropy);
  const exitMat = new three.Mesh(
    new three.BoxGeometry(2.75, 0.03, 1.1),
    [
      steelDarkMat,
      steelDarkMat,
      new three.MeshLambertMaterial({ map: exitMatTex }),
      steelDarkMat,
      steelDarkMat,
      steelDarkMat,
    ],
  );
  exitMat.position.set(0, 0.015, MOBY_GYM_INTERIOR_BOUNDS.exitThresholdZ);
  root.add(exitMat);
  const exitProxy = makeProxy("exit", "exit-door", 3.0, 1.5, 1.3, 0, 0.75, 6.08);
  root.add(exitProxy);
  interactables.push(exitProxy);

  // Twin Bright Warm-Neutral Gym Ceiling Key Lights (crisp illumination across all 18.4m!)
  const keyLightL = new three.PointLight("#FFF6E8", 2.2, 34, 0.95);
  keyLightL.position.set(-4.4, 3.75, -0.4);
  const keyLightR = new three.PointLight("#FFF6E8", 2.2, 34, 0.95);
  keyLightR.position.set(4.4, 3.75, -0.4);
  root.add(keyLightL, keyLightR);

  // 3. NORTH-CENTER: Reception & Protein Juice Bar + Coach Marcus + Moby Emblem + HIIT Timer
  const keeperPos = { x: 0, z: -5.85 };
  const keeperRig = createThreeAvatarRig(
    three,
    avatarKit,
    { shirtColor: "#F97316", skinColor: "#DDA982", accessory: "headphones" },
    { apronColor: "#1E293B", hideBackpack: true },
  );
  keeperRig.root.position.set(keeperPos.x, 0, keeperPos.z);
  root.add(keeperRig.root);

  const barBase = new three.Mesh(new three.BoxGeometry(5.4, 1.02, 0.96), cedarMat);
  barBase.position.set(0, 0.51, -4.95);
  barBase.castShadow = true;
  root.add(barBase);
  const barTop = new three.Mesh(new three.BoxGeometry(5.58, 0.1, 1.12), steelDarkMat);
  barTop.position.set(0, 1.06, -4.95);
  root.add(barTop);
  const barKick = new three.Mesh(new three.BoxGeometry(5.46, 0.14, 1.0), orangeMat);
  barKick.position.set(0, 0.12, -4.95);
  root.add(barKick);

  // POS Tablet, Commercial Smoothie Blender, Protein Tubs & Towel Stack
  const posStand = new three.Mesh(new three.BoxGeometry(0.42, 0.3, 0.24), slateMat);
  posStand.position.set(0.95, 1.26, -4.92);
  root.add(posStand);
  const posScr = new three.Mesh(new three.PlaneGeometry(0.34, 0.22), screenGlowMat);
  posScr.position.set(0.95, 1.3, -4.79);
  root.add(posScr);

  const blenderBase = new three.Mesh(new three.BoxGeometry(0.26, 0.22, 0.26), slateMat);
  blenderBase.position.set(-1.35, 1.22, -4.95);
  root.add(blenderBase);
  const blenderJar = new three.Mesh(
    new three.CylinderGeometry(0.11, 0.08, 0.34, 10),
    new three.MeshBasicMaterial({ color: "#E0F2FE", transparent: true, opacity: 0.55 }),
  );
  blenderJar.position.set(-1.35, 1.5, -4.95);
  root.add(blenderJar);

  const tubGeo = new three.CylinderGeometry(0.12, 0.12, 0.28, 12);
  for (const [tx, mat] of [
    [-2.25, orangeMat],
    [-1.92, bluePlateMat],
    [-1.62, redPlateMat],
  ] as const) {
    const tub = new three.Mesh(tubGeo, mat);
    tub.position.set(tx, 1.25, -5.0);
    balancedGroup.add(tub);
  }
  const towelStack = new three.Mesh(new three.BoxGeometry(0.55, 0.26, 0.4), whiteMat);
  towelStack.position.set(2.05, 1.24, -4.95);
  balancedGroup.add(towelStack);

  // Backlit Moby Gym Board, Circular Moby Barbell Emblem & Glowing Digital HIIT Wall Timer!
  const gymMenuTex = createShopBoardTexture(three, {
    header: "MOBY GYM · STRENGTH & FUEL",
    rows: [
      ["Barbell Bench Press", "+15 STR"],
      ["Incline Dumbbell Press", "+14 CHEST"],
      ["Prowler Sled Push", "+18 PWR"],
      ["Moby Whey Protein Shake", "+20 NRG"],
    ],
    bg: "#0F172A",
    headerBg: "#F97316",
    accent: "#FB923C",
    textColor: "#F8FAFC",
    anisotropy,
  });
  const gymBoard = makeFrontPanel(three, 4.5, 1.55, 0.14, gymMenuTex, orangeMat, 0.34);
  gymBoard.position.set(0, 2.58, -halfD + 0.12);
  root.add(gymBoard);

  const mobyEmblemTex = createCircularEmblemTexture(three, "moby-gym", anisotropy);
  const mobyDisc = new three.Mesh(
    new three.CircleGeometry(0.76, 26),
    new three.MeshStandardMaterial({
      map: mobyEmblemTex,
      emissive: "#FFFFFF",
      emissiveMap: mobyEmblemTex,
      emissiveIntensity: 0.32,
      roughness: 0.3,
    }),
  );
  mobyDisc.position.set(-3.15, 2.62, -halfD + 0.12);
  root.add(mobyDisc);

  const timerTex = createGymTimerTexture(three, anisotropy);
  const timerBoard = makeFrontPanel(three, 1.85, 0.68, 0.12, timerTex, slateMat, 0.55);
  timerBoard.position.set(3.2, 2.75, -halfD + 0.12);
  root.add(timerBoard);

  const counterProxy = makeProxy("counter", "shop-counter", 5.8, 2.4, 2.35, 0, 1.2, -5.2);
  root.add(counterProxy);
  interactables.push(counterProxy);

  // 4. NORTH-WEST: Olympic Lifting Platform + 4-Post Squat Cage + Plate Tree + Chalk Stand
  const platX = -6.5;
  const platZ = -4.65;
  const platOak = new three.Mesh(new three.BoxGeometry(1.55, 0.04, 2.65), oakMat);
  platOak.position.set(platX, 0.02, platZ);
  platOak.receiveShadow = true;
  root.add(platOak);
  for (const sx of [-1.3, 1.3]) {
    const dropPad = new three.Mesh(new three.BoxGeometry(1.05, 0.045, 2.65), rubberMat);
    dropPad.position.set(platX + sx, 0.022, platZ);
    dropPad.receiveShadow = true;
    root.add(dropPad);
  }
  const platTrim = new three.Mesh(new three.BoxGeometry(3.7, 0.03, 2.72), orangeMat);
  platTrim.position.set(platX, 0.015, platZ);
  root.add(platTrim);

  // Heavy 4-Post Power Cage
  const cageX = -6.5;
  const cageZ = -5.1;
  const postGeo = new three.BoxGeometry(0.12, 2.55, 0.12);
  for (const [rx, rz] of [
    [-0.86, -0.62],
    [0.86, -0.62],
    [-0.86, 0.62],
    [0.86, 0.62],
  ] as const) {
    const p = new three.Mesh(postGeo, steelDarkMat);
    p.position.set(cageX + rx, 1.29, cageZ + rz);
    p.castShadow = true;
    root.add(p);
  }
  // Top Crossmembers & Chin-Up Bar + Orange Safety Spotter Arms
  for (const rz of [-0.62, 0.62]) {
    const topBar = new three.Mesh(new three.BoxGeometry(1.84, 0.1, 0.1), steelDarkMat);
    topBar.position.set(cageX, 2.52, cageZ + rz);
    root.add(topBar);
  }
  for (const rx of [-0.86, 0.86]) {
    const sideTop = new three.Mesh(new three.BoxGeometry(0.1, 0.1, 1.34), steelDarkMat);
    sideTop.position.set(cageX + rx, 2.52, cageZ);
    root.add(sideTop);
    const safety = new three.Mesh(new three.BoxGeometry(0.08, 0.08, 1.24), orangeMat);
    safety.position.set(cageX + rx, 0.92, cageZ);
    root.add(safety);
  }
  // Animated Loaded Olympic Barbell Group with Color-Coded IWF Bumper Plates (Red 25kg + Blue 20kg)
  const olyBarGroup = new three.Group();
  olyBarGroup.position.set(cageX, 1.38, cageZ - 0.45);
  const olyBar = new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 2.45, 8), chromeMat);
  olyBar.rotation.z = Math.PI / 2;
  olyBarGroup.add(olyBar);
  const plate25Geo = new three.CylinderGeometry(0.3, 0.3, 0.075, 16);
  const plate20Geo = new three.CylinderGeometry(0.27, 0.27, 0.065, 16);
  for (const dir of [-1, 1]) {
    const pRed = new three.Mesh(plate25Geo, redPlateMat);
    pRed.rotation.z = Math.PI / 2;
    pRed.position.x = dir * 0.98;
    olyBarGroup.add(pRed);
    const pBlue = new three.Mesh(plate20Geo, bluePlateMat);
    pBlue.rotation.z = Math.PI / 2;
    pBlue.position.x = dir * 1.08;
    olyBarGroup.add(pBlue);
  }
  root.add(olyBarGroup);
  // Bench inside Squat Cage
  const squatBenchPad = new three.Mesh(new three.BoxGeometry(0.52, 0.14, 1.48), orangeMat);
  squatBenchPad.position.set(cageX, 0.48, cageZ + 0.35);
  squatBenchPad.castShadow = true;
  root.add(squatBenchPad);
  const squatBenchLeg = new three.Mesh(new three.BoxGeometry(0.36, 0.42, 1.12), steelDarkMat);
  squatBenchLeg.position.set(cageX, 0.22, cageZ + 0.35);
  root.add(squatBenchLeg);

  const squatProxy = makeProxy("workout", "gym-squat-bench", 2.4, 2.2, 2.2, cageX, 1.1, cageZ + 0.1);
  root.add(squatProxy);
  interactables.push(squatProxy);

  // Plate Storage Tree (-4.45, -5.85) & Chalk Bucket Stand (-8.35, -5.65)
  const treePost = new three.Mesh(new three.CylinderGeometry(0.06, 0.08, 1.35, 8), steelDarkMat);
  treePost.position.set(-4.45, 0.68, -5.85);
  root.add(treePost);
  for (const [py, r, mat] of [
    [0.34, 0.28, redPlateMat],
    [0.72, 0.24, bluePlateMat],
    [1.06, 0.2, orangeMat],
  ] as const) {
    const pl = new three.Mesh(new three.CylinderGeometry(r, r, 0.14, 14), mat);
    pl.rotation.z = Math.PI / 2;
    pl.position.set(-4.45, py, -5.85);
    balancedGroup.add(pl);
  }
  const chalkStand = new three.Mesh(new three.CylinderGeometry(0.2, 0.16, 0.9, 10), slateMat);
  chalkStand.position.set(-8.35, 0.45, -5.65);
  balancedGroup.add(chalkStand);
  const chalkBowl = new three.Mesh(new three.CylinderGeometry(0.22, 0.18, 0.08, 10), whiteMat);
  chalkBowl.position.set(-8.35, 0.92, -5.65);
  balancedGroup.add(chalkBowl);

  // 5. WEST WALL: Full-Length Backlit Mirror Wall + 24 Instanced Dumbbells + 2 Adjustable Benches
  const mirrorFrame = new three.Mesh(new three.BoxGeometry(0.1, 2.58, 5.56), steelDarkMat);
  mirrorFrame.position.set(-halfW + 0.08, 2.02, 0.5);
  root.add(mirrorFrame);
  const mirrorGlass = new three.Mesh(new three.BoxGeometry(0.06, 2.4, 5.38), mirrorMat);
  mirrorGlass.position.set(-halfW + 0.12, 2.02, 0.5);
  root.add(mirrorGlass);
  for (const mz of [-1.3, 2.3]) {
    const mullion = new three.Mesh(new three.BoxGeometry(0.08, 2.46, 0.07), steelDarkMat);
    mullion.position.set(-halfW + 0.14, 2.02, mz);
    root.add(mullion);
  }

  // 2-Tier Commercial Steel Dumbbell Rack + 24 Instanced Urethane Dumbbells (only 2 draw calls!)
  const dbRack = new three.Mesh(new three.BoxGeometry(0.68, 0.88, 4.18), slateMat);
  dbRack.position.set(-8.45, 0.44, 0.5);
  dbRack.castShadow = true;
  root.add(dbRack);
  const dbHandlesInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.022, 0.022, 0.24, 6),
    chromeMat,
    24,
  );
  const dbHeadsInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.08, 0.08, 0.075, 6),
    rubberMat,
    48,
  );
  let dbIdx = 0;
  let headIdx = 0;
  for (let tier = 0; tier < 2; tier += 1) {
    for (let i = 0; i < 12; i += 1) {
      const dz = -1.42 + i * 0.35;
      const dy = tier === 0 ? 0.54 : 0.94;
      const dx = tier === 0 ? -8.28 : -8.46;
      const weightScale = 0.82 + (i / 11) * 0.48;
      dummy.position.set(dx, dy, dz);
      dummy.rotation.set(0, 0, Math.PI / 2);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dbHandlesInst.setMatrixAt(dbIdx, dummy.matrix);
      dbIdx += 1;
      for (const side of [-1, 1]) {
        dummy.position.set(dx + side * 0.11, dy, dz);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.scale.set(weightScale, 1, weightScale);
        dummy.updateMatrix();
        dbHeadsInst.setMatrixAt(headIdx, dummy.matrix);
        headIdx += 1;
      }
    }
  }
  dbHandlesInst.instanceMatrix.needsUpdate = true;
  dbHeadsInst.instanceMatrix.needsUpdate = true;
  root.add(dbHandlesInst, dbHeadsInst);

  // 2 Commercial Free-Weight Benches facing the Mirror Wall (Incline Press + Flat Curl Bench)
  const adjBaseGeo = new three.BoxGeometry(1.26, 0.36, 0.44);
  const adjSeatGeo = new three.BoxGeometry(0.5, 0.11, 0.44);
  const adjBackGeo = new three.BoxGeometry(0.78, 0.11, 0.44);
  for (const [bz, incline] of [
    [-0.55, 0.52],
    [1.55, 0],
  ] as const) {
    const bLeg = new three.Mesh(adjBaseGeo, steelDarkMat);
    bLeg.position.set(-6.2, 0.18, bz);
    root.add(bLeg);
    const bSeat = new three.Mesh(adjSeatGeo, orangeMat);
    bSeat.position.set(-6.54, 0.42, bz);
    root.add(bSeat);
    const backPivot = new three.Group();
    backPivot.position.set(-6.29, 0.42, bz);
    backPivot.rotation.z = incline;
    const bBack = new three.Mesh(adjBackGeo, orangeMat);
    bBack.position.set(0.39, 0, 0);
    bBack.castShadow = true;
    backPivot.add(bBack);
    root.add(backPivot);
    if (incline > 0) {
      const strut = new three.Mesh(new three.BoxGeometry(0.08, 0.46, 0.12), steelDarkMat);
      strut.position.set(-5.78, 0.44, bz);
      strut.rotation.z = -0.32;
      root.add(strut);
    }
  }
  const inclineProxy = makeProxy("workout", "gym-incline-press", 1.75, 1.2, 1.15, -6.2, 0.6, -0.55);
  const dbBenchProxy = makeProxy("workout", "gym-db-bench", 1.75, 1.2, 1.15, -6.2, 0.6, 1.55);
  root.add(inclineProxy, dbBenchProxy);
  interactables.push(inclineProxy, dbBenchProxy);

  // 6. SOUTH-WEST: Stretching & Mobility Mats + Foam Roller Rack + Wall Motivation Board
  for (const [mx, mat] of [
    [-7.55, tealMat],
    [-6.05, slateMat],
  ] as const) {
    const yogaMat = new three.Mesh(new three.BoxGeometry(1.05, 0.03, 2.05), mat);
    yogaMat.position.set(mx, 0.015, 4.75);
    yogaMat.receiveShadow = true;
    root.add(yogaMat);
  }
  const mobRack = new three.Mesh(new three.BoxGeometry(0.46, 0.95, 1.32), steelDarkMat);
  mobRack.position.set(-8.55, 0.475, 4.7);
  balancedGroup.add(mobRack);
  const rollerGeo = new three.CylinderGeometry(0.08, 0.08, 0.48, 10);
  for (const [rz, mat] of [
    [4.3, orangeMat],
    [4.7, tealMat],
    [5.1, bluePlateMat],
  ] as const) {
    const roll = new three.Mesh(rollerGeo, mat);
    roll.position.set(-8.52, 1.05, rz);
    balancedGroup.add(roll);
  }
  const posterTex = createShopBoardTexture(three, {
    header: "MOBY HOUSE RULES",
    rows: [
      ["1. Re-rack your plates", "ALWAYS"],
      ["2. Wipe benches after", "CLEAN"],
      ["3. Turf lane = Sled/HIIT", "GO HARD"],
      ["4. Log 486h OJT shifts", "SHIP IT"],
    ],
    bg: "#111827",
    headerBg: "#1E293B",
    accent: "#F97316",
    textColor: "#E2E8F0",
    anisotropy,
  });
  const westPoster = makeFrontPanel(three, 2.4, 1.2, 0.08, posterTex, orangeMat, 0.16);
  westPoster.rotation.y = Math.PI / 2;
  westPoster.position.set(-halfW + 0.08, 2.25, 4.65);
  balancedGroup.add(westPoster);

  const stretchProxy = makeProxy("workout", "gym-stretch-mat", 2.6, 0.9, 2.2, -6.8, 0.45, 4.75);
  root.add(stretchProxy);
  interactables.push(stretchProxy);

  // 7. CENTER: Dual-Tower Cable Crossover + Emerald Functional Sprint Turf + Prowler Sled + Plyo/KB Rack
  const cableZ = -2.15;
  const cableStacks: THREE.Mesh[] = [];
  const cablePulleys: THREE.Mesh[] = [];
  for (const sx of [-2.35, 2.35]) {
    const tower = new three.Mesh(new three.BoxGeometry(0.76, 2.55, 0.88), steelDarkMat);
    tower.position.set(sx, 1.275, cableZ);
    tower.castShadow = true;
    root.add(tower);
    const stack = new three.Mesh(new three.BoxGeometry(0.42, 0.72, 0.24), orangeMat);
    stack.position.set(sx, 0.68, cableZ + 0.36);
    root.add(stack);
    cableStacks.push(stack);
    const guide = new three.Mesh(new three.CylinderGeometry(0.025, 0.025, 2.3, 7), chromeMat);
    guide.position.set(sx + (sx < 0 ? 0.38 : -0.38), 1.25, cableZ);
    root.add(guide);
    const pulley = new three.Mesh(new three.BoxGeometry(0.16, 0.22, 0.18), orangeMat);
    pulley.position.set(sx + (sx < 0 ? 0.38 : -0.38), 1.55, cableZ);
    root.add(pulley);
    cablePulleys.push(pulley);
  }
  const cableBridge = new three.Mesh(new three.BoxGeometry(5.35, 0.16, 0.32), steelDarkMat);
  cableBridge.position.set(0, 2.5, cableZ);
  cableBridge.castShadow = true;
  root.add(cableBridge);
  const bridgeAccent = new three.Mesh(new three.BoxGeometry(4.2, 0.06, 0.36), orangeMat);
  bridgeAccent.position.set(0, 2.5, cableZ);
  root.add(bridgeAccent);
  // Dynamic steel cable lines rendered only while playing Cable Crossover Chest Fly
  const unitCableGeo = new three.CylinderGeometry(0.012, 0.012, 1, 6);
  unitCableGeo.rotateX(Math.PI / 2);
  unitCableGeo.translate(0, 0, 0.5);
  const cableLineL = new three.Mesh(unitCableGeo, chromeMat);
  const cableLineR = new three.Mesh(unitCableGeo, chromeMat);
  cableLineL.visible = false;
  cableLineR.visible = false;
  root.add(cableLineL, cableLineR);
  const cableProxy = makeProxy("workout", "gym-cable-crossover", 5.2, 2.5, 1.3, 0, 1.25, cableZ);
  root.add(cableProxy);
  interactables.push(cableProxy);

  // Emerald Sprint Turf Strip with crisp 1M..5M white yardage markings!
  const turfTex = createGymTurfTexture(three, anisotropy);
  const turfMesh = new three.Mesh(
    new three.PlaneGeometry(3.15, 5.8),
    new three.MeshLambertMaterial({ map: turfTex }),
  );
  turfMesh.rotation.x = -Math.PI / 2;
  turfMesh.position.set(0, 0.016, 1.45);
  turfMesh.receiveShadow = true;
  root.add(turfMesh);

  // Weighted Prowler Push Sled at (0.95, 0.35) — upright orange push poles on the South (+Z) rear end!
  const sledGroup = new three.Group();
  sledGroup.position.set(0.95, 0.02, 0.35);
  for (const sx of [-0.32, 0.32]) {
    const ski = new three.Mesh(new three.BoxGeometry(0.12, 0.06, 1.05), steelDarkMat);
    ski.position.set(sx, 0.03, 0);
    sledGroup.add(ski);
    const pole = new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 0.98, 8), orangeMat);
    pole.position.set(sx, 0.52, 0.36);
    sledGroup.add(pole);
  }
  const sledDeck = new three.Mesh(new three.BoxGeometry(0.76, 0.08, 0.72), slateMat);
  sledDeck.position.set(0, 0.1, 0);
  sledGroup.add(sledDeck);
  const sledPlate = new three.Mesh(new three.CylinderGeometry(0.26, 0.26, 0.14, 14), orangeMat);
  sledPlate.position.set(0, 0.22, 0.08);
  sledGroup.add(sledPlate);
  root.add(sledGroup);
  const sledProxy = makeProxy("workout", "gym-turf-sled", 1.5, 1.2, 2.0, 0.95, 0.6, 0.35);
  root.add(sledProxy);
  interactables.push(sledProxy);

  // 3-Step Wood Plyo Jump Boxes + 6 Instanced Kettlebells at (-2.85, 1.65)
  const plyo1 = new three.Mesh(new three.BoxGeometry(0.66, 0.62, 0.66), oakMat);
  plyo1.position.set(-2.85, 0.31, 0.95);
  plyo1.castShadow = true;
  root.add(plyo1);
  const plyo2 = new three.Mesh(new three.BoxGeometry(0.52, 0.44, 0.52), oakMat);
  plyo2.position.set(-2.85, 0.22, 1.65);
  plyo2.castShadow = true;
  root.add(plyo2);
  const kbStand = new three.Mesh(new three.BoxGeometry(0.58, 0.34, 0.85), steelDarkMat);
  kbStand.position.set(-2.85, 0.17, 2.38);
  root.add(kbStand);
  const kbInst = new three.InstancedMesh(
    new three.SphereGeometry(0.12, 8, 7),
    rubberMat,
    6,
  );
  for (let k = 0; k < 6; k += 1) {
    dummy.position.set(
      -2.98 + (k % 2) * 0.26,
      0.44,
      2.1 + Math.floor(k / 2) * 0.28,
    );
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1.15, 1);
    dummy.updateMatrix();
    kbInst.setMatrixAt(k, dummy.matrix);
  }
  kbInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(kbInst);

  // 8. NORTH-EAST: 8 Instanced Matte-Black Industrial Lockers + Slatted Oak Bench + Water Refill + Plant
  const lockerInst = new three.InstancedMesh(
    new three.BoxGeometry(0.5, 2.08, 0.56),
    slateMat,
    8,
  );
  lockerInst.castShadow = true;
  const lockerBadgeInst = new three.InstancedMesh(
    new three.BoxGeometry(0.18, 0.1, 0.04),
    orangeMat,
    8,
  );
  for (let l = 0; l < 8; l += 1) {
    const lx = 4.65 + l * 0.55;
    dummy.position.set(lx, 1.04, -6.32);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    lockerInst.setMatrixAt(l, dummy.matrix);

    dummy.position.set(lx, 1.82, -6.03);
    dummy.updateMatrix();
    lockerBadgeInst.setMatrixAt(l, dummy.matrix);
  }
  lockerInst.instanceMatrix.needsUpdate = true;
  lockerBadgeInst.instanceMatrix.needsUpdate = true;
  root.add(lockerInst, lockerBadgeInst);

  // Slatted Oak & Black-Pipe Locker Bench (SITTABLE!)
  const lBenchTop = new three.Mesh(new three.BoxGeometry(2.36, 0.09, 0.5), oakMat);
  lBenchTop.position.set(6.55, 0.45, -4.55);
  lBenchTop.castShadow = true;
  root.add(lBenchTop);
  for (const bx of [5.65, 7.45]) {
    const bLeg = new three.Mesh(new three.BoxGeometry(0.1, 0.44, 0.44), steelDarkMat);
    bLeg.position.set(bx, 0.22, -4.55);
    root.add(bLeg);
  }
  const lockerBenchProxy = makeProxy("seat", "gym-locker-bench", 2.5, 0.9, 0.85, 6.55, 0.45, -4.55);
  root.add(lockerBenchProxy);
  interactables.push(lockerBenchProxy);

  // Cold-Water Refill Station (8.55, -4.65) + Biophilic Snake Plant (4.05, -6.15)
  const fountainBody = new three.Mesh(new three.BoxGeometry(0.52, 1.35, 0.46), slateMat);
  fountainBody.position.set(8.55, 0.675, -4.65);
  balancedGroup.add(fountainBody);
  const fountainNiche = new three.Mesh(new three.BoxGeometry(0.32, 0.36, 0.08), screenGlowMat);
  fountainNiche.position.set(8.29, 1.05, -4.65);
  balancedGroup.add(fountainNiche);

  const pot = new three.Mesh(new three.CylinderGeometry(0.24, 0.19, 0.42, 10), steelDarkMat);
  pot.position.set(4.05, 0.21, -6.15);
  balancedGroup.add(pot);
  for (let s = -1; s <= 1; s += 1) {
    const blade = new three.Mesh(new three.BoxGeometry(0.09, 0.72, 0.04), leafMat);
    blade.position.set(4.05 + s * 0.09, 0.72, -6.15);
    blade.rotation.z = s * 0.14;
    balancedGroup.add(blade);
  }

  // 9. EAST WALL: Boxing Corner + 3 Commercial Treadmills + Assault Air Bike + Concept2 Rower
  const gantry = new three.Mesh(new three.BoxGeometry(1.5, 0.12, 0.12), steelDarkMat);
  gantry.position.set(8.45, 2.88, -1.75);
  root.add(gantry);
  const bagPivot = new three.Group();
  bagPivot.position.set(7.85, 2.82, -1.75);
  const bagChain = new three.Mesh(new three.CylinderGeometry(0.02, 0.02, 0.6, 6), chromeMat);
  bagChain.position.y = -0.3;
  bagPivot.add(bagChain);
  const heavyBag = new three.Mesh(new three.CapsuleGeometry(0.24, 1.02, 7, 12), redPlateMat);
  heavyBag.position.y = -1.25;
  heavyBag.castShadow = true;
  bagPivot.add(heavyBag);
  const bagBand = new three.Mesh(new three.CylinderGeometry(0.245, 0.245, 0.16, 12), orangeMat);
  bagBand.position.y = -1.0;
  bagPivot.add(bagBand);
  root.add(bagPivot);
  const bagProxy = makeProxy("workout", "gym-boxing-bag", 1.2, 2.4, 1.2, 7.85, 1.4, -1.75);
  root.add(bagProxy);
  interactables.push(bagProxy);

  // 3 Commercial Treadmills along East Wall (shared geometries -> minimal buffers!)
  const tmDeckGeo = new three.BoxGeometry(2.15, 0.16, 0.98);
  const tmBeltGeo = new three.BoxGeometry(1.85, 0.03, 0.74);
  const tmPostGeo = new three.CylinderGeometry(0.038, 0.038, 1.24, 8);
  const tmHeadGeo = new three.BoxGeometry(0.28, 0.44, 0.92);
  const tmScrGeo = new three.PlaneGeometry(0.68, 0.28);
  for (const tz of [0.0, 1.35, 2.7]) {
    const deck = new three.Mesh(tmDeckGeo, slateMat);
    deck.position.set(7.72, 0.08, tz);
    deck.castShadow = true;
    root.add(deck);
    const belt = new three.Mesh(tmBeltGeo, rubberMat);
    belt.position.set(7.6, 0.175, tz);
    root.add(belt);
    for (const oz of [-0.42, 0.42]) {
      const post = new three.Mesh(tmPostGeo, orangeMat);
      post.position.set(8.52, 0.7, tz + oz);
      root.add(post);
    }
    const head = new three.Mesh(tmHeadGeo, steelDarkMat);
    head.position.set(8.5, 1.3, tz);
    head.rotation.z = 0.32;
    root.add(head);
    const scr = new three.Mesh(tmScrGeo, screenGlowMat);
    scr.rotation.y = -Math.PI / 2;
    scr.position.set(8.35, 1.33, tz);
    root.add(scr);
  }
  const treadmillProxy = makeProxy("workout", "gym-treadmill", 2.4, 1.6, 3.8, 7.72, 0.8, 1.35);
  root.add(treadmillProxy);
  interactables.push(treadmillProxy);
  // Scrolling rubber tread stripes on middle treadmill for vivid pace feedback
  const tmBeltStripes: THREE.Mesh[] = [];
  const stripeGeo = new three.BoxGeometry(0.06, 0.01, 0.66);
  for (let i = 0; i < 3; i += 1) {
    const stMesh = new three.Mesh(stripeGeo, slateMat);
    stMesh.position.set(6.85 + i * 0.52, 0.194, 1.35);
    root.add(stMesh);
    tmBeltStripes.push(stMesh);
  }

  // Assault Air Bike (7.65, 4.65) with Spinning Fan Wheel!
  const bikeBase = new three.Mesh(new three.BoxGeometry(1.24, 0.12, 0.58), steelDarkMat);
  bikeBase.position.set(7.65, 0.06, 4.65);
  root.add(bikeBase);
  const airWheel = new three.Group();
  airWheel.position.set(7.22, 0.56, 4.65);
  const wheelCage = new three.Mesh(new three.TorusGeometry(0.32, 0.05, 8, 16), orangeMat);
  airWheel.add(wheelCage);
  const wheelSpoke = new three.Mesh(new three.BoxGeometry(0.56, 0.06, 0.04), slateMat);
  const wheelSpoke2 = new three.Mesh(new three.BoxGeometry(0.06, 0.56, 0.04), slateMat);
  airWheel.add(wheelSpoke, wheelSpoke2);
  root.add(airWheel);
  const bikeSeat = new three.Mesh(new three.BoxGeometry(0.28, 0.1, 0.24), slateMat);
  bikeSeat.position.set(8.08, 0.86, 4.65);
  root.add(bikeSeat);
  const bikeSeatPost = new three.Mesh(new three.CylinderGeometry(0.035, 0.035, 0.74, 7), chromeMat);
  bikeSeatPost.position.set(8.08, 0.45, 4.65);
  root.add(bikeSeatPost);

  // Concept2-Style Indoor Rowing Machine (4.85, 4.25) — SITTABLE!
  const rowRail = new three.Mesh(new three.BoxGeometry(0.22, 0.1, 1.98), chromeMat);
  rowRail.position.set(4.85, 0.26, 4.3);
  root.add(rowRail);
  const rowFlywheel = new three.Mesh(new three.CylinderGeometry(0.32, 0.32, 0.18, 16), steelDarkMat);
  rowFlywheel.rotation.z = Math.PI / 2;
  rowFlywheel.position.set(4.85, 0.52, 3.42);
  rowFlywheel.castShadow = true;
  root.add(rowFlywheel);
  const rowAccent = new three.Mesh(new three.TorusGeometry(0.26, 0.035, 7, 16), orangeMat);
  rowAccent.rotation.y = Math.PI / 2;
  rowAccent.position.set(4.95, 0.52, 3.42);
  root.add(rowAccent);
  const rowSeat = new three.Mesh(new three.BoxGeometry(0.36, 0.08, 0.32), orangeMat);
  rowSeat.position.set(4.85, 0.36, 4.48);
  root.add(rowSeat);
  const rowHandle = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.42, 7), chromeMat);
  rowHandle.rotation.z = Math.PI / 2;
  rowHandle.position.set(4.85, 0.66, 3.74);
  root.add(rowHandle);
  const rowChain = new three.Mesh(unitCableGeo, chromeMat);
  rowChain.position.set(4.85, 0.56, 3.45);
  rowChain.scale.set(1, 1, 0.3);
  root.add(rowChain);
  const rowerProxy = makeProxy("workout", "gym-rower", 1.1, 0.9, 2.2, 4.85, 0.45, 4.25);
  root.add(rowerProxy);
  interactables.push(rowerProxy);

  // 10. OVERHEAD INDUSTRIAL ARCHITECTURE (Steel Roof Trusses, Linear LED Bars, Neon & Twin HVLS Fans!)
  const trussGeo = new three.BoxGeometry(roomW, 0.22, 0.22);
  for (const tz of [-3.6, 0.2, 3.8]) {
    const truss = new three.Mesh(trussGeo, steelDarkMat);
    truss.position.set(0, 3.92, tz);
    balancedGroup.add(truss);
  }
  const ledBarGeo = new three.BoxGeometry(4.8, 0.07, 0.18);
  for (const [lx, lz] of [
    [-4.5, -2.0],
    [4.5, -2.0],
    [-4.5, 2.2],
    [4.5, 2.2],
  ] as const) {
    const bar = new three.Mesh(ledBarGeo, ledWhiteMat);
    bar.position.set(lx, 3.74, lz);
    highGroup.add(bar);
  }
  // High-tier glowing orange neon strips framing the West mirror & North/East walls!
  const neonW = new three.Mesh(new three.BoxGeometry(0.08, 0.08, 5.56), orangeBrightMat);
  neonW.position.set(-halfW + 0.14, 3.42, 0.5);
  const neonN = new three.Mesh(new three.BoxGeometry(10.5, 0.08, 0.08), orangeBrightMat);
  neonN.position.set(0, 3.68, -halfD + 0.14);
  const neonE = new three.Mesh(new three.BoxGeometry(0.08, 0.08, 5.4), orangeBrightMat);
  neonE.position.set(halfW - 0.14, 3.42, 1.2);
  highGroup.add(neonW, neonN, neonE);

  // Twin Spinning Industrial HVLS Ceiling Fans (High tier)
  const fanBladeGeo = new three.BoxGeometry(3.1, 0.04, 0.24);
  for (const fx of [-3.6, 3.6]) {
    const hub = new three.Group();
    hub.position.set(fx, 3.65, 0.2);
    const b1 = new three.Mesh(fanBladeGeo, slateMat);
    const b2 = new three.Mesh(fanBladeGeo, slateMat);
    b2.rotation.y = Math.PI / 2;
    const cap = new three.Mesh(new three.CylinderGeometry(0.18, 0.18, 0.12, 10), orangeMat);
    hub.add(b1, b2, cap);
    highGroup.add(hub);
    spinFans.push(hub);
  }

  const hitboxGrid = new SpatialHitboxGrid(
    hitboxes,
    toInteriorWorldBounds(MOBY_GYM_INTERIOR_BOUNDS),
    2.0,
  );

  let activeQuality: WorldGraphicsQuality = "balanced";
  let bagSwingAngle = 0;
  let bagSwingVel = 0;
  let lastImpactSeq = 0;

  function setQuality(quality: WorldGraphicsQuality) {
    activeQuality = quality;
    balancedGroup.visible = quality !== "eco";
    highGroup.visible = quality === "high";
  }

  const cableTargetScratch = new three.Vector3();

  function orientCable(line: THREE.Mesh, ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    line.visible = true;
    line.position.set(ax, ay, az);
    cableTargetScratch.set(bx, by, bz);
    line.lookAt(cableTargetScratch);
    const dist = Math.hypot(bx - ax, by - ay, bz - az);
    line.scale.set(1, 1, Math.max(0.05, dist));
  }

  function applyWorkoutPose(workout: GymWorkoutLiveState | null, dt: number) {
    // Reset all animated equipment smoothly back to rest position when idle
    if (!workout) {
      olyBarGroup.position.x += (cageX - olyBarGroup.position.x) * Math.min(1, dt * 10);
      olyBarGroup.position.y += (1.38 - olyBarGroup.position.y) * Math.min(1, dt * 10);
      olyBarGroup.position.z += (cageZ - 0.45 - olyBarGroup.position.z) * Math.min(1, dt * 10);
      sledGroup.position.z += (0.35 - sledGroup.position.z) * Math.min(1, dt * 6);
      rowSeat.position.z += (4.48 - rowSeat.position.z) * Math.min(1, dt * 8);
      rowHandle.position.set(4.85, 0.66, 3.74);
      orientCable(rowChain, 4.85, 0.56, 3.45, 4.85, 0.66, 3.74);
      cableLineL.visible = false;
      cableLineR.visible = false;
      for (const s of cableStacks) s.position.y += (0.68 - s.position.y) * Math.min(1, dt * 10);
      for (const p of cablePulleys) p.position.y += (1.55 - p.position.y) * Math.min(1, dt * 10);
      lastImpactSeq = 0;
      return;
    }

    cableLineL.visible = false;
    cableLineR.visible = false;

    if (workout.kind === "squat-bench") {
      // Barbell Bench Press: real 3D Olympic barbell lowers to chest & presses to lockout right in the villager's hands!
      const lift = Math.max(0, Math.min(1, workout.phase));
      const targetY = 0.96 + lift * 0.3;
      const targetZ = -4.98;
      olyBarGroup.position.x += (cageX - olyBarGroup.position.x) * Math.min(1, dt * 16);
      olyBarGroup.position.y += (targetY - olyBarGroup.position.y) * Math.min(1, dt * 18);
      olyBarGroup.position.z += (targetZ - olyBarGroup.position.z) * Math.min(1, dt * 16);
    } else if (workout.kind === "boxing-bag") {
      if (workout.impactSeq !== lastImpactSeq) {
        lastImpactSeq = workout.impactSeq;
        bagSwingVel = 4.5 + workout.intensity * 4.0;
      }
    } else if (workout.kind === "turf-sled") {
      // Prowler Sled Push: sled & villager sprint together North across 5M turf with hands gripping the orange poles!
      const sledZ = 2.65 - Math.max(0, Math.min(1, workout.trackProgress)) * 3.4;
      sledGroup.position.z += (sledZ - sledGroup.position.z) * Math.min(1, dt * 12);
      return { overridePlayerPos: { x: 0.95, z: sledGroup.position.z + 0.66 } };
    } else if (workout.kind === "ergo-row") {
      // Indoor Rowing Ergometer: villager glides cleanly ON TOP of the Concept2 seat while pulling the handle & chain!
      const pull = Math.max(0, Math.min(1, workout.phase));
      const targetSeatZ = 4.04 + pull * 0.52;
      rowSeat.position.z += (targetSeatZ - rowSeat.position.z) * Math.min(1, dt * 14);
      const handleZ = rowSeat.position.z - 0.38 + pull * 0.24;
      const handleY = 0.72 + pull * 0.08;
      rowHandle.position.set(4.85, handleY, handleZ);
      orientCable(rowChain, 4.85, 0.56, 3.45, 4.85, handleY, handleZ);
      rowAccent.rotation.x += dt * (4 + workout.intensity * 10);
      return { overridePlayerPos: { x: 4.85, z: rowSeat.position.z } };
    } else if (workout.kind === "cable-fly") {
      // Cable Crossover Chest Fly: live taut steel cables pull both weight stacks UP as arms sweep inward!
      const sq = Math.max(0, Math.min(1, workout.phase));
      const pulleyY = 1.55 - sq * 0.22;
      for (const s of cableStacks) s.position.y = 0.68 + sq * 0.88;
      for (const p of cablePulleys) p.position.y = pulleyY;
      const handX = 0.54 - sq * 0.38;
      const handY = 0.92 + sq * 0.06;
      const handZ = -1.78 + 0.14 + sq * 0.24;
      orientCable(cableLineL, -1.97, pulleyY, cableZ, -handX, handY, handZ);
      orientCable(cableLineR, 1.97, pulleyY, cableZ, handX, handY, handZ);
    } else if (workout.kind === "treadmill-run") {
      const beltSpeed = 0.65 + workout.intensity * 2.1;
      for (const stMesh of tmBeltStripes) {
        stMesh.position.x -= beltSpeed * dt;
        if (stMesh.position.x < 6.72) stMesh.position.x += 1.56;
      }
      airWheel.rotation.z -= dt * (4 + workout.intensity * 10);
    }
  }

  function animate(
    nowSec: number,
    dt: number,
    playerX: number,
    playerZ: number,
    reducedMotion: boolean,
  ) {
    const desiredYaw = Math.atan2(playerX - keeperPos.x, playerZ - keeperPos.z);
    let diff = desiredYaw - keeperRig.root.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    keeperRig.root.rotation.y += diff * Math.min(1, dt * 6);

    const dist = Math.hypot(playerX - keeperPos.x, playerZ - keeperPos.z);
    keeperRig.updatePose({
      isMoving: false,
      isSprinting: false,
      walkPhase: 0,
      jumpY: 0,
      isSittingDesk: false,
      isSittingSpot: null,
      activeEmote: dist < 4.2 ? "wave" : null,
      nowSec,
      reducedMotion,
    });

    // Spring-damper physics on the heavy punching bag (recoils realistically on punches!)
    if (!reducedMotion) {
      const springAccel = -26 * bagSwingAngle - 4.2 * bagSwingVel;
      bagSwingVel += springAccel * dt;
      bagSwingAngle = Math.max(-0.55, Math.min(0.55, bagSwingAngle + bagSwingVel * dt));
      const idleSway = activeQuality === "high" ? Math.sin(nowSec * 1.9) * 0.035 : 0;
      bagPivot.rotation.z = bagSwingAngle + idleSway;

      if (activeQuality !== "eco") {
        airWheel.rotation.z -= dt * 2.2;
      }
      if (activeQuality === "high") {
        for (const f of spinFans) f.rotation.y += dt * 2.8;
      }
    }
  }

  function dispose() {
    keeperRig.dispose();
    disposeObject3DTree(three, root);
  }

  return {
    shopId: "gym",
    meta: MOBY_GYM_META,
    bounds: MOBY_GYM_INTERIOR_BOUNDS,
    cameraConfig: MOBY_GYM_CAMERA_CONFIG,
    root,
    floorMesh,
    interactables,
    hitboxes,
    hitboxGrid,
    stations,
    keeperRig,
    keeperPos,
    keeperName: MOBY_GYM_META.keeperName,
    sceneBg: "#151E2E",
    fogColor: "#151E2E",
    ambientHex: "#F1F5F9",
    ambientIntensity: 1.08,
    hemiSkyHex: "#E0F2FE",
    hemiGroundHex: "#475569",
    hemiIntensity: 1.38,
    sunIntensity: 1.38,
    setQuality,
    applyWorkoutPose,
    animate,
    dispose,
  };
}
