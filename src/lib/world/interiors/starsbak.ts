import type * as THREE from "three";
import {
  aabbFromCenter,
  aabbFromRect,
  circleHitbox,
  SpatialHitboxGrid,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import {
  STARSBAK_INTERIOR_BOUNDS,
  toInteriorWorldBounds,
} from "@/lib/world/layout";
import {
  animateShopKeeper,
  createFlagshipShopShell,
  FLAGSHIP_CAMERA_CONFIG,
  FLAGSHIP_ROOM_D,
  FLAGSHIP_ROOM_W,
} from "@/lib/world/interiors/shop-shell";
import {
  createThreeAvatarRig,
  type AvatarSharedKit,
} from "@/lib/world/three-avatar";
import {
  createBrickWallTexture,
  createStarsbakMuralTexture,
  createStarsbakQueueTexture,
} from "@/lib/world/three-interior-textures";
import {
  createCedarSlatTexture,
  createCircularEmblemTexture,
  createShopBoardTexture,
} from "@/lib/world/three-textures";
import {
  disposeObject3DTree,
  makeFrontSignBox as makeFrontPanel,
} from "@/lib/world/three-utils";
import type {
  BuiltShopInterior,
  ShopInteriorStation,
} from "@/lib/world/three-shop-interiors";
import type {
  StoreLiveVisualState,
  WorldGraphicsQuality,
} from "@/lib/world/types";

export const STARSBAK_META = {
  shopId: "starsbak" as const,
  title: "Starsbak",
  keeperName: "Barista Bea",
  greeting:
    "Welcome to Starsbak Reserve! Craft your custom drink at the Espresso Bar, claim it at Hand-Off, or open your OJT laptop at the Community Table!",
};

export const STARSBAK_CAMERA_CONFIG = FLAGSHIP_CAMERA_CONFIG;

/**
 * Pure geometry-matched Starsbak Flagship Roastery hitboxes & interactive stations
 * (exported for deterministic unit tests).
 */
export function buildStarsbakLayoutData(): {
  hitboxes: WorldHitbox[];
  stations: ShopInteriorStation[];
} {
  const hitboxes: WorldHitbox[] = [
    // North Espresso Bar Theater, Pastry Case & Mobile Hand-Off Bar (continuous stone spine)
    aabbFromRect(-4.65, -6.45, 9.9, 2.02),
    // NW Retail Tumbler, Mug & Whole-Bean Merch Wall Shelf
    aabbFromRect(-8.85, -6.45, 3.65, 1.05),
    // NE Coffee Bean Roaster & Reserve Barrel Corner
    circleHitbox(7.55, -5.25, 0.85),
    // Center Live-Edge Timber Community Coworking Table
    aabbFromCenter(0, 0.45, 4.1, 1.32),
    // West Wing North Plush Living-Room Lounge (Coffee Table + Sofa Backrest)
    aabbFromCenter(-6.8, -1.65, 1.4, 0.82),
    aabbFromCenter(-6.8, -3.02, 2.15, 0.34),
    // West Wing South Plush Living-Room Lounge (Coffee Table + Sofa Backrest)
    aabbFromCenter(-6.8, 2.35, 1.4, 0.82),
    aabbFromCenter(-6.8, 3.72, 2.15, 0.34),
    // West Corner Brass Floor Lamp & Fiddle-Leaf Fig
    circleHitbox(-8.35, 5.15, 0.42),
    // East Wall North Self-Serve Condiment & Syrup Bar + CLAYGO Chute
    aabbFromCenter(8.15, -1.2, 0.92, 2.75),
    // East Wall South Sunlit Window Coffee Bar Counter
    aabbFromCenter(8.22, 2.95, 0.84, 3.1),
    // South Entrance Flanking Olive-Tree Planters
    circleHitbox(-2.45, 5.55, 0.38),
    circleHitbox(2.45, 5.55, 0.38),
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
      label: `Order from ${STARSBAK_META.keeperName}`,
      hint: "Espresso Bar",
      interactX: -1.1,
      interactZ: -3.55,
    },
    {
      id: "starsbak-pastry-station",
      kind: "experience",
      experienceAction: "starsbak-pastry",
      label: "Artisan Pastry Case",
      hint: "Browse Warm Bakery",
      interactX: 0.95,
      interactZ: -3.55,
      actionX: 0.95,
      actionZ: -3.72,
      actionYaw: Math.PI,
    },
    {
      id: "starsbak-pickup-station",
      kind: "experience",
      experienceAction: "starsbak-pickup",
      label: "Hand-Off Pickup Bar",
      hint: "Claim Crafted Drink",
      interactX: 3.65,
      interactZ: -3.55,
      actionX: 3.65,
      actionZ: -3.72,
      actionYaw: Math.PI,
    },
    {
      id: "starsbak-merch-station",
      kind: "experience",
      experienceAction: "starsbak-merch",
      label: "Tumblers & Reserve Beans",
      hint: "BYO Cup (-₱10)",
      interactX: -7.0,
      interactZ: -4.55,
      actionX: -7.0,
      actionZ: -4.65,
      actionYaw: Math.PI,
    },
    {
      id: "starsbak-condiment-station",
      kind: "experience",
      experienceAction: "starsbak-condiment",
      label: "Condiment Bar & CLAYGO",
      hint: "Drizzle · Cinnamon · Bin",
      interactX: 6.75,
      interactZ: -1.2,
      actionX: 6.9,
      actionZ: -1.2,
      actionYaw: Math.PI * 0.5,
    },
    // 5 Sittable Third-Place Café Spots (all with exact tableX/Y/Z for 3D cups, pastries & OJT laptop!)
    {
      id: "starsbak-community-north",
      kind: "seat",
      label: "Community Table (North)",
      hint: "Sit · Sip · Open Laptop",
      interactX: -0.65,
      interactZ: -1.15,
      seatX: -0.65,
      seatZ: -0.68,
      seatYaw: 0,
      tableX: -0.65,
      tableY: 0.78,
      tableZ: 0.14,
      unseatX: -0.65,
      unseatZ: -1.25,
    },
    {
      id: "starsbak-community-south",
      kind: "seat",
      label: "Community Table (South)",
      hint: "Sit · Sip · Open Laptop",
      interactX: 0.65,
      interactZ: 2.05,
      seatX: 0.65,
      seatZ: 1.58,
      seatYaw: Math.PI,
      tableX: 0.65,
      tableY: 0.78,
      tableZ: 0.76,
      unseatX: 0.65,
      unseatZ: 2.15,
    },
    {
      id: "starsbak-lounge-north",
      kind: "seat",
      label: "Plush Sofa Lounge (North)",
      hint: "Relax & Sip",
      interactX: -4.75,
      interactZ: -2.25,
      seatX: -6.8,
      seatZ: -2.55,
      seatYaw: 0,
      tableX: -6.8,
      tableY: 0.56,
      tableZ: -1.65,
      unseatX: -4.75,
      unseatZ: -2.25,
    },
    {
      id: "starsbak-lounge-south",
      kind: "seat",
      label: "Plush Sofa Lounge (South)",
      hint: "Relax & Sip",
      interactX: -4.75,
      interactZ: 2.95,
      seatX: -6.8,
      seatZ: 3.25,
      seatYaw: Math.PI,
      tableX: -6.8,
      tableY: 0.56,
      tableZ: 2.35,
      unseatX: -4.75,
      unseatZ: 2.95,
    },
    {
      id: "starsbak-window-bar",
      kind: "seat",
      label: "East Window Coffee Bar",
      hint: "Solo Work & Sip",
      interactX: 6.45,
      interactZ: 2.95,
      seatX: 7.22,
      seatZ: 2.95,
      seatYaw: Math.PI * 0.5,
      tableX: 8.02,
      tableY: 0.98,
      tableZ: 2.95,
      unseatX: 6.45,
      unseatZ: 2.95,
    },
  ];

  return { hitboxes, stations };
}

