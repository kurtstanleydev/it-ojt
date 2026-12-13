import type * as THREE from "three";
import {
  aabbFromCenter,
  aabbFromRect,
  circleHitbox,
  SpatialHitboxGrid,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import {
  JABILI_INTERIOR_BOUNDS,
  toInteriorWorldBounds,
} from "@/lib/world/layout";
import {
  createThreeAvatarRig,
  type AvatarSharedKit,
} from "@/lib/world/three-avatar";
import {
  createCedarSlatTexture,
  createCircularEmblemTexture,
  createExitMatTexture,
  createJabiliKioskTexture,
  createJabiliMuralTexture,
  createJabiliQueueTexture,
  createPlasterWallTexture,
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

export const JABILI_META = {
  shopId: "jabili" as const,
  title: "Jabili",
  keeperName: "Chef Bee",
  greeting:
    "Welcome to Jabili! Order Chickenjoy here, or hop onto the fryer, grill, gravy bar, kiosk, or mascot stage!",
};

export const JABILI_CAMERA_CONFIG = {
  defaultDist: 14.5,
  compactDist: 13.2,
  minDist: 4.5,
  maxDist: 24.0,
  shadowSpan: 11.5,
  shadowFar: 42,
  orbitLookZ: -0.25,
} as const;

/**
 * Pure geometry-matched Jabili flagship interior hitboxes & stations (exported for deterministic tests).
 */
export function buildJabiliLayoutData(): {
  hitboxes: WorldHitbox[];
  stations: ShopInteriorStation[];
} {
  const hitboxes: WorldHitbox[] = [
    // North-Center Order & Claim Counter
    aabbFromRect(-3.2, -6.4, 6.4, 2.02),
    // NW Open Kitchen Pass: Chickenjoy Fryer, Bucket Warmer & Peach Mango Pie Oven
    aabbFromRect(-8.8, -6.45, 4.75, 1.72),
    // NE Open Kitchen Pass: Jolly Spag Vat, Yumburger Flat-Top Grill & Sundae Bar
    aabbFromRect(4.05, -6.45, 4.75, 1.72),
    // West Wing Double-Sided Family Booth 1 (center z = -1.35)
    aabbFromCenter(-7.4, -1.35, 1.82, 0.98),
    aabbFromCenter(-7.4, -2.47, 1.9, 0.24),
    aabbFromCenter(-7.4, -0.49, 1.85, 0.56),
    // West Wing Double-Sided Family Booth 2 (center z = 1.85)
    aabbFromCenter(-7.4, 1.85, 1.82, 0.98),
    aabbFromCenter(-7.4, 0.73, 1.9, 0.24),
    aabbFromCenter(-7.4, 2.71, 1.85, 0.56),
    // SW Tropical Banquette Bistro Table & Corner Planter
    circleHitbox(-6.95, 4.75, 0.52),
    aabbFromCenter(-8.55, 4.75, 0.48, 1.5),
    // Center-West Self-Order Kiosk Island
    aabbFromCenter(-2.65, 1.15, 1.68, 0.68),
    // Center-East Unlimited Gravy & Condiment Island
    aabbFromCenter(2.65, 1.15, 1.72, 0.78),
    // East Wing North: Iconic Jabili Bee Mascot Photo-Op Pedestal
    circleHitbox(7.25, -1.15, 0.88),
    // East Wing South: Jabili Kids' Birthday Party Table & Corner Tropical Planter
    circleHitbox(6.85, 2.85, 1.06),
    circleHitbox(8.35, 4.85, 0.38),
    // South Entrance Flanking Fiddle-Leaf Planters
    circleHitbox(-2.35, 5.55, 0.36),
    circleHitbox(2.35, 5.55, 0.36),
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
      label: `Order from ${JABILI_META.keeperName}`,
      hint: "Menu & Stations",
      interactX: 0,
      interactZ: -3.65,
    },
    {
      id: "jabili-fryer-station",
      kind: "workout",
      minigameId: "jabili-fryer",
      label: "Chickenjoy Fryer Drop",
      hint: "5-Batch Crisp Mini-Game",
      interactX: -6.35,
      interactZ: -3.95,
      actionX: -6.35,
      actionZ: -4.25,
      actionYaw: Math.PI,
      unseatX: -6.35,
      unseatZ: -3.85,
    },
    {
      id: "jabili-grill-station",
      kind: "workout",
      minigameId: "jabili-burger",
      label: "Yumburger Grill Flip",
      hint: "L/R Spatula Rhythm",
      interactX: 6.1,
      interactZ: -3.95,
      actionX: 6.1,
      actionZ: -4.25,
      actionYaw: Math.PI,
      unseatX: 6.1,
      unseatZ: -3.85,
    },
    {
      id: "jabili-kiosk-station",
      kind: "workout",
      minigameId: "jabili-kiosk",
      label: "Self-Order Rush",
      hint: "Touchscreen Combo",
      interactX: -2.65,
      interactZ: 2.15,
      actionX: -2.65,
      actionZ: 1.94,
      actionYaw: Math.PI,
      unseatX: -2.65,
      unseatZ: 2.35,
    },
    {
      id: "jabili-gravy-station",
      kind: "workout",
      minigameId: "jabili-gravy",
      label: "Unli Gravy Pour",
      hint: "Hold & Release Pour",
      interactX: 2.65,
      interactZ: 2.15,
      actionX: 2.65,
      actionZ: 1.96,
      actionYaw: Math.PI,
      unseatX: 2.65,
      unseatZ: 2.35,
    },
    {
      id: "jabili-tray-station",
      kind: "workout",
      minigameId: "jabili-tray",
      label: "Tray Balance Delivery",
      hint: "Balance Feast Tray",
      interactX: 0,
      interactZ: -1.35,
      actionX: 0,
      actionZ: -1.35,
      actionYaw: 0,
      unseatX: 0,
      unseatZ: -0.75,
    },
    {
      id: "jabili-mascot-station",
      kind: "workout",
      minigameId: "jabili-mascot",
      label: "Jabili Bee Dance-Off",
      hint: "Mascot Rhythm Stage",
      interactX: 5.55,
      interactZ: -1.15,
      actionX: 5.85,
      actionZ: -1.15,
      actionYaw: 0,
      unseatX: 5.45,
      unseatZ: -0.55,
    },
    {
      id: "jabili-booth-1",
      kind: "seat",
      label: "Sit at Family Booth",
      hint: "Dine-in Booth",
      interactX: -5.75,
      interactZ: -2.05,
      seatX: -7.25,
      seatZ: -2.14,
      seatYaw: 0,
      unseatX: -5.75,
      unseatZ: -2.05,
    },
    {
      id: "jabili-booth-2",
      kind: "seat",
      label: "Sit at Family Booth",
      hint: "Dine-in Booth",
      interactX: -5.75,
      interactZ: 1.15,
      seatX: -7.25,
      seatZ: 1.06,
      seatYaw: 0,
      unseatX: -5.75,
      unseatZ: 1.15,
    },
    {
      id: "jabili-booth-3",
      kind: "seat",
      label: "Sit at Tropical Corner",
      hint: "Window Banquette",
      interactX: -5.75,
      interactZ: 4.75,
      seatX: -7.95,
      seatZ: 4.75,
      seatYaw: Math.PI * 0.5,
      unseatX: -5.75,
      unseatZ: 4.75,
    },
    {
      id: "jabili-party-seat",
      kind: "seat",
      label: "Sit at Birthday Table",
      hint: "Jabili Party Zone",
      interactX: 5.45,
      interactZ: 1.65,
      seatX: 6.85,
      seatZ: 1.52,
      seatYaw: 0,
      unseatX: 5.45,
      unseatZ: 1.65,
    },
  ];

  return { hitboxes, stations };
}

/**
 * Expanded Modern-Tropical Jabili Flagship Restaurant Interior (18.4m x 13.6m):
 * Inspired by BGC flagship design — warm timber slats, crimson accents, panoramic menu boards,
 * open Chickenjoy deep-fryer & Yumburger grill pass, Peach Mango Pie oven, Self-Order Kiosks,
 * Unlimited Gravy island, double-sided Family Booths, interactive Jabili Bee Mascot Photo Stage,
 * and Kids' Birthday Party Zone — lazy-built & disposed cleanly with full Eco/Balanced/High tiers.
 */
export function buildJabiliInterior(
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

  const { hitboxes, stations } = buildJabiliLayoutData();
  const interactables: THREE.Object3D[] = [];
  const dummy = new three.Object3D();

  const roomW = 18.4;
  const roomD = 13.6;
  const wallH = 4.1;
  const halfW = roomW * 0.5;
  const halfD = roomD * 0.5;

  // Shared Modern-Tropical Flagship Materials
  const wallMat = new three.MeshLambertMaterial({
    map: createPlasterWallTexture(three, "#FFF9F2", anisotropy),
  });
  const cedarMat = new three.MeshLambertMaterial({
    map: createCedarSlatTexture(three, anisotropy),
  });
  const redMat = new three.MeshLambertMaterial({ color: "#E11D2E" });
  const deepRedMat = new three.MeshLambertMaterial({ color: "#B91C1C" });
  const yellowMat = new three.MeshLambertMaterial({ color: "#FACC15" });
  const warmGoldMat = new three.MeshLambertMaterial({ color: "#D97706" });
  const crispyMat = new three.MeshLambertMaterial({ color: "#B45309" });
  const gravyMat = new three.MeshLambertMaterial({ color: "#92400E" });
  const oakMat = new three.MeshLambertMaterial({ color: "#C69060" });
  const darkWoodMat = new three.MeshLambertMaterial({ color: "#6E472B" });
  const whiteMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const creamMat = new three.MeshLambertMaterial({ color: "#FFF8EC" });
  const darkMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const griddleMat = new three.MeshLambertMaterial({ color: "#27272A" });
  const leafMat = new three.MeshLambertMaterial({ color: "#15803D" });
  const leafBrightMat = new three.MeshLambertMaterial({ color: "#22C55E" });
  const pattyMat = new three.MeshLambertMaterial({ color: "#78350F" });
  const pinkMat = new three.MeshLambertMaterial({ color: "#FB7185" });
  const oilGlowMat = new three.MeshBasicMaterial({ color: "#F59E0B" });
  const ovenGlowMat = new three.MeshBasicMaterial({ color: "#FDBA74" });
  const warmBulbMat = new three.MeshBasicMaterial({ color: "#FFF7CC" });
  const ledGoldMat = new three.MeshBasicMaterial({ color: "#FEF08A" });
  const chromeMat = new three.MeshStandardMaterial({
    color: "#E2E8F0",
    metalness: 0.72,
    roughness: 0.22,
  });
  const glassMat = new three.MeshBasicMaterial({
    color: "#E0F2FE",
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });

  // 1. Warm Cream Flagship Tile Floor + Kitchen Quarry Apron + Center Medallion (walkable raycast floor!)
  const floorTex = createShopFloorTileTexture(three, "jabili", anisotropy, 9, 6.5);
  const floorMesh = new three.Mesh(
    new three.BoxGeometry(roomW, 0.2, roomD),
    [
      darkWoodMat,
      darkWoodMat,
      new three.MeshLambertMaterial({ map: floorTex }),
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
    ],
  );
  floorMesh.position.set(0, -0.1, 0);
  floorMesh.receiveShadow = true;
  floorMesh.userData.isFloor = true;
  root.add(floorMesh);

  // Subtle matte tile apron behind the open kitchen passes & tray pickup medallion in center promenade
  const kitchenApron = new three.Mesh(new three.PlaneGeometry(18.0, 2.5), darkMat);
  kitchenApron.rotation.x = -Math.PI / 2;
  kitchenApron.position.set(0, 0.012, -5.45);
  root.add(kitchenApron);

  const trayPadOuter = new three.Mesh(new three.CircleGeometry(0.88, 22), redMat);
  trayPadOuter.rotation.x = -Math.PI / 2;
  trayPadOuter.position.set(0, 0.016, -1.35);
  root.add(trayPadOuter);
  const trayPadInner = new three.Mesh(new three.CircleGeometry(0.66, 22), yellowMat);
  trayPadInner.rotation.x = -Math.PI / 2;
  trayPadInner.position.set(0, 0.02, -1.35);
  root.add(trayPadInner);
  const trayProxy = makeProxy("workout", "jabili-tray-station", 1.8, 1.0, 1.8, 0, 0.5, -1.35);
  root.add(trayProxy);
  interactables.push(trayProxy);

  // 2. Cutaway Modern-Tropical Diorama Walls + Instanced Vertical Oak Slats + South Entry Portal
  const northWall = new three.Mesh(new three.BoxGeometry(roomW + 0.56, wallH, 0.28), wallMat);
  northWall.position.set(0, wallH * 0.5, -halfD - 0.14);
  northWall.receiveShadow = true;
  root.add(northWall);
  const northWain = new three.Mesh(new three.BoxGeometry(roomW, 0.96, 0.08), redMat);
  northWain.position.set(0, 0.48, -halfD + 0.04);
  root.add(northWain);
  const northTrim = new three.Mesh(new three.BoxGeometry(roomW, 0.11, 0.12), yellowMat);
  northTrim.position.set(0, 1.0, -halfD + 0.06);
  root.add(northTrim);

  for (const side of [-1, 1] as const) {
    const sWall = new three.Mesh(new three.BoxGeometry(0.28, wallH, roomD), wallMat);
    sWall.position.set(side * (halfW + 0.14), wallH * 0.5, 0);
    sWall.receiveShadow = true;
    root.add(sWall);
    const sWain = new three.Mesh(new three.BoxGeometry(0.08, 0.96, roomD - 0.06), redMat);
    sWain.position.set(side * (halfW - 0.04), 0.48, 0);
    root.add(sWain);
    const sTrim = new three.Mesh(new three.BoxGeometry(0.12, 0.11, roomD - 0.06), yellowMat);
    sTrim.position.set(side * (halfW - 0.06), 1.0, 0);
    root.add(sTrim);
  }

  // Instanced Modern-Tropical Vertical Oak Wall Slats along West & East dining walls (1 draw call!)
  const wallSlatInst = new three.InstancedMesh(
    new three.BoxGeometry(0.07, 2.75, 0.12),
    oakMat,
    24,
  );
  let slatIdx = 0;
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 12; i += 1) {
      dummy.position.set(side * (halfW - 0.06), 2.45, -3.2 + i * 0.82);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      wallSlatInst.setMatrixAt(slatIdx, dummy.matrix);
      slatIdx += 1;
    }
  }
  wallSlatInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(wallSlatInst);

  // Helper: Potted Tropical Indoor Fiddle-Leaf Planter
  const potGeo = new three.CylinderGeometry(0.26, 0.21, 0.48, 10);
  const stemGeo = new three.CylinderGeometry(0.032, 0.04, 0.65, 6);
  const frondGeo = new three.SphereGeometry(0.22, 8, 7);
  function addTropicalPlanter(target: THREE.Group, px: number, pz: number) {
    const pot = new three.Mesh(potGeo, whiteMat);
    pot.position.set(px, 0.24, pz);
    pot.castShadow = true;
    target.add(pot);
    const potBand = new three.Mesh(new three.CylinderGeometry(0.265, 0.25, 0.09, 10), redMat);
    potBand.position.set(px, 0.4, pz);
    target.add(potBand);
    const stem = new three.Mesh(stemGeo, darkWoodMat);
    stem.position.set(px, 0.72, pz);
    target.add(stem);
    for (const [ox, oy, oz, mat] of [
      [0, 1.12, 0, leafMat],
      [-0.18, 0.96, 0.12, leafBrightMat],
      [0.18, 0.98, -0.1, leafMat],
      [0.05, 0.88, 0.18, leafBrightMat],
    ] as const) {
      const f = new three.Mesh(frondGeo, mat);
      f.scale.set(1.1, 0.78, 0.85);
      f.position.set(px + ox, oy, pz + oz);
      target.add(f);
    }
  }

  // Low South Cutaway Sill + Crimson/Gold Portal Arch + Twin Entrance Planters + EXIT Mat
  for (const side of [-1, 1] as const) {
    const sill = new three.Mesh(new three.BoxGeometry(7.3, 0.26, 0.24), redMat);
    sill.position.set(side * 5.55, 0.13, halfD + 0.06);
    root.add(sill);
    const pCol = new three.Mesh(new three.BoxGeometry(0.32, 2.7, 0.32), redMat);
    pCol.position.set(side * 1.78, 1.35, halfD + 0.06);
    root.add(pCol);
    const pBand = new three.Mesh(new three.BoxGeometry(0.36, 0.24, 0.36), yellowMat);
    pBand.position.set(side * 1.78, 2.22, halfD + 0.06);
    root.add(pBand);
    addTropicalPlanter(root, side * 2.35, 5.55);
  }
  const exitHeader = new three.Mesh(new three.BoxGeometry(3.88, 0.28, 0.34), yellowMat);
  exitHeader.position.set(0, 2.75, halfD + 0.06);
  root.add(exitHeader);

  const exitMatTex = createExitMatTexture(three, "#E11D2E", anisotropy);
  const exitMat = new three.Mesh(
    new three.BoxGeometry(2.75, 0.03, 1.1),
    [
      darkWoodMat,
      darkWoodMat,
      new three.MeshLambertMaterial({ map: exitMatTex }),
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
    ],
  );
  exitMat.position.set(0, 0.015, JABILI_INTERIOR_BOUNDS.exitThresholdZ);
  root.add(exitMat);
  const exitProxy = makeProxy("exit", "exit-door", 3.0, 1.5, 1.3, 0, 0.75, 6.08);
  root.add(exitProxy);
  interactables.push(exitProxy);

  // Twin Bright Appetizing Warm-Cream Restaurant Ceiling Lights
  const keyLightL = new three.PointLight("#FFF6E6", 2.1, 34, 0.95);
  keyLightL.position.set(-4.4, 3.75, -0.3);
  const keyLightR = new three.PointLight("#FFF6E6", 2.1, 34, 0.95);
  keyLightR.position.set(4.4, 3.75, -0.3);
  root.add(keyLightL, keyLightR);

  // 3. NORTH-CENTER: Order & Claim Counter + Chef Bee + Panoramic Digital Menu Boards + Queue TV
  const keeperPos = { x: 0, z: -5.85 };
  const keeperRig = createThreeAvatarRig(
    three,
    avatarKit,
    { shirtColor: "#E11D2E", skinColor: "#F5D0B5", accessory: "cap" },
    { apronColor: "#FACC15", hideBackpack: true },
  );
  keeperRig.root.position.set(keeperPos.x, 0, keeperPos.z);
  root.add(keeperRig.root);

  const counterBase = new three.Mesh(new three.BoxGeometry(6.2, 1.0, 1.0), redMat);
  counterBase.position.set(0, 0.5, -4.95);
  counterBase.castShadow = true;
  root.add(counterBase);
  const counterTop = new three.Mesh(new three.BoxGeometry(6.38, 0.1, 1.16), whiteMat);
  counterTop.position.set(0, 1.05, -4.95);
  root.add(counterTop);
  const counterRibbon = new three.Mesh(new three.BoxGeometry(6.28, 0.14, 1.04), yellowMat);
  counterRibbon.position.set(0, 0.86, -4.95);
  root.add(counterRibbon);
  const counterWoodFront = new three.Mesh(new three.BoxGeometry(5.6, 0.56, 0.06), cedarMat);
  counterWoodFront.position.set(0, 0.42, -4.43);
  balancedGroup.add(counterWoodFront);

  // Twin POS Cash Registers + Acrylic Order Divider + Soda Fountain
  for (const rx of [-1.25, 1.25]) {
    const reg = new three.Mesh(new three.BoxGeometry(0.5, 0.34, 0.38), darkMat);
    reg.position.set(rx, 1.27, -4.95);
    root.add(reg);
    const scr = new three.Mesh(new three.PlaneGeometry(0.4, 0.22), ledGoldMat);
    scr.position.set(rx, 1.31, -4.75);
    root.add(scr);
  }
  const sneezeGlass = new three.Mesh(new three.BoxGeometry(1.5, 0.42, 0.06), glassMat);
  sneezeGlass.position.set(0, 1.32, -4.58);
  balancedGroup.add(sneezeGlass);

  // Display Chickenjoy Buckets on Left Counter (Instanced!) + Soda Tower on Right
  const bucketInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.17, 0.13, 0.28, 12),
    whiteMat,
    4,
  );
  const bucketBandInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.175, 0.15, 0.1, 12),
    redMat,
    4,
  );
  const bucketPositions: ReadonlyArray<[number, number, number]> = [
    [-2.55, 1.24, -4.92],
    [-2.12, 1.24, -4.92],
    [-4.95, 1.22, -5.22],
    [-4.52, 1.22, -5.22],
  ];
  bucketPositions.forEach(([bx, by, bz], idx) => {
    dummy.position.set(bx, by, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bucketInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(bx, by + 0.02, bz);
    dummy.updateMatrix();
    bucketBandInst.setMatrixAt(idx, dummy.matrix);
  });
  bucketInst.instanceMatrix.needsUpdate = true;
  bucketBandInst.instanceMatrix.needsUpdate = true;
  root.add(bucketInst, bucketBandInst);

  const sodaTower = new three.Mesh(new three.BoxGeometry(0.84, 0.78, 0.56), darkMat);
  sodaTower.position.set(2.45, 1.49, -4.98);
  root.add(sodaTower);
  const sodaBadge = new three.Mesh(new three.BoxGeometry(0.76, 0.22, 0.06), redMat);
  sodaBadge.position.set(2.45, 1.72, -4.68);
  root.add(sodaBadge);

  // Backlit Panoramic Menu Board + Circular Smiling Bee Medallion + Live Order Queue TV!
  const menuTex = createShopBoardTexture(three, {
    header: "JABILI · BIDA ANG OJT",
    rows: [
      ["2pc Chickenjoy + Gravy", "₱165"],
      ["Jolly Spaghetti Solo", "₱62"],
      ["Peach Mango Pie", "₱48"],
      ["Yumburger + Coke Float", "₱95"],
    ],
    bg: "#FFF8EC",
    headerBg: "#E11D2E",
    accent: "#E11D2E",
    textColor: "#1E293B",
    anisotropy,
  });
  const menuBoard = makeFrontPanel(three, 4.6, 1.56, 0.14, menuTex, redMat, 0.34);
  menuBoard.position.set(0, 2.58, -halfD + 0.12);
  root.add(menuBoard);

  const beeEmbTex = createCircularEmblemTexture(three, "jabili", anisotropy);
  const beeDisc = new three.Mesh(
    new three.CircleGeometry(0.76, 26),
    new three.MeshStandardMaterial({
      map: beeEmbTex,
      emissive: "#FFFFFF",
      emissiveMap: beeEmbTex,
      emissiveIntensity: 0.28,
      roughness: 0.32,
    }),
  );
  beeDisc.position.set(-3.25, 2.62, -halfD + 0.12);
  root.add(beeDisc);

  const queueTex = createJabiliQueueTexture(three, anisotropy);
  const queueBoard = makeFrontPanel(three, 2.05, 1.02, 0.12, queueTex, darkMat, 0.45);
  queueBoard.position.set(3.45, 2.68, -halfD + 0.12);
  root.add(queueBoard);

  const counterProxy = makeProxy("counter", "shop-counter", 6.4, 2.4, 2.35, 0, 1.2, -5.2);
  root.add(counterProxy);
  interactables.push(counterProxy);

  // 4. NORTH-WEST: Open Kitchen Pass — Chickenjoy Deep Fryer + Peach Mango Pie Oven + Bucket Warmer
  const nwCounter = new three.Mesh(new three.BoxGeometry(4.65, 1.0, 1.25), chromeMat);
  nwCounter.position.set(-6.45, 0.5, -5.45);
  nwCounter.castShadow = true;
  root.add(nwCounter);
  const nwFrontStrip = new three.Mesh(new three.BoxGeometry(4.68, 0.18, 0.06), redMat);
  nwFrontStrip.position.set(-6.45, 0.86, -4.81);
  root.add(nwFrontStrip);
  // Stainless Commercial Exhaust Hood over Fryer & Oven
  const nwHood = new three.Mesh(new three.BoxGeometry(4.5, 0.62, 1.38), chromeMat);
  nwHood.position.set(-6.45, 2.95, -5.5);
  root.add(nwHood);
  const nwHoodLight = new three.Mesh(new three.BoxGeometry(3.8, 0.06, 0.2), warmBulbMat);
  nwHoodLight.position.set(-6.45, 2.62, -5.35);
  highGroup.add(nwHoodLight);

  // Deep Fryer Vat + Animated 3D Chrome Fry Basket filled with Crispy Chickenjoy!
  const fryerRim = new three.Mesh(new three.BoxGeometry(1.42, 0.12, 0.96), darkMat);
  fryerRim.position.set(-6.35, 1.04, -5.35);
  root.add(fryerRim);
  const oilSurface = new three.Mesh(new three.PlaneGeometry(1.22, 0.76), oilGlowMat);
  oilSurface.rotation.x = -Math.PI / 2;
  oilSurface.position.set(-6.35, 1.11, -5.35);
  root.add(oilSurface);

  const fryBasketGroup = new three.Group();
  fryBasketGroup.position.set(-6.35, 1.16, -5.32);
  const basketCage = new three.Mesh(new three.BoxGeometry(0.68, 0.24, 0.52), chromeMat);
  fryBasketGroup.add(basketCage);
  const basketHandle = new three.Mesh(new three.BoxGeometry(0.06, 0.05, 0.58), redMat);
  basketHandle.position.set(0, 0.14, 0.44);
  basketHandle.rotation.x = -0.25;
  fryBasketGroup.add(basketHandle);
  const drumGeo = new three.SphereGeometry(0.095, 9, 7);
  for (const [dx, dz] of [
    [-0.16, -0.08],
    [0.14, -0.06],
    [-0.08, 0.12],
    [0.16, 0.1],
  ] as const) {
    const chkn = new three.Mesh(drumGeo, crispyMat);
    chkn.scale.set(1.25, 0.82, 0.92);
    chkn.position.set(dx, 0.12, dz);
    fryBasketGroup.add(chkn);
  }
  root.add(fryBasketGroup);

  // Peach Mango Pie Deck Oven (-8.15, -5.45) with Glowing Amber Window & Golden Pies!
  const pieOven = new three.Mesh(new three.BoxGeometry(1.06, 0.96, 0.92), deepRedMat);
  pieOven.position.set(-8.15, 1.48, -5.45);
  pieOven.castShadow = true;
  root.add(pieOven);
  const pieWindow = new three.Mesh(new three.PlaneGeometry(0.76, 0.44), ovenGlowMat);
  pieWindow.position.set(-8.15, 1.54, -4.98);
  root.add(pieWindow);
  for (const px of [-8.36, -8.15, -7.94]) {
    const pie = new three.Mesh(new three.BoxGeometry(0.14, 0.08, 0.12), warmGoldMat);
    pie.position.set(px, 1.42, -5.06);
    balancedGroup.add(pie);
  }

  const fryerProxy = makeProxy("workout", "jabili-fryer-station", 2.8, 2.2, 1.8, -6.35, 1.1, -5.25);
  root.add(fryerProxy);
  interactables.push(fryerProxy);

  // 5. NORTH-EAST: Open Kitchen Pass — Yumburger Flat-Top Grill + Jolly Spag Vat + Sundae Bar
  const neCounter = new three.Mesh(new three.BoxGeometry(4.65, 1.0, 1.25), chromeMat);
  neCounter.position.set(6.45, 0.5, -5.45);
  neCounter.castShadow = true;
  root.add(neCounter);
  const neFrontStrip = new three.Mesh(new three.BoxGeometry(4.68, 0.18, 0.06), yellowMat);
  neFrontStrip.position.set(6.45, 0.86, -4.81);
  root.add(neFrontStrip);
  const neHood = new three.Mesh(new three.BoxGeometry(4.5, 0.62, 1.38), chromeMat);
  neHood.position.set(6.45, 2.95, -5.5);
  root.add(neHood);
  const neHoodLight = new three.Mesh(new three.BoxGeometry(3.8, 0.06, 0.2), warmBulbMat);
  neHoodLight.position.set(6.45, 2.62, -5.35);
  highGroup.add(neHoodLight);

  // Flat-Top Griddle + Animated Left & Right Flipping Yumburger Patties!
  const griddle = new three.Mesh(new three.BoxGeometry(1.75, 0.1, 0.88), griddleMat);
  griddle.position.set(6.1, 1.05, -5.32);
  root.add(griddle);
  const pattyGeo = new three.CylinderGeometry(0.16, 0.16, 0.06, 12);
  const pattyLeft = new three.Mesh(pattyGeo, pattyMat);
  pattyLeft.position.set(5.72, 1.13, -5.26);
  const pattyRight = new three.Mesh(pattyGeo, pattyMat);
  pattyRight.position.set(6.48, 1.13, -5.26);
  const pattyMid = new three.Mesh(pattyGeo, pattyMat);
  pattyMid.position.set(6.1, 1.13, -5.45);
  root.add(pattyLeft, pattyRight, pattyMid);

  // Jolly Spaghetti Warmer Bain-Marie (4.65) + Sundae Twirl Machine (8.1)
  const spagVat = new three.Mesh(new three.CylinderGeometry(0.32, 0.28, 0.22, 14), redMat);
  spagVat.position.set(4.68, 1.12, -5.32);
  root.add(spagVat);
  const spagTop = new three.Mesh(new three.CylinderGeometry(0.27, 0.27, 0.05, 14), yellowMat);
  spagTop.position.set(4.68, 1.24, -5.32);
  root.add(spagTop);

  const sundaeBody = new three.Mesh(new three.BoxGeometry(0.82, 0.92, 0.72), whiteMat);
  sundaeBody.position.set(8.05, 1.46, -5.42);
  sundaeBody.castShadow = true;
  root.add(sundaeBody);
  const sundaeStripe = new three.Mesh(new three.BoxGeometry(0.84, 0.24, 0.74), redMat);
  sundaeStripe.position.set(8.05, 1.72, -5.42);
  root.add(sundaeStripe);
  for (const nx of [7.88, 8.22]) {
    const nozzle = new three.Mesh(new three.CylinderGeometry(0.04, 0.03, 0.2, 8), darkMat);
    nozzle.position.set(nx, 1.38, -5.02);
    balancedGroup.add(nozzle);
  }

  const grillProxy = makeProxy("workout", "jabili-grill-station", 2.8, 2.2, 1.8, 6.1, 1.1, -5.25);
  root.add(grillProxy);
  interactables.push(grillProxy);

  // 6. CENTER-WEST: Twin Touchscreen Self-Order Kiosks (-2.65, 1.15)
  const kioskBase = new three.Mesh(new three.BoxGeometry(1.62, 0.16, 0.64), darkMat);
  kioskBase.position.set(-2.65, 0.08, 1.15);
  root.add(kioskBase);
  const kioskTex = createJabiliKioskTexture(three, anisotropy);
  const kioskScreenMat = new three.MeshStandardMaterial({
    map: kioskTex,
    emissive: "#FFFFFF",
    emissiveMap: kioskTex,
    emissiveIntensity: 0.36,
    roughness: 0.28,
  });
  for (const kx of [-3.08, -2.22]) {
    const body = new three.Mesh(new three.BoxGeometry(0.66, 1.72, 0.34), redMat);
    body.position.set(kx, 0.98, 1.15);
    body.castShadow = true;
    root.add(body);
    const frame = new three.Mesh(new three.BoxGeometry(0.58, 0.94, 0.06), whiteMat);
    frame.position.set(kx, 1.28, 1.33);
    root.add(frame);
    const screen = new three.Mesh(new three.PlaneGeometry(0.52, 0.86), kioskScreenMat);
    screen.position.set(kx, 1.28, 1.365);
    root.add(screen);
    const tapPad = new three.Mesh(new three.BoxGeometry(0.24, 0.14, 0.08), darkMat);
    tapPad.position.set(kx, 0.72, 1.34);
    balancedGroup.add(tapPad);
  }
  // Animated Order Pulse Ring & Popping Receipt during Self-Order Rush!
  const kioskPulseMat = new three.MeshBasicMaterial({
    color: "#FACC15",
    transparent: true,
    opacity: 0,
  });
  const kioskPulse = new three.Mesh(new three.PlaneGeometry(1.44, 0.98), kioskPulseMat);
  kioskPulse.position.set(-2.65, 1.28, 1.38);
  root.add(kioskPulse);
  const kioskReceipt = new three.Mesh(new three.BoxGeometry(0.16, 0.22, 0.02), creamMat);
  kioskReceipt.position.set(-2.22, 0.62, 1.36);
  kioskReceipt.visible = false;
  root.add(kioskReceipt);

  const kioskProxy = makeProxy("workout", "jabili-kiosk-station", 1.9, 1.9, 1.2, -2.65, 0.95, 1.15);
  root.add(kioskProxy);
  interactables.push(kioskProxy);

  // 7. CENTER-EAST: Unlimited Gravy & Condiment Island (2.65, 1.15)
  const condBase = new three.Mesh(new three.BoxGeometry(1.66, 0.92, 0.72), whiteMat);
  condBase.position.set(2.65, 0.46, 1.15);
  condBase.castShadow = true;
  root.add(condBase);
  const condTop = new three.Mesh(new three.BoxGeometry(1.74, 0.08, 0.78), oakMat);
  condTop.position.set(2.65, 0.96, 1.15);
  root.add(condTop);
  const condStripe = new three.Mesh(new three.BoxGeometry(1.68, 0.12, 0.74), redMat);
  condStripe.position.set(2.65, 0.14, 1.15);
  root.add(condStripe);

  // Iconic Filipino Stainless Unli-Gravy Dispenser Vat + Animated Pump Plunger + Live Filling Saucer!
  const gravyVat = new three.Mesh(new three.CylinderGeometry(0.2, 0.2, 0.34, 14), chromeMat);
  gravyVat.position.set(2.65, 1.17, 1.12);
  root.add(gravyVat);
  const gravyLabel = new three.Mesh(new three.CylinderGeometry(0.205, 0.205, 0.12, 14), yellowMat);
  gravyLabel.position.set(2.65, 1.18, 1.12);
  root.add(gravyLabel);
  const gravyPumpPlunger = new three.Group();
  gravyPumpPlunger.position.set(2.65, 1.44, 1.12);
  const pumpRod = new three.Mesh(new three.CylinderGeometry(0.025, 0.025, 0.22, 8), chromeMat);
  gravyPumpPlunger.add(pumpRod);
  const pumpCap = new three.Mesh(new three.CylinderGeometry(0.07, 0.07, 0.04, 10), warmGoldMat);
  pumpCap.position.y = 0.11;
  gravyPumpPlunger.add(pumpCap);
  const pumpSpout = new three.Mesh(new three.BoxGeometry(0.04, 0.04, 0.22), chromeMat);
  pumpSpout.position.set(0, 0.02, 0.14);
  gravyPumpPlunger.add(pumpSpout);
  root.add(gravyPumpPlunger);

  const gravyStream = new three.Mesh(new three.CylinderGeometry(0.018, 0.022, 0.32, 8), gravyMat);
  gravyStream.position.set(2.65, 1.24, 1.32);
  gravyStream.visible = false;
  root.add(gravyStream);

  const gravySaucer = new three.Mesh(new three.CylinderGeometry(0.11, 0.08, 0.05, 12), whiteMat);
  gravySaucer.position.set(2.65, 1.03, 1.32);
  root.add(gravySaucer);
  const gravyFill = new three.Mesh(new three.CylinderGeometry(0.095, 0.095, 0.04, 12), gravyMat);
  gravyFill.position.set(2.65, 1.045, 1.32);
  gravyFill.scale.set(0.1, 1, 0.1);
  root.add(gravyFill);

  // Side Napkin Box, Ketchup Dispenser & Utensil Caddy
  const ketchupDisp = new three.Mesh(new three.CylinderGeometry(0.11, 0.11, 0.26, 10), redMat);
  ketchupDisp.position.set(2.12, 1.13, 1.12);
  balancedGroup.add(ketchupDisp);
  const napkinBox = new three.Mesh(new three.BoxGeometry(0.32, 0.2, 0.24), creamMat);
  napkinBox.position.set(3.18, 1.1, 1.12);
  balancedGroup.add(napkinBox);

  const gravyProxy = makeProxy("workout", "jabili-gravy-station", 1.9, 1.5, 1.2, 2.65, 0.75, 1.15);
  root.add(gravyProxy);
  interactables.push(gravyProxy);

  // 8. WEST WING: 2 Double-Sided Family Dining Booths + SW Tropical Banquette + Flagship Mural
  const boothTableGeo = new three.BoxGeometry(1.78, 0.08, 0.94);
  const boothLegGeo = new three.BoxGeometry(0.24, 0.72, 0.42);
  const boothSeatGeo = new three.BoxGeometry(1.82, 0.42, 0.54);
  const boothBackGeo = new three.BoxGeometry(1.86, 0.78, 0.18);
  const boothCapGeo = new three.BoxGeometry(1.9, 0.08, 0.22);

  for (const [bz, boothId] of [
    [-1.35, "jabili-booth-1"],
    [1.85, "jabili-booth-2"],
  ] as const) {
    const tbl = new three.Mesh(boothTableGeo, oakMat);
    tbl.position.set(-7.4, 0.74, bz);
    tbl.castShadow = true;
    root.add(tbl);
    const leg = new three.Mesh(boothLegGeo, darkMat);
    leg.position.set(-7.4, 0.36, bz);
    root.add(leg);

    // North bench (sittable!) + high divider backrest
    const nSeat = new three.Mesh(boothSeatGeo, redMat);
    nSeat.position.set(-7.4, 0.21, bz - 0.8);
    nSeat.castShadow = true;
    root.add(nSeat);
    const nBack = new three.Mesh(boothBackGeo, yellowMat);
    nBack.position.set(-7.4, 0.72, bz - 1.12);
    root.add(nBack);
    const nCap = new three.Mesh(boothCapGeo, oakMat);
    nCap.position.set(-7.4, 1.13, bz - 1.12);
    root.add(nCap);

    // South bench facing table
    const sSeat = new three.Mesh(boothSeatGeo, redMat);
    sSeat.position.set(-7.4, 0.21, bz + 0.84);
    sSeat.castShadow = true;
    root.add(sSeat);
    const sBack = new three.Mesh(boothBackGeo, redMat);
    sBack.position.set(-7.4, 0.68, bz + 1.08);
    root.add(sBack);

    // Tabletop condiments (Balanced/High)
    const kBottle = new three.Mesh(new three.CylinderGeometry(0.045, 0.05, 0.19, 8), redMat);
    kBottle.position.set(-7.95, 0.88, bz - 0.15);
    const gPitcher = new three.Mesh(new three.CylinderGeometry(0.06, 0.05, 0.15, 8), yellowMat);
    gPitcher.position.set(-7.75, 0.86, bz + 0.14);
    balancedGroup.add(kBottle, gPitcher);

    const bProxy = makeProxy("seat", boothId, 2.0, 1.2, 2.2, -7.4, 0.6, bz);
    root.add(bProxy);
    interactables.push(bProxy);
  }

  // SW Tropical Corner Banquette & Round Bistro Table (-7.95, 4.75)
  const swBench = new three.Mesh(new three.BoxGeometry(0.56, 0.42, 1.55), redMat);
  swBench.position.set(-8.12, 0.21, 4.75);
  swBench.castShadow = true;
  root.add(swBench);
  const swBack = new three.Mesh(new three.BoxGeometry(0.18, 0.72, 1.55), yellowMat);
  swBack.position.set(-8.48, 0.68, 4.75);
  root.add(swBack);
  const swTable = new three.Mesh(new three.CylinderGeometry(0.5, 0.5, 0.07, 16), oakMat);
  swTable.position.set(-6.95, 0.72, 4.75);
  swTable.castShadow = true;
  root.add(swTable);
  const swLeg = new three.Mesh(new three.CylinderGeometry(0.06, 0.18, 0.72, 8), darkMat);
  swLeg.position.set(-6.95, 0.36, 4.75);
  root.add(swLeg);
  const swProxy = makeProxy("seat", "jabili-booth-3", 2.0, 1.1, 1.7, -7.5, 0.55, 4.75);
  root.add(swProxy);
  interactables.push(swProxy);

  // Backlit Modern-Tropical "BIDA ANG SAYA!" Feature Murals on West & East Walls!
  const muralTex = createJabiliMuralTexture(three, anisotropy);
  const westMural = makeFrontPanel(three, 4.1, 1.85, 0.1, muralTex, oakMat, 0.24);
  westMural.rotation.y = Math.PI / 2;
  westMural.position.set(-halfW + 0.1, 2.38, 0.25);
  root.add(westMural);
  const eastMural = makeFrontPanel(three, 3.8, 1.75, 0.1, muralTex, yellowMat, 0.28);
  eastMural.rotation.y = -Math.PI / 2;
  eastMural.position.set(halfW - 0.1, 2.38, -1.15);
  root.add(eastMural);

  // 9. EAST WING NORTH: Iconic Full-Scale 3D Jabili Bee Mascot Photo-Op Stage (7.25, -1.15)
  const stageBase = new three.Mesh(new three.CylinderGeometry(0.86, 0.92, 0.18, 22), redMat);
  stageBase.position.set(7.25, 0.09, -1.15);
  stageBase.castShadow = true;
  root.add(stageBase);
  const stageRim = new three.Mesh(new three.TorusGeometry(0.87, 0.045, 8, 24), yellowMat);
  stageRim.rotation.x = Math.PI / 2;
  stageRim.position.set(7.25, 0.18, -1.15);
  root.add(stageRim);

  const mascotGroup = new three.Group();
  mascotGroup.position.set(7.25, 0.18, -1.15);
  const beeTorso = new three.Mesh(new three.CylinderGeometry(0.28, 0.4, 0.64, 14), redMat);
  beeTorso.position.y = 0.46;
  beeTorso.castShadow = true;
  mascotGroup.add(beeTorso);
  const beeBelly = new three.Mesh(new three.SphereGeometry(0.25, 10, 8), yellowMat);
  beeBelly.position.set(0, 0.45, 0.2);
  mascotGroup.add(beeBelly);
  const beeTail = new three.Mesh(new three.SphereGeometry(0.2, 10, 8), yellowMat);
  beeTail.scale.set(0.95, 0.85, 1.3);
  beeTail.position.set(0, 0.36, -0.3);
  mascotGroup.add(beeTail);
  const beeStripe = new three.Mesh(new three.TorusGeometry(0.17, 0.036, 6, 12), darkMat);
  beeStripe.position.set(0, 0.36, -0.32);
  mascotGroup.add(beeStripe);
  const wingMat = new three.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.8 });
  for (const wx of [-0.26, 0.26]) {
    const wing = new three.Mesh(new three.SphereGeometry(0.19, 8, 7), wingMat);
    wing.scale.set(1.25, 0.72, 0.26);
    wing.position.set(wx, 0.66, -0.28);
    wing.rotation.y = wx < 0 ? 0.35 : -0.35;
    mascotGroup.add(wing);
  }
  const beeHead = new three.Mesh(new three.SphereGeometry(0.36, 14, 12), yellowMat);
  beeHead.position.y = 1.06;
  beeHead.castShadow = true;
  mascotGroup.add(beeHead);
  const beeSmile = new three.Mesh(new three.TorusGeometry(0.095, 0.02, 6, 12, Math.PI), darkMat);
  beeSmile.rotation.z = Math.PI;
  beeSmile.position.set(0, 0.96, 0.33);
  mascotGroup.add(beeSmile);
  for (const ex of [-0.125, 0.125]) {
    const eye = new three.Mesh(new three.SphereGeometry(0.052, 8, 7), darkMat);
    eye.position.set(ex, 1.1, 0.32);
    mascotGroup.add(eye);
    const cheek = new three.Mesh(new three.SphereGeometry(0.064, 7, 7), pinkMat);
    cheek.scale.set(1.1, 0.7, 0.5);
    cheek.position.set(ex * 1.6, 1.0, 0.3);
    mascotGroup.add(cheek);
    const ant = new three.Mesh(new three.CylinderGeometry(0.02, 0.02, 0.32, 6), darkMat);
    ant.position.set(ex * 1.4, 1.46, 0.08);
    ant.rotation.z = ex < 0 ? 0.35 : -0.35;
    mascotGroup.add(ant);
    const bob = new three.Mesh(new three.SphereGeometry(0.042, 7, 6), yellowMat);
    bob.position.set(ex * 2.0, 1.6, 0.08);
    mascotGroup.add(bob);
  }
  const beeChef = new three.Mesh(new three.CylinderGeometry(0.27, 0.3, 0.22, 14), whiteMat);
  beeChef.position.y = 1.48;
  mascotGroup.add(beeChef);
  for (const [px, py, pr] of [
    [0, 1.66, 0.24],
    [-0.18, 1.6, 0.18],
    [0.18, 1.6, 0.18],
  ] as const) {
    const puff = new three.Mesh(new three.SphereGeometry(pr, 9, 8), whiteMat);
    puff.position.set(px, py, 0);
    mascotGroup.add(puff);
  }
  const beeBow = new three.Mesh(new three.BoxGeometry(0.3, 0.12, 0.11), redMat);
  beeBow.position.set(0, 0.74, 0.3);
  mascotGroup.add(beeBow);
  for (const sx of [-0.16, 0.16]) {
    const shoe = new three.Mesh(new three.SphereGeometry(0.13, 9, 7), redMat);
    shoe.scale.set(1, 0.65, 1.38);
    shoe.position.set(sx, 0.1, 0.06);
    mascotGroup.add(shoe);
  }
  function makeMascotArm(dir: -1 | 1): THREE.Group {
    const piv = new three.Group();
    piv.position.set(dir * 0.34, 0.68, 0.04);
    const arm = new three.Mesh(new three.CapsuleGeometry(0.082, 0.28, 5, 8), redMat);
    arm.position.set(dir * 0.12, -0.06, 0);
    arm.rotation.z = dir * 0.55;
    piv.add(arm);
    const glove = new three.Mesh(new three.SphereGeometry(0.1, 8, 7), whiteMat);
    glove.position.set(dir * 0.24, -0.14, 0.04);
    piv.add(glove);
    return piv;
  }
  const mascotLeftArm = makeMascotArm(-1);
  const mascotRightArm = makeMascotArm(1);
  mascotRightArm.rotation.z = 1.1;
  mascotGroup.add(mascotLeftArm, mascotRightArm);
  root.add(mascotGroup);

  const mascotProxy = makeProxy("workout", "jabili-mascot-station", 2.0, 2.2, 2.0, 7.25, 1.1, -1.15);
  root.add(mascotProxy);
  interactables.push(mascotProxy);

  // 10. EAST WING SOUTH: Jabili Kids' Birthday Party Zone (6.85, 2.85)
  const partyTable = new three.Mesh(new three.CylinderGeometry(1.02, 1.02, 0.09, 20), oakMat);
  partyTable.position.set(6.85, 0.74, 2.85);
  partyTable.castShadow = true;
  root.add(partyTable);
  const partyMat = new three.Mesh(new three.CylinderGeometry(0.74, 0.74, 0.02, 18), redMat);
  partyMat.position.set(6.85, 0.795, 2.85);
  root.add(partyMat);
  const partyLeg = new three.Mesh(new three.CylinderGeometry(0.14, 0.34, 0.74, 12), darkMat);
  partyLeg.position.set(6.85, 0.37, 2.85);
  root.add(partyLeg);

  // 3-Tier Jabili Birthday Cake with Glowing Candles + Instanced Colorful Party Hats!
  const cake1 = new three.Mesh(new three.CylinderGeometry(0.32, 0.34, 0.18, 14), creamMat);
  cake1.position.set(6.85, 0.89, 2.85);
  const cake2 = new three.Mesh(new three.CylinderGeometry(0.22, 0.24, 0.15, 14), yellowMat);
  cake2.position.set(6.85, 1.05, 2.85);
  const cakeTop = new three.Mesh(new three.SphereGeometry(0.08, 8, 7), redMat);
  cakeTop.position.set(6.85, 1.18, 2.85);
  root.add(cake1, cake2, cakeTop);

  const hatInst = new three.InstancedMesh(
    new three.ConeGeometry(0.095, 0.22, 10),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    4,
  );
  const hatColors = ["#E11D2E", "#FACC15", "#38BDF8", "#22C55E"].map((c) => new three.Color(c));
  for (let h = 0; h < 4; h += 1) {
    const a = (h * Math.PI) / 2 + 0.4;
    dummy.position.set(6.85 + Math.cos(a) * 0.64, 0.9, 2.85 + Math.sin(a) * 0.64);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    hatInst.setMatrixAt(h, dummy.matrix);
    hatInst.setColorAt(h, hatColors[h]!);
  }
  hatInst.instanceMatrix.needsUpdate = true;
  if (hatInst.instanceColor) hatInst.instanceColor.needsUpdate = true;
  balancedGroup.add(hatInst);

  // Sittable Red Party Bench Seat on North side of Party Table (6.85, 1.52)
  const pSeat = new three.Mesh(new three.CylinderGeometry(0.34, 0.3, 0.44, 14), redMat);
  pSeat.position.set(6.85, 0.22, 1.52);
  pSeat.castShadow = true;
  root.add(pSeat);
  const pSeatRing = new three.Mesh(new three.TorusGeometry(0.33, 0.04, 7, 14), yellowMat);
  pSeatRing.rotation.x = Math.PI / 2;
  pSeatRing.position.set(6.85, 0.43, 1.52);
  root.add(pSeatRing);
  const partySeatProxy = makeProxy("seat", "jabili-party-seat", 1.2, 1.0, 1.2, 6.85, 0.5, 1.52);
  root.add(partySeatProxy);
  interactables.push(partySeatProxy);

  // Decorative Helium Balloon Cluster behind Party Zone (Balanced/High) + Corner Tropical Plant
  const balloonCluster = new three.Group();
  balloonCluster.position.set(8.25, 1.75, 2.75);
  const balloonGeo = new three.SphereGeometry(0.22, 10, 9);
  for (const [bx, by, bz, mat] of [
    [0, 0.42, 0, redMat],
    [-0.24, 0.24, 0.14, yellowMat],
    [0.2, 0.22, -0.14, whiteMat],
    [-0.08, 0.62, -0.1, yellowMat],
  ] as const) {
    const b = new three.Mesh(balloonGeo, mat);
    b.scale.set(0.92, 1.15, 0.92);
    b.position.set(bx, by, bz);
    balloonCluster.add(b);
  }
  const balloonStem = new three.Mesh(new three.CylinderGeometry(0.015, 0.015, 1.75, 5), whiteMat);
  balloonStem.position.y = -0.85;
  balloonCluster.add(balloonStem);
  balancedGroup.add(balloonCluster);
  addTropicalPlanter(balancedGroup, 8.35, 4.85);

  // 11. OVERHEAD MODERN-TROPICAL ARCHITECTURE (Instanced Oak Ceiling Baffles, Crimson Pendants & LED Cove)
  const baffleInst = new three.InstancedMesh(
    new three.BoxGeometry(17.6, 0.16, 0.18),
    oakMat,
    6,
  );
  for (let b = 0; b < 6; b += 1) {
    dummy.position.set(0, 3.88, -4.4 + b * 1.9);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    baffleInst.setMatrixAt(b, dummy.matrix);
  }
  baffleInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(baffleInst);

  // High-tier Crimson Architectural Dome Pendants over Counter, Booths & Party Table!
  const rodGeo = new three.CylinderGeometry(0.024, 0.024, 0.85, 6);
  const shadeGeo = new three.ConeGeometry(0.42, 0.28, 14);
  const bulbGeo = new three.SphereGeometry(0.13, 8, 7);
  for (const [lx, lz] of [
    [-2.0, -4.95],
    [2.0, -4.95],
    [-7.4, -1.35],
    [-7.4, 1.85],
    [7.25, -1.15],
    [6.85, 2.85],
  ] as const) {
    const rod = new three.Mesh(rodGeo, darkMat);
    rod.position.set(lx, 3.55, lz);
    const shade = new three.Mesh(shadeGeo, redMat);
    shade.position.set(lx, 3.12, lz);
    const bulb = new three.Mesh(bulbGeo, warmBulbMat);
    bulb.position.set(lx, 2.98, lz);
    highGroup.add(rod, shade, bulb);
  }
  // Golden LED wall-wash strips + Party Zone festive pennant bunting (High tier)
  const ledN = new three.Mesh(new three.BoxGeometry(11.6, 0.07, 0.07), ledGoldMat);
  ledN.position.set(0, 3.68, -halfD + 0.14);
  const ledW = new three.Mesh(new three.BoxGeometry(0.07, 0.07, 6.2), ledGoldMat);
  ledW.position.set(-halfW + 0.14, 3.55, 0.4);
  const ledE = new three.Mesh(new three.BoxGeometry(0.07, 0.07, 6.2), ledGoldMat);
  ledE.position.set(halfW - 0.14, 3.55, 0.4);
  highGroup.add(ledN, ledW, ledE);

  const pennantGeo = new three.ConeGeometry(0.16, 0.28, 3);
  for (let p = 0; p < 7; p += 1) {
    const flag = new three.Mesh(pennantGeo, p % 2 === 0 ? redMat : yellowMat);
    flag.rotation.x = Math.PI;
    flag.position.set(5.1 + p * 0.56, 3.35 - Math.sin((p / 6) * Math.PI) * 0.24, 2.85);
    highGroup.add(flag);
  }

  const hitboxGrid = new SpatialHitboxGrid(
    hitboxes,
    toInteriorWorldBounds(JABILI_INTERIOR_BOUNDS),
    2.0,
  );

  let activeQuality: WorldGraphicsQuality = "balanced";
  let lastImpactSeq = 0;
  let kioskFlash = 0;

  function setQuality(quality: WorldGraphicsQuality) {
    activeQuality = quality;
    balancedGroup.visible = quality !== "eco";
    highGroup.visible = quality === "high";
  }

  function applyWorkoutPose(workout: GymWorkoutLiveState | null, dt: number) {
    if (!workout) {
      fryBasketGroup.position.y += (1.16 - fryBasketGroup.position.y) * Math.min(1, dt * 10);
      fryBasketGroup.rotation.x += (0 - fryBasketGroup.rotation.x) * Math.min(1, dt * 10);
      pattyLeft.position.y += (1.13 - pattyLeft.position.y) * Math.min(1, dt * 12);
      pattyLeft.rotation.x += (0 - pattyLeft.rotation.x) * Math.min(1, dt * 12);
      pattyRight.position.y += (1.13 - pattyRight.position.y) * Math.min(1, dt * 12);
      pattyRight.rotation.x += (0 - pattyRight.rotation.x) * Math.min(1, dt * 12);
      gravyPumpPlunger.position.y += (1.44 - gravyPumpPlunger.position.y) * Math.min(1, dt * 12);
      gravyStream.visible = false;
      gravyFill.scale.set(0.1, 1, 0.1);
      kioskFlash = Math.max(0, kioskFlash - dt * 4);
      kioskPulseMat.opacity = kioskFlash * 0.42;
      kioskReceipt.visible = false;
      mascotGroup.position.y += (0.18 - mascotGroup.position.y) * Math.min(1, dt * 10);
      mascotGroup.rotation.y += (0 - mascotGroup.rotation.y) * Math.min(1, dt * 8);
      mascotLeftArm.rotation.z += (0 - mascotLeftArm.rotation.z) * Math.min(1, dt * 10);
      mascotRightArm.rotation.z += (1.1 - mascotRightArm.rotation.z) * Math.min(1, dt * 10);
      lastImpactSeq = 0;
      return;
    }

    if (workout.kind === "jabili-fryer") {
      // Chickenjoy Fryer Drop: real 3D chrome basket lifts & tilts out of the golden bubbling oil!
      const lift = Math.max(0, Math.min(1, workout.phase));
      const targetY = 1.12 + lift * 0.48;
      fryBasketGroup.position.y += (targetY - fryBasketGroup.position.y) * Math.min(1, dt * 18);
      fryBasketGroup.rotation.x = lift * 0.24;
    } else if (workout.kind === "jabili-burger") {
      // Yumburger Grill Flip: active left/right 3D burger patty flips & arcs cleanly above the griddle!
      const flip = Math.max(0, Math.min(1, workout.phase));
      const arcY = 1.13 + Math.sin(flip * Math.PI) * 0.56;
      const flipRot = flip * Math.PI;
      if (workout.side === -1) {
        pattyLeft.position.y = arcY;
        pattyLeft.rotation.x = flipRot;
        pattyRight.position.y += (1.13 - pattyRight.position.y) * Math.min(1, dt * 14);
        pattyRight.rotation.x = 0;
      } else if (workout.side === 1) {
        pattyRight.position.y = arcY;
        pattyRight.rotation.x = flipRot;
        pattyLeft.position.y += (1.13 - pattyLeft.position.y) * Math.min(1, dt * 14);
        pattyLeft.rotation.x = 0;
      }
    } else if (workout.kind === "jabili-gravy") {
      // Unli Gravy Pour: brass pump depresses smoothly, golden stream pours & saucer fills to brim!
      const fill = Math.max(0, Math.min(1, workout.phase));
      gravyPumpPlunger.position.y = 1.44 - fill * 0.14;
      gravyStream.visible = fill > 0.05;
      const fillRadius = 0.15 + fill * 0.85;
      gravyFill.scale.set(fillRadius, 1, fillRadius);
      gravyFill.position.y = 1.035 + fill * 0.025;
    } else if (workout.kind === "jabili-kiosk") {
      if (workout.impactSeq !== lastImpactSeq) {
        lastImpactSeq = workout.impactSeq;
        kioskFlash = 1;
      }
      kioskFlash = Math.max(0, kioskFlash - dt * 4.5);
      kioskPulseMat.opacity = kioskFlash * 0.45;
      kioskReceipt.visible = workout.impactSeq > 0;
      kioskReceipt.position.y = 0.64 - Math.min(0.14, (workout.impactSeq % 4) * 0.035);
    } else if (workout.kind === "jabili-mascot") {
      // Jabili Bee Dance-Off: 3D Jabili Bee hops, waves & grooves live alongside your villager!
      const p = Math.max(0, Math.min(1, workout.phase));
      const hop = workout.side === 0 ? Math.sin(p * Math.PI) * 0.34 : Math.sin(p * Math.PI) * 0.12;
      mascotGroup.position.y = 0.18 + hop;
      mascotGroup.rotation.y = workout.side * p * 0.45;
      mascotLeftArm.rotation.z = workout.side === -1 || workout.side === 0 ? -1.25 * p : 0;
      mascotRightArm.rotation.z = workout.side === 1 || workout.side === 0 ? 1.25 * p + 0.4 : 0.6;
    }
  }

  function animate(
    nowSec: number,
    dt: number,
    playerX: number,
    playerZ: number,
    reducedMotion: boolean,
  ) {
    // Chef Bee warmly tracks & waves to guests across the counter!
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

    if (!reducedMotion && activeQuality !== "eco") {
      balloonCluster.rotation.z = Math.sin(nowSec * 1.4) * 0.06;
      balloonCluster.position.y = 1.75 + Math.sin(nowSec * 1.9) * 0.04;
      if (activeQuality === "high") {
        // Gentle welcoming wave on the idle Jabili Bee Mascot Statue
        mascotRightArm.rotation.z +=
          (1.1 + Math.sin(nowSec * 2.8) * 0.2 - mascotRightArm.rotation.z) * Math.min(1, dt * 4);
      }
    }
  }

  function dispose() {
    keeperRig.dispose();
    disposeObject3DTree(three, root);
  }

  return {
    shopId: "jabili",
    meta: JABILI_META,
    bounds: JABILI_INTERIOR_BOUNDS,
    cameraConfig: JABILI_CAMERA_CONFIG,
    root,
    floorMesh,
    interactables,
    hitboxes,
    hitboxGrid,
    stations,
    keeperRig,
    keeperPos,
    keeperName: JABILI_META.keeperName,
    sceneBg: "#2E1918",
    fogColor: "#2E1918",
    ambientHex: "#FFF8EE",
    ambientIntensity: 0.88,
    hemiSkyHex: "#FFF9EE",
    hemiGroundHex: "#D99B78",
    hemiIntensity: 1.18,
    sunIntensity: 1.15,
    setQuality,
    applyWorkoutPose,
    animate,
    dispose,
  };
}