/**
 * Builds the expanded 18.4m x 13.6m Starsbak Flagship Roastery & Third-Place Café.
 * Respects Eco / Balanced / High graphics tiers and disposes cleanly on shop exit.
 */
export function buildStarsbakInterior(
  three: typeof THREE,
  avatarKit: AvatarSharedKit,
  anisotropy: number,
): BuiltShopInterior {
  const { hitboxes, stations } = buildStarsbakLayoutData();

  const roomW = FLAGSHIP_ROOM_W;
  const roomD = FLAGSHIP_ROOM_D;
  const wallH = 4.45;
  const halfW = roomW * 0.5;
  const halfD = roomD * 0.5;

  // Shared tactile flagship café palette (Lambert + selective Standard -> locked 60/120 FPS!)
  const brickMat = new three.MeshLambertMaterial({
    map: createBrickWallTexture(three, anisotropy),
  });
  const cedarMat = new three.MeshLambertMaterial({
    map: createCedarSlatTexture(three, anisotropy),
  });
  const sbGreenMat = new three.MeshLambertMaterial({ color: "#00704A" });
  const sbForestMat = new three.MeshLambertMaterial({ color: "#064E3B" });
  const walnutMat = new three.MeshLambertMaterial({ color: "#6B442A" });
  const liveOakMat = new three.MeshLambertMaterial({ color: "#B88454" });
  const creamRugMat = new three.MeshLambertMaterial({ color: "#EDE4D3" });
  const leatherMat = new three.MeshLambertMaterial({ color: "#8C4A27" });
  const ironMat = new three.MeshLambertMaterial({ color: "#1E242B" });
  const graniteMat = new three.MeshLambertMaterial({ color: "#272A2E" });
  const quartzMat = new three.MeshLambertMaterial({ color: "#F4F1EA" });
  const whiteMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const pastryMat = new three.MeshLambertMaterial({ color: "#D97706" });
  const chocoMat = new three.MeshLambertMaterial({ color: "#4A2C1D" });
  const matchaMat = new three.MeshLambertMaterial({ color: "#65A30D" });
  const leafMat = new three.MeshLambertMaterial({ color: "#2E7D4F" });
  const brassMat = new three.MeshStandardMaterial({
    color: "#D4A359",
    metalness: 0.68,
    roughness: 0.28,
  });
  const chromeMat = new three.MeshStandardMaterial({
    color: "#E2E8F0",
    metalness: 0.72,
    roughness: 0.24,
  });
  const glassMat = new three.MeshBasicMaterial({
    color: "#E0F2FE",
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const warmGlowMat = new three.MeshBasicMaterial({ color: "#FFE8B6" });

  // 1. Shared Flagship Floor, Cutaway Walls, Portal & EXIT Mat
  const { root, balancedGroup, highGroup, floorMesh, interactables, makeProxy } =
    createFlagshipShopShell(three, {
      floorVariant: "starsbak",
      floorRepeat: [6, 4.5],
      floorEdgeMat: walnutMat,
      wallH,
      wallMat: brickMat,
      wainscotMat: cedarMat,
      wainscotH: 1.05,
      trimMat: sbGreenMat,
      trimY: 1.08,
      sillMat: cedarMat,
      portalColMat: sbForestMat,
      portalHeaderMat: sbGreenMat,
      portalH: 2.95,
      portalHalfGap: 1.85,
      exitAccentHex: "#00704A",
      anisotropy,
    });

  // =========================================================================
  // 2. NORTH SPINE: ESPRESSO BAR THEATER, PASTRY CASE & HAND-OFF PICKUP BAR
  // =========================================================================
  const counterBody = new three.Mesh(new three.BoxGeometry(9.8, 1.02, 1.04), cedarMat);
  counterBody.position.set(0.3, 0.51, -4.96);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  root.add(counterBody);
  const counterTop = new three.Mesh(new three.BoxGeometry(9.96, 0.1, 1.2), graniteMat);
  counterTop.position.set(0.3, 1.07, -4.96);
  root.add(counterTop);
  const brassFootRail = new three.Mesh(new three.CylinderGeometry(0.03, 0.03, 9.6, 8), brassMat);
  brassFootRail.rotation.z = Math.PI * 0.5;
  brassFootRail.position.set(0.3, 0.16, -4.38);
  balancedGroup.add(brassFootRail);

  // Barista Bea animated NPC behind the Espresso Bar
  const keeperPos = { x: -0.95, z: -5.78 };
  const keeperRig = createThreeAvatarRig(
    three,
    avatarKit,
    { shirtColor: "#1E293B", skinColor: "#F5D0B5", accessory: "glasses" },
    { apronColor: "#00704A", hideBackpack: true },
  );
  keeperRig.root.position.set(keeperPos.x, 0, keeperPos.z);
  root.add(keeperRig.root);

  // Commercial 2-Group Slayer/Mastrena Brass & Matte-Black Espresso Machine
  const espBody = new three.Mesh(new three.BoxGeometry(1.55, 0.72, 0.72), ironMat);
  espBody.position.set(-2.95, 1.48, -4.98);
  espBody.castShadow = true;
  root.add(espBody);
  const espFace = new three.Mesh(new three.BoxGeometry(1.42, 0.44, 0.08), chromeMat);
  espFace.position.set(-2.95, 1.44, -4.6);
  root.add(espFace);
  const espTrim = new three.Mesh(new three.BoxGeometry(1.58, 0.08, 0.76), brassMat);
  espTrim.position.set(-2.95, 1.86, -4.98);
  root.add(espTrim);
  // Live Espresso Extraction Stream + Rising Steam Puff (animated when crafting an order!)
  const espressoStream = new three.Mesh(
    new three.CylinderGeometry(0.018, 0.018, 0.24, 6),
    new three.MeshBasicMaterial({ color: "#78350F" }),
  );
  espressoStream.position.set(-2.95, 1.24, -4.56);
  espressoStream.visible = false;
  root.add(espressoStream);
  const espressoSteam = new three.Mesh(
    new three.SphereGeometry(0.11, 8, 6),
    new three.MeshBasicMaterial({
      color: "#FFFBEB",
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  espressoSteam.position.set(-2.65, 1.98, -4.9);
  espressoSteam.visible = false;
  root.add(espressoSteam);

  // POS Register + Tip Jar at Barista Bea Counter
  const posScreen = new three.Mesh(new three.BoxGeometry(0.42, 0.32, 0.06), ironMat);
  posScreen.position.set(-1.15, 1.32, -4.72);
  posScreen.rotation.x = -0.22;
  root.add(posScreen);
  const counterProxy = makeProxy("counter", "shop-counter", 4.1, 2.3, 2.2, -1.9, 1.15, -5.2);
  root.add(counterProxy);
  interactables.push(counterProxy);

  // Curved Glass Artisan Bakery & Pastry Display Case (center-right of spine)
  const caseBase = new three.Mesh(new three.BoxGeometry(2.1, 0.14, 0.82), walnutMat);
  caseBase.position.set(0.95, 1.19, -4.94);
  root.add(caseBase);
  const caseGlass = new three.Mesh(new three.BoxGeometry(2.04, 0.64, 0.76), glassMat);
  caseGlass.position.set(0.95, 1.56, -4.94);
  root.add(caseGlass);
  const pastrySpecs: ReadonlyArray<[number, number, THREE.Material]> = [
    [0.25, 1.34, pastryMat],
    [0.72, 1.34, chocoMat],
    [1.18, 1.34, matchaMat],
    [1.65, 1.34, pastryMat],
  ];
  for (const [px, py, mat] of pastrySpecs) {
    const item = new three.Mesh(new three.SphereGeometry(0.13, 9, 7), mat);
    item.scale.set(1.25, 0.62, 0.9);
    item.position.set(px, py, -4.92);
    root.add(item);
  }
  const pastryProxy = makeProxy("experience", "starsbak-pastry-station", 2.25, 1.9, 1.6, 0.95, 1.05, -4.9);
  root.add(pastryProxy);
  interactables.push(pastryProxy);

  // Hand-Off Mobile Pickup Counter (x = 3.65, z = -4.94) + Glowing Ready Drink Tray!
  const pickupMat = new three.Mesh(new three.BoxGeometry(2.15, 0.04, 0.68), sbGreenMat);
  pickupMat.position.set(3.65, 1.14, -4.86);
  root.add(pickupMat);
  const readyPickupTray = new three.Group();
  readyPickupTray.position.set(3.65, 1.17, -4.86);
  const readyBase = new three.Mesh(new three.BoxGeometry(0.62, 0.03, 0.42), walnutMat);
  readyPickupTray.add(readyBase);
  const readyCup = new three.Mesh(new three.CylinderGeometry(0.068, 0.052, 0.21, 10), whiteMat);
  readyCup.position.set(-0.1, 0.12, 0);
  readyPickupTray.add(readyCup);
  const readySleeve = new three.Mesh(new three.CylinderGeometry(0.066, 0.06, 0.075, 10), sbGreenMat);
  readySleeve.position.set(-0.1, 0.12, 0);
  readyPickupTray.add(readySleeve);
  const readyPastry = new three.Mesh(new three.BoxGeometry(0.18, 0.08, 0.14), pastryMat);
  readyPastry.position.set(0.14, 0.055, 0.02);
  readyPickupTray.add(readyPastry);
  const readyHalo = new three.Mesh(
    new three.TorusGeometry(0.36, 0.025, 8, 22),
    new three.MeshBasicMaterial({ color: "#4ADE80" }),
  );
  readyHalo.rotation.x = Math.PI * 0.5;
  readyHalo.position.y = 0.06;
  readyPickupTray.add(readyHalo);
  readyPickupTray.visible = false;
  root.add(readyPickupTray);

  const pickupProxy = makeProxy("experience", "starsbak-pickup-station", 2.4, 2.1, 1.75, 3.65, 1.1, -4.9);
  root.add(pickupProxy);
  interactables.push(pickupProxy);

  // Back Wall Flagship Signage: Circular Starsbak Emblem + Roast Menu Board + Hand-Off Screen
  const sbEmbTex = createCircularEmblemTexture(three, "starsbak", anisotropy);
  const sbDisc = new three.Mesh(
    new three.CircleGeometry(0.95, 28),
    new three.MeshStandardMaterial({
      map: sbEmbTex,
      emissive: "#FFFFFF",
      emissiveMap: sbEmbTex,
      emissiveIntensity: 0.34,
      roughness: 0.3,
    }),
  );
  sbDisc.position.set(-3.35, 3.02, -halfD + 0.14);
  root.add(sbDisc);

  const menuTex = createShopBoardTexture(three, {
    header: "STARSBAK RESERVE · HANDCRAFTED",
    rows: [
      ["Iced Spanish Latte", "₱195"],
      ["Caramel Macchiato", "₱210"],
      ["Matcha Cream Frappe", "₱205"],
      ["OT Cold Brew · Pastry", "₱185"],
    ],
    bg: "#15201B",
    headerBg: "#00704A",
    accent: "#D4A359",
    textColor: "#F8FAFC",
    anisotropy,
  });
  const menuBoard = makeFrontPanel(three, 4.5, 1.68, 0.12, menuTex, walnutMat, 0.25);
  menuBoard.position.set(0.15, 3.05, -halfD + 0.14);
  root.add(menuBoard);

  const queueTex = createStarsbakQueueTexture(three, anisotropy);
  const queueBoard = makeFrontPanel(three, 2.75, 1.38, 0.12, queueTex, ironMat, 0.32);
  queueBoard.position.set(4.15, 3.05, -halfD + 0.14);
  root.add(queueBoard);

  // =========================================================================
  // 3. NORTH-WEST MERCH & WHOLE-BEAN WALL SHELF + NORTH-EAST ROASTER CORNER
  // =========================================================================
  const shelfFrame = new three.Mesh(new three.BoxGeometry(3.45, 2.45, 0.56), ironMat);
  shelfFrame.position.set(-7.0, 1.225, -6.15);
  shelfFrame.castShadow = true;
  root.add(shelfFrame);
  for (const sy of [0.62, 1.24, 1.86]) {
    const plank = new three.Mesh(new three.BoxGeometry(3.32, 0.06, 0.52), liveOakMat);
    plank.position.set(-7.0, sy, -6.12);
    root.add(plank);
  }
  // 12 Instanced Collectible Tumblers & Whole-Bean Bags (1 draw call!)
  const tumblerGeo = new three.CylinderGeometry(0.075, 0.062, 0.26, 10);
  const tumblerMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const tumblerInst = new three.InstancedMesh(tumblerGeo, tumblerMat, 12);
  const tmpDummy = new three.Object3D();
  const tmpCol = new three.Color();
  const tumblerPalette = ["#00704A", "#D4A359", "#1E293B", "#F8FAFC", "#0F766E", "#B45309"];
  for (let i = 0; i < 12; i += 1) {
    const row = Math.floor(i / 4);
    const colIdx = i % 4;
    tmpDummy.position.set(-8.15 + colIdx * 0.76, 0.78 + row * 0.62, -6.06);
    tmpDummy.rotation.set(0, 0, 0);
    tmpDummy.scale.setScalar(1);
    tmpDummy.updateMatrix();
    tumblerInst.setMatrixAt(i, tmpDummy.matrix);
    tumblerInst.setColorAt(i, tmpCol.set(tumblerPalette[i % tumblerPalette.length]!));
  }
  tumblerInst.instanceMatrix.needsUpdate = true;
  if (tumblerInst.instanceColor) tumblerInst.instanceColor.needsUpdate = true;
  root.add(tumblerInst);

  const merchProxy = makeProxy("experience", "starsbak-merch-station", 3.55, 2.3, 1.2, -7.0, 1.15, -5.85);
  root.add(merchProxy);
  interactables.push(merchProxy);

  // NE Brass & Black Coffee Bean Roaster Display Drum (decorative landmark)
  const roasterBase = new three.Mesh(new three.CylinderGeometry(0.68, 0.76, 1.15, 14), ironMat);
  roasterBase.position.set(7.55, 0.575, -5.25);
  roasterBase.castShadow = true;
  root.add(roasterBase);
  const roasterDrum = new three.Mesh(new three.CylinderGeometry(0.42, 0.42, 0.85, 12), brassMat);
  roasterDrum.rotation.z = Math.PI * 0.5;
  roasterDrum.position.set(7.55, 1.38, -5.25);
  balancedGroup.add(roasterDrum);
  const roasterHopper = new three.Mesh(new three.ConeGeometry(0.32, 0.42, 10), brassMat);
  roasterHopper.rotation.x = Math.PI;
  roasterHopper.position.set(7.55, 1.98, -5.25);
  balancedGroup.add(roasterHopper);

  // =========================================================================
  // 4. CENTER LIVE-EDGE TIMBER COMMUNITY COWORKING TABLE (2 SITTABLE SEATS)
  // =========================================================================
  const commTop = new three.Mesh(new three.BoxGeometry(4.0, 0.1, 1.26), liveOakMat);
  commTop.position.set(0, 0.73, 0.45);
  commTop.castShadow = true;
  commTop.receiveShadow = true;
  root.add(commTop);
  // Centered Brass Pop-Up Power & USB Outlet Strip along table spine
  const powerStrip = new three.Mesh(new three.BoxGeometry(2.2, 0.025, 0.14), brassMat);
  powerStrip.position.set(0, 0.79, 0.45);
  balancedGroup.add(powerStrip);
  // 4 Café Wooden Stools (2 North, 2 South — shared geometries!)
  const commLegGeo = new three.BoxGeometry(0.14, 0.72, 1.02);
  for (const lx of [-1.55, 1.55]) {
    const leg = new three.Mesh(commLegGeo, ironMat);
    leg.position.set(lx, 0.36, 0.45);
    root.add(leg);
  }
  const stoolSeatGeo = new three.CylinderGeometry(0.24, 0.22, 0.07, 12);
  const stoolStemGeo = new three.CylinderGeometry(0.05, 0.14, 0.44, 8);
  for (const [sx, sz] of [
    [-0.65, -0.68],
    [0.85, -0.68],
    [-0.85, 1.58],
    [0.65, 1.58],
  ] as const) {
    const seat = new three.Mesh(stoolSeatGeo, walnutMat);
    seat.position.set(sx, 0.46, sz);
    root.add(seat);
    const stem = new three.Mesh(stoolStemGeo, ironMat);
    stem.position.set(sx, 0.22, sz);
    root.add(stem);
  }
  const commNorthProxy = makeProxy("seat", "starsbak-community-north", 1.8, 1.1, 1.1, -0.65, 0.55, -0.45);
  const commSouthProxy = makeProxy("seat", "starsbak-community-south", 1.8, 1.1, 1.1, 0.65, 0.55, 1.35);
  root.add(commNorthProxy, commSouthProxy);
  interactables.push(commNorthProxy, commSouthProxy);

  // =========================================================================
  // 5. WEST WING PLUSH "THIRD PLACE" LIVING-ROOM LOUNGE (2 SITTABLE SOFAS)
  // =========================================================================
  const muralTex = createStarsbakMuralTexture(three, anisotropy);
  const westMural = makeFrontPanel(three, 4.4, 2.0, 0.1, muralTex, walnutMat, 0.18);
  westMural.rotation.y = Math.PI * 0.5;
  westMural.position.set(-halfW + 0.14, 2.75, 0.35);
  root.add(westMural);

  const rugGeo = new three.BoxGeometry(3.2, 0.02, 2.45);
  const coffeeTblGeo = new three.BoxGeometry(1.36, 0.08, 0.78);
  const coffeeLegGeo = new three.BoxGeometry(0.08, 0.5, 0.64);
  const sofaSeatGeo = new three.BoxGeometry(2.1, 0.42, 0.86);
  const sofaBackGeo = new three.BoxGeometry(2.1, 0.72, 0.22);
  for (const [loungeId, tableZ, sofaZ, backZ, cushionMat] of [
    ["starsbak-lounge-north", -1.65, -2.55, -3.02, sbForestMat],
    ["starsbak-lounge-south", 2.35, 3.25, 3.72, leatherMat],
  ] as const) {
    const rug = new three.Mesh(rugGeo, creamRugMat);
    rug.position.set(-6.8, 0.01, (tableZ + sofaZ) * 0.5);
    root.add(rug);
    const tbl = new three.Mesh(coffeeTblGeo, walnutMat);
    tbl.position.set(-6.8, 0.52, tableZ);
    tbl.castShadow = true;
    root.add(tbl);
    for (const lx of [-7.35, -6.25]) {
      const leg = new three.Mesh(coffeeLegGeo, ironMat);
      leg.position.set(lx, 0.25, tableZ);
      root.add(leg);
    }
    const sofaSeat = new three.Mesh(sofaSeatGeo, cushionMat);
    sofaSeat.position.set(-6.8, 0.21, sofaZ);
    sofaSeat.castShadow = true;
    root.add(sofaSeat);
    const sofaBack = new three.Mesh(sofaBackGeo, cushionMat);
    sofaBack.position.set(-6.8, 0.64, backZ);
    root.add(sofaBack);
    const proxy = makeProxy("seat", loungeId, 2.2, 1.15, 1.9, -6.8, 0.58, (tableZ + sofaZ) * 0.5);
    root.add(proxy);
    interactables.push(proxy);
  }

  // SW Brass Floor Lamp & Corner Fiddle-Leaf Fig
  const lampPost = new three.Mesh(new three.CylinderGeometry(0.03, 0.04, 1.9, 8), brassMat);
  lampPost.position.set(-8.35, 0.95, 5.15);
  balancedGroup.add(lampPost);
  const lampShade = new three.Mesh(new three.CylinderGeometry(0.22, 0.3, 0.34, 12), warmGlowMat);
  lampShade.position.set(-8.35, 1.92, 5.15);
  balancedGroup.add(lampShade);

  // =========================================================================
  // 6. EAST WALL: SELF-SERVE CONDIMENT & CLAYGO BAR + SUNLIT WINDOW COFFEE BAR
  // =========================================================================
  const condBody = new three.Mesh(new three.BoxGeometry(0.84, 0.96, 2.68), walnutMat);
  condBody.position.set(8.15, 0.48, -1.2);
  condBody.castShadow = true;
  root.add(condBody);
  const condTop = new three.Mesh(new three.BoxGeometry(0.92, 0.08, 2.74), quartzMat);
  condTop.position.set(8.15, 1.0, -1.2);
  root.add(condTop);
  const carafeGeo = new three.CylinderGeometry(0.09, 0.1, 0.32, 10);
  for (const cz of [-2.0, -1.55]) {
    const carafe = new three.Mesh(carafeGeo, chromeMat);
    carafe.position.set(8.12, 1.2, cz);
    root.add(carafe);
  }
  const condimentTray = new three.Mesh(new three.BoxGeometry(0.28, 0.08, 0.58), ironMat);
  condimentTray.position.set(8.12, 1.08, -0.88);
  root.add(condimentTray);
  const chuteRing = new three.Mesh(new three.CylinderGeometry(0.18, 0.18, 0.04, 12), sbGreenMat);
  chuteRing.position.set(8.12, 1.05, -0.2);
  root.add(chuteRing);
  const condProxy = makeProxy("experience", "starsbak-condiment-station", 1.3, 1.8, 2.8, 8.0, 0.9, -1.2);
  root.add(condProxy);
  interactables.push(condProxy);

  // East Wall South Sunlit Window Coffee Bar + 3 Shared-Geo Barstools (1 sittable!)
  const winBar = new three.Mesh(new three.BoxGeometry(0.78, 0.09, 3.05), liveOakMat);
  winBar.position.set(8.22, 0.94, 2.95);
  winBar.castShadow = true;
  root.add(winBar);
  const winGlow = new three.Mesh(
    new three.PlaneGeometry(2.85, 1.65),
    new three.MeshBasicMaterial({ color: "#FEF3C7" }),
  );
  winGlow.rotation.y = -Math.PI * 0.5;
  winGlow.position.set(halfW - 0.05, 2.35, 2.95);
  root.add(winGlow);
  const barStoolTopGeo = new three.CylinderGeometry(0.22, 0.2, 0.06, 10);
  const barStoolLegGeo = new three.CylinderGeometry(0.04, 0.14, 0.62, 8);
  for (const bz of [2.15, 2.95, 3.75]) {
    const stoolTop = new three.Mesh(barStoolTopGeo, leatherMat);
    stoolTop.position.set(7.22, 0.64, bz);
    root.add(stoolTop);
    const stoolLeg = new three.Mesh(barStoolLegGeo, ironMat);
    stoolLeg.position.set(7.22, 0.31, bz);
    root.add(stoolLeg);
  }
  const winProxy = makeProxy("seat", "starsbak-window-bar", 1.5, 1.35, 1.8, 7.6, 0.72, 2.95);
  root.add(winProxy);
  interactables.push(winProxy);

  // Flanking South Entrance Olive-Tree Planters (shared geometries!)
  const olivePotGeo = new three.CylinderGeometry(0.32, 0.24, 0.52, 10);
  const oliveLeafGeo = new three.SphereGeometry(0.42, 10, 8);
  for (const px of [-2.45, 2.45]) {
    const pot = new three.Mesh(olivePotGeo, walnutMat);
    pot.position.set(px, 0.26, 5.55);
    root.add(pot);
    const foliage = new three.Mesh(oliveLeafGeo, leafMat);
    foliage.position.set(px, 0.92, 5.55);
    balancedGroup.add(foliage);
  }

  // =========================================================================
  // 7. CEILING BEAMS, SHARED-GEO PENDANTS & INSTANCED HIGH-TIER EDISON BULBS
  // =========================================================================
  const beamGeo = new three.BoxGeometry(roomW - 0.4, 0.24, 0.26);
  for (const bz of [-3.2, 0.45, 3.8]) {
    const beam = new three.Mesh(beamGeo, walnutMat);
    beam.position.set(0, wallH - 0.14, bz);
    balancedGroup.add(beam);
  }
  const cordGeo = new three.CylinderGeometry(0.015, 0.015, 1.15, 6);
  const domeGeo = new three.ConeGeometry(0.24, 0.22, 12);
  const bulbGeo = new three.SphereGeometry(0.075, 7, 6);
  const pendantPositions: ReadonlyArray<[number, number]> = [
    [-2.4, -4.9],
    [0.3, -4.9],
    [3.2, -4.9],
    [-1.1, 0.45],
    [1.1, 0.45],
  ];
  for (const [px, pz] of pendantPositions) {
    const cord = new three.Mesh(cordGeo, ironMat);
    cord.position.set(px, 3.85, pz);
    balancedGroup.add(cord);
    const dome = new three.Mesh(domeGeo, brassMat);
    dome.position.set(px, 3.24, pz);
    balancedGroup.add(dome);
  }

  // 16 Instanced Warm Edison & Pendant Bulbs in 1 single draw call (High tier!)
  const bulbInst = new three.InstancedMesh(bulbGeo, warmGlowMat, 16);
  let bIdx = 0;
  for (const [px, pz] of pendantPositions) {
    tmpDummy.position.set(px, 3.12, pz);
    tmpDummy.rotation.set(0, 0, 0);
    tmpDummy.scale.setScalar(1);
    tmpDummy.updateMatrix();
    bulbInst.setMatrixAt(bIdx++, tmpDummy.matrix);
  }
  for (let i = 0; i < 11; i += 1) {
    tmpDummy.position.set(-7.2 + i * 1.44, 3.72 - Math.sin((i / 10) * Math.PI) * 0.28, -1.6);
    tmpDummy.updateMatrix();
    bulbInst.setMatrixAt(bIdx++, tmpDummy.matrix);
  }
  bulbInst.instanceMatrix.needsUpdate = true;
  highGroup.add(bulbInst);

  // Warm Layered Café Point Lights
  const mainLight = new three.PointLight("#FFE1B0", 1.75, 28, 1.05);
  mainLight.position.set(0, 4.05, 0.2);
  root.add(mainLight);
  const barLight = new three.PointLight("#FFD28A", 1.35, 18, 1.1);
  barLight.position.set(0.5, 3.4, -4.5);
  root.add(barLight);

  let brewingActive = false;
  let readyOrderActive = false;
  let brewSec = 0;

  function applyStoreVisual(visual: StoreLiveVisualState | null, dt: number) {
    brewingActive = Boolean(visual?.isEspressoBrewing);
    readyOrderActive = Boolean(visual?.hasReadyClaimOrder);
    readyPickupTray.visible = readyOrderActive;
    espressoStream.visible = brewingActive;
    espressoSteam.visible = brewingActive;
    if (readyOrderActive) {
      readyHalo.rotation.z += dt * 2.2;
    }
    if (brewingActive) {
      brewSec = (brewSec + dt * 4) % 1;
      espressoSteam.position.y = 1.92 + brewSec * 0.45;
      espressoSteam.scale.setScalar(0.8 + brewSec * 0.65);
    } else {
      brewSec = 0;
    }
  }

  function setQuality(quality: WorldGraphicsQuality) {
    balancedGroup.visible = quality !== "eco";
    highGroup.visible = quality === "high";
  }

  function animate(
    nowSec: number,
    dt: number,
    playerX: number,
    playerZ: number,
    reducedMotion: boolean,
  ) {
    animateShopKeeper(
      keeperRig,
      keeperPos,
      playerX,
      playerZ,
      nowSec,
      dt,
      reducedMotion,
      brewingActive ? "coffee" : null,
    );
  }

  function dispose() {
    keeperRig.dispose();
    disposeObject3DTree(three, root);
  }

  const hitboxGrid = new SpatialHitboxGrid(
    hitboxes,
    toInteriorWorldBounds(STARSBAK_INTERIOR_BOUNDS),
    2.0,
  );

  return {
    shopId: "starsbak",
    meta: STARSBAK_META,
    bounds: STARSBAK_INTERIOR_BOUNDS,
    cameraConfig: STARSBAK_CAMERA_CONFIG,
    root,
    floorMesh,
    interactables,
    hitboxes,
    hitboxGrid,
    stations,
    keeperRig,
    keeperPos,
    keeperName: STARSBAK_META.keeperName,
    sceneBg: "#1B1512",
    fogColor: "#1B1512",
    ambientHex: "#FFEAD2",
    ambientIntensity: 0.72,
    hemiSkyHex: "#FFE9CC",
    hemiGroundHex: "#6D4C37",
    hemiIntensity: 1.05,
    sunIntensity: 1.05,
    setQuality,
    applyStoreVisual,
    animate,
    dispose,
  };
}
