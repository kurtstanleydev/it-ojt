import type * as THREE from "three";
import {
  aabbFromCenter,
  aabbFromRect,
  SpatialHitboxGrid,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import {
  SEVEN_EVELYN_INTERIOR_BOUNDS,
  toInteriorWorldBounds,
} from "@/lib/world/layout";
import {
  createThreeAvatarRig,
  type AvatarSharedKit,
} from "@/lib/world/three-avatar";
import {
  createCedarSlatTexture,
  createExitMatTexture,
  createPlasterWallTexture,
  createSevenChillerTexture,
  createSevenCliqqTexture,
  createSevenSlurpeeSignTexture,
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
  StoreLiveVisualState,
  WorldGraphicsQuality,
} from "@/lib/world/types";

export const SEVEN_EVELYN_META = {
  shopId: "seven-evelyn" as const,
  title: "Seven Evelyn",
  keeperName: "Kuya Jun",
  greeting:
    "Good day po! Browse the aisles, swirl a Slurpee, brew City Café, use CLiQQ or the ATM, then check out here & dine!",
};

export const SEVEN_EVELYN_CAMERA_CONFIG = {
  defaultDist: 14.5,
  compactDist: 13.2,
  minDist: 4.5,
  maxDist: 24.0,
  shadowSpan: 11.5,
  shadowFar: 42,
  orbitLookZ: -0.25,
} as const;

/**
 * Pure geometry-matched Seven Evelyn flagship interior hitboxes & stations (exported for deterministic tests).
 */
export function buildSevenEvelynLayoutData(): {
  hitboxes: WorldHitbox[];
  stations: ShopInteriorStation[];
} {
  const hitboxes: WorldHitbox[] = [
    // North-Center Checkout, Siopao Steamer, Big Bite Roller & Barcode Belt
    aabbFromRect(-3.2, -6.4, 6.4, 2.02),
    // NW Slurpee & Big Gulp Beverage Bar
    aabbFromRect(-8.8, -6.45, 4.7, 1.72),
    // NE City Café Espresso Bar, Pastry Case & Busog Meal Microwaves
    aabbFromRect(4.1, -6.45, 4.7, 1.72),
    // West Wing Double-Sided Retail Snack & Noodle Gondola Aisles (wide 2.0m+ aisles!)
    aabbFromCenter(-6.6, -0.15, 1.12, 3.88),
    aabbFromCenter(-3.55, -0.15, 1.12, 3.88),
    // SW CLiQQ Touchscreen Kiosk & 24/7 Bank ATM
    aabbFromCenter(-8.2, 3.75, 0.85, 0.92),
    aabbFromCenter(-8.2, 5.15, 0.85, 0.96),
    // Center-East Fresh Grab-and-Go Ready-to-Eat Island (wide 4.65m central promenade!)
    aabbFromCenter(2.45, -0.15, 1.72, 2.46),
    // East Wall 6-Bay Illuminated Cold Beverage Chiller Wall
    aabbFromCenter(8.45, -0.05, 1.15, 4.86),
    // SE Flagship Communal Oak Study/Dining Table & East Window High Bar
    aabbFromCenter(4.55, 3.65, 2.44, 1.06),
    aabbFromCenter(8.35, 4.35, 0.92, 2.46),
    // CLAYGO Clean-As-You-Go Station & South Entrance Anti-Theft EAS Security Gates
    aabbFromCenter(2.85, 5.55, 0.88, 0.62),
    aabbFromCenter(-1.85, 5.45, 0.28, 0.6),
    aabbFromCenter(1.85, 5.45, 0.28, 0.6),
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
      label: `Checkout with ${SEVEN_EVELYN_META.keeperName}`,
      hint: "Scan & Pay",
      interactX: 0.65,
      interactZ: -3.65,
    },
    {
      id: "sev-slurpee-station",
      kind: "experience",
      experienceAction: "sev-slurpee",
      label: "Slurpee & Big Gulp Bar",
      hint: "Self-Serve Freeze",
      interactX: -6.35,
      interactZ: -3.95,
      actionX: -6.35,
      actionZ: -4.24,
      actionYaw: Math.PI,
      unseatX: -6.35,
      unseatZ: -3.85,
    },
    {
      id: "sev-siopao-station",
      kind: "experience",
      experienceAction: "sev-siopao",
      label: "Siopao Steamer & Big Bite",
      hint: "Hot Food Counter",
      interactX: -2.25,
      interactZ: -3.85,
      actionX: -2.25,
      actionZ: -4.02,
      actionYaw: Math.PI,
      unseatX: -2.25,
      unseatZ: -3.65,
    },
    {
      id: "sev-citycafe-station",
      kind: "experience",
      experienceAction: "sev-citycafe",
      label: "City Café Espresso Bar",
      hint: "Brew Fresh Coffee",
      interactX: 6.15,
      interactZ: -3.95,
      actionX: 6.15,
      actionZ: -4.24,
      actionYaw: Math.PI,
      unseatX: 6.15,
      unseatZ: -3.85,
    },
    {
      id: "sev-microwave-station",
      kind: "experience",
      experienceAction: "sev-microwave",
      label: "Busog Meal Microwave",
      hint: "Reheat Meal Hot",
      interactX: 8.0,
      interactZ: -3.95,
      actionX: 8.0,
      actionZ: -4.22,
      actionYaw: Math.PI,
      unseatX: 8.0,
      unseatZ: -3.85,
    },
    {
      id: "sev-snacks-station",
      kind: "experience",
      experienceAction: "sev-aisle",
      label: "Snack & Noodle Aisle",
      hint: "Add to Basket",
      interactX: -5.08,
      interactZ: -0.15,
    },
    {
      id: "sev-fresh-station",
      kind: "experience",
      experienceAction: "sev-fresh",
      label: "Fresh Busog Meals",
      hint: "Grab & Go Island",
      interactX: 0.95,
      interactZ: -0.15,
    },
    {
      id: "sev-chiller-station",
      kind: "experience",
      experienceAction: "sev-chiller",
      label: "2°C Cold Beverage Chiller",
      hint: "Chilled Drinks",
      interactX: 6.85,
      interactZ: -0.05,
    },
    {
      id: "sev-cliqq-station",
      kind: "experience",
      experienceAction: "sev-cliqq",
      label: "CLiQQ Bills & E-Load",
      hint: "Print Payment Slip",
      interactX: -7.05,
      interactZ: 3.75,
      actionX: -7.28,
      actionZ: 3.75,
      actionYaw: -Math.PI * 0.5,
      unseatX: -6.95,
      unseatZ: 3.75,
    },
    {
      id: "sev-atm-station",
      kind: "experience",
      experienceAction: "sev-atm",
      label: "24/7 Bank ATM",
      hint: "Withdraw Cash",
      interactX: -7.05,
      interactZ: 5.15,
      actionX: -7.28,
      actionZ: 5.15,
      actionYaw: -Math.PI * 0.5,
      unseatX: -6.95,
      unseatZ: 5.15,
    },
    {
      id: "sev-claygo-station",
      kind: "experience",
      experienceAction: "sev-claygo",
      label: "CLAYGO Trash & Trays",
      hint: "Clean As You Go",
      interactX: 2.85,
      interactZ: 4.72,
    },
    {
      id: "sev-table-north",
      kind: "seat",
      label: "Sit at Communal Table",
      hint: "Dine & Charge",
      interactX: 4.55,
      interactZ: 2.25,
      seatX: 4.55,
      seatZ: 2.74,
      seatYaw: 0,
      tableX: 4.55,
      tableY: 0.79,
      tableZ: 3.38,
      unseatX: 4.55,
      unseatZ: 2.25,
    },
    {
      id: "sev-table-south",
      kind: "seat",
      label: "Sit at Communal Table",
      hint: "Dine & Charge",
      interactX: 4.55,
      interactZ: 5.05,
      seatX: 4.55,
      seatZ: 4.56,
      seatYaw: Math.PI,
      tableX: 4.55,
      tableY: 0.79,
      tableZ: 3.92,
      unseatX: 4.55,
      unseatZ: 5.05,
    },
    {
      id: "sev-window-bar",
      kind: "seat",
      label: "Sit at Window Bar",
      hint: "Busog Meal Stool",
      interactX: 6.65,
      interactZ: 4.35,
      seatX: 7.42,
      seatZ: 4.35,
      seatYaw: Math.PI * 0.5,
      tableX: 8.18,
      tableY: 0.86,
      tableZ: 4.35,
      unseatX: 6.65,
      unseatZ: 4.35,
    },
  ];

  return { hitboxes, stations };
}

/**
 * Expanded Modern Flagship Seven Evelyn 24/7 Lifestyle Store Interior (18.4m x 13.6m):
 * Grounded in PH flagship 7-Eleven stores — bright white/oak finishes, signature O-G-R crown bands,
 * Hot Food Theater (Siopao Steamer, Big Bite Roller, Barcode Belt), Slurpee & Big Gulp Bar,
 * City Café Espresso & Busog Meal Microwaves, 48 Instanced Snack Gondola Packs, CLiQQ Kiosk + ATM,
 * 6-Bay Illuminated Cold Beverage Chiller Wall, Grab-and-Go Fresh Island & CLAYGO Dining Lounge!
 */
export function buildSevenEvelynInterior(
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
    kind: "counter" | "seat" | "exit" | "experience",
    id: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => proxyKit.create("interiorKind", kind, "interiorId", id, w, h, d, x, y, z);

  const { hitboxes, stations } = buildSevenEvelynLayoutData();
  const interactables: THREE.Object3D[] = [];
  const augerSpins: THREE.Object3D[] = [];
  const hotdogRollers: THREE.Mesh[] = [];
  const dummy = new three.Object3D();

  const roomW = 18.4;
  const roomD = 13.6;
  const wallH = 4.1;
  const halfW = roomW * 0.5;
  const halfD = roomD * 0.5;

  // Shared Crisp Flagship 7-Evelyn Materials
  const wallMat = new three.MeshLambertMaterial({
    map: createPlasterWallTexture(three, "#F8FAFC", anisotropy),
  });
  const cedarMat = new three.MeshLambertMaterial({
    map: createCedarSlatTexture(three, anisotropy),
  });
  const wainscotMat = new three.MeshLambertMaterial({ color: "#E2E8F0" });
  const sevOrange = new three.MeshLambertMaterial({ color: "#F97316" });
  const sevGreen = new three.MeshLambertMaterial({ color: "#008163" });
  const sevRed = new three.MeshLambertMaterial({ color: "#EE2526" });
  const whiteMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const creamMat = new three.MeshLambertMaterial({ color: "#FFFBEB" });
  const oakMat = new three.MeshLambertMaterial({ color: "#C69060" });
  const darkMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const slateMat = new three.MeshLambertMaterial({ color: "#334155" });
  const blueMat = new three.MeshLambertMaterial({ color: "#0284C7" });
  const cyanGlowMat = new three.MeshBasicMaterial({ color: "#38BDF8" });
  const redGlowMat = new three.MeshBasicMaterial({ color: "#EF4444" });
  const greenGlowMat = new three.MeshBasicMaterial({ color: "#4ADE80" });
  const amberGlowMat = new three.MeshBasicMaterial({ color: "#FDBA74" });
  const ledCoolMat = new three.MeshBasicMaterial({ color: "#F0FDFF" });
  const chillerFloorGlowMat = new three.MeshBasicMaterial({
    color: "#7DD3FC",
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const chromeMat = new three.MeshStandardMaterial({
    color: "#E2E8F0",
    metalness: 0.72,
    roughness: 0.22,
  });
  const glassMat = new three.MeshBasicMaterial({
    color: "#E0F7FF",
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });

  // 1. Bright Terrazzo-Speckled 24/7 Flagship Tile Floor (walkable raycast surface!)
  const floorTex = createShopFloorTileTexture(three, "seven-evelyn", anisotropy, 9, 6.5);
  const floorMesh = new three.Mesh(
    new three.BoxGeometry(roomW, 0.2, roomD),
    [
      slateMat,
      slateMat,
      new three.MeshLambertMaterial({ map: floorTex }),
      slateMat,
      slateMat,
      slateMat,
    ],
  );
  floorMesh.position.set(0, -0.1, 0);
  floorMesh.receiveShadow = true;
  floorMesh.userData.isFloor = true;
  root.add(floorMesh);

  // Subtle warm oak floor inlay defining the SE Dining & Study Lounge!
  const loungeInlay = new three.Mesh(new three.PlaneGeometry(5.6, 4.6), oakMat);
  loungeInlay.rotation.x = -Math.PI / 2;
  loungeInlay.position.set(5.9, 0.012, 3.8);
  loungeInlay.receiveShadow = true;
  root.add(loungeInlay);

  // 2. Cutaway Walls + Iconic Upper O-G-R Tri-Band Crown Stripes + South Portal + EAS Security Gates
  const northWall = new three.Mesh(new three.BoxGeometry(roomW + 0.56, wallH, 0.28), wallMat);
  northWall.position.set(0, wallH * 0.5, -halfD - 0.14);
  northWall.receiveShadow = true;
  root.add(northWall);
  const northWain = new three.Mesh(new three.BoxGeometry(roomW, 0.9, 0.08), wainscotMat);
  northWain.position.set(0, 0.45, -halfD + 0.04);
  root.add(northWain);

  for (const [sy, mat] of [
    [3.78, sevOrange],
    [3.58, sevGreen],
    [3.38, sevRed],
  ] as const) {
    const nBand = new three.Mesh(new three.BoxGeometry(roomW, 0.16, 0.06), mat);
    nBand.position.set(0, sy, -halfD + 0.04);
    root.add(nBand);
    for (const side of [-1, 1] as const) {
      const sBand = new three.Mesh(new three.BoxGeometry(0.06, 0.16, roomD), mat);
      sBand.position.set(side * (halfW - 0.04), sy, 0);
      root.add(sBand);
    }
  }

  for (const side of [-1, 1] as const) {
    const sWall = new three.Mesh(new three.BoxGeometry(0.28, wallH, roomD), wallMat);
    sWall.position.set(side * (halfW + 0.14), wallH * 0.5, 0);
    sWall.receiveShadow = true;
    root.add(sWall);
    const sWain = new three.Mesh(new three.BoxGeometry(0.08, 0.9, roomD - 0.06), wainscotMat);
    sWain.position.set(side * (halfW - 0.04), 0.45, 0);
    root.add(sWain);
  }

  // Low South Cutaway Sill + O-G-R Portal Columns + Twin EAS Security Gates + Glowing EXIT Mat
  for (const side of [-1, 1] as const) {
    const sill = new three.Mesh(new three.BoxGeometry(7.3, 0.26, 0.24), wainscotMat);
    sill.position.set(side * 5.55, 0.13, halfD + 0.06);
    root.add(sill);
    const pCol = new three.Mesh(new three.BoxGeometry(0.32, 2.7, 0.32), sevGreen);
    pCol.position.set(side * 1.78, 1.35, halfD + 0.06);
    root.add(pCol);
    const pBand = new three.Mesh(new three.BoxGeometry(0.36, 0.22, 0.36), sevOrange);
    pBand.position.set(side * 1.78, 2.24, halfD + 0.06);
    root.add(pBand);
    // Slim Anti-Theft EAS Security Gate Pillar flanking entrance!
    const easFrame = new three.Mesh(new three.BoxGeometry(0.14, 1.48, 0.48), whiteMat);
    easFrame.position.set(side * 1.85, 0.74, 5.45);
    easFrame.castShadow = true;
    root.add(easFrame);
    const easLed = new three.Mesh(new three.BoxGeometry(0.16, 0.08, 0.42), greenGlowMat);
    easLed.position.set(side * 1.85, 1.44, 5.45);
    root.add(easLed);
  }
  const exitHeader = new three.Mesh(new three.BoxGeometry(3.88, 0.28, 0.34), sevGreen);
  exitHeader.position.set(0, 2.75, halfD + 0.06);
  root.add(exitHeader);

  const exitMatTex = createExitMatTexture(three, "#008163", anisotropy);
  const exitMat = new three.Mesh(
    new three.BoxGeometry(2.75, 0.03, 1.1),
    [
      slateMat,
      slateMat,
      new three.MeshLambertMaterial({ map: exitMatTex }),
      slateMat,
      slateMat,
      slateMat,
    ],
  );
  exitMat.position.set(0, 0.015, SEVEN_EVELYN_INTERIOR_BOUNDS.exitThresholdZ);
  root.add(exitMat);
  const exitProxy = makeProxy("exit", "exit-door", 3.0, 1.5, 1.3, 0, 0.75, 6.08);
  root.add(exitProxy);
  interactables.push(exitProxy);

  // Twin Bright Crisp 24/7 Convenience Store Ceiling Lights
  const keyLightL = new three.PointLight("#F4FDFF", 2.25, 34, 0.95);
  keyLightL.position.set(-4.4, 3.75, -0.3);
  const keyLightR = new three.PointLight("#F4FDFF", 2.25, 34, 0.95);
  keyLightR.position.set(4.4, 3.75, -0.3);
  root.add(keyLightL, keyLightR);

  // 3. NORTH-CENTER: Checkout Counter + Kuya Jun + Glass Siopao Steamer + Big Bite Roller + Barcode Belt
  const keeperPos = { x: 0, z: -5.85 };
  const keeperRig = createThreeAvatarRig(
    three,
    avatarKit,
    { shirtColor: "#F97316", skinColor: "#DDA982", accessory: "cap" },
    { apronColor: "#008163", hideBackpack: true },
  );
  keeperRig.root.position.set(keeperPos.x, 0, keeperPos.z);
  root.add(keeperRig.root);

  const counterBase = new three.Mesh(new three.BoxGeometry(6.2, 0.98, 1.02), whiteMat);
  counterBase.position.set(0, 0.49, -4.95);
  counterBase.castShadow = true;
  root.add(counterBase);
  const counterTop = new three.Mesh(new three.BoxGeometry(6.36, 0.1, 1.16), sevGreen);
  counterTop.position.set(0, 1.03, -4.95);
  root.add(counterTop);
  const counterStripe = new three.Mesh(new three.BoxGeometry(6.24, 0.12, 1.05), sevOrange);
  counterStripe.position.set(0, 0.84, -4.95);
  root.add(counterStripe);

  // Center POS Terminal
  const posBody = new three.Mesh(new three.BoxGeometry(0.52, 0.36, 0.4), darkMat);
  posBody.position.set(0, 1.26, -4.95);
  root.add(posBody);
  const posScr = new three.Mesh(new three.PlaneGeometry(0.42, 0.24), cyanGlowMat);
  posScr.position.set(0, 1.3, -4.74);
  root.add(posScr);

  // LEFT COUNTER: Illuminated 3D Siopao Steamer Cabinet + Animated Active Jumbo Siopao + Big Bite Roller!
  const steamerBase = new three.Mesh(new three.BoxGeometry(0.96, 0.16, 0.68), sevRed);
  steamerBase.position.set(-2.25, 1.16, -4.92);
  root.add(steamerBase);
  const steamerGlass = new three.Mesh(new three.BoxGeometry(0.9, 0.58, 0.62), glassMat);
  steamerGlass.position.set(-2.25, 1.52, -4.92);
  root.add(steamerGlass);
  const steamerLid = new three.Mesh(new three.BoxGeometry(0.94, 0.08, 0.66), sevRed);
  steamerLid.position.set(-2.25, 1.84, -4.92);
  root.add(steamerLid);
  const bunGeo = new three.SphereGeometry(0.105, 10, 8);
  for (const [bx, by] of [
    [-2.5, 1.34],
    [-2.0, 1.34],
    [-2.42, 1.56],
    [-2.08, 1.56],
  ] as const) {
    const bun = new three.Mesh(bunGeo, whiteMat);
    bun.scale.set(1.05, 0.82, 1.05);
    bun.position.set(bx, by, -4.92);
    root.add(bun);
  }
  const activeSiopao = new three.Group();
  activeSiopao.position.set(-2.25, 1.34, -4.86);
  const activeBun = new three.Mesh(bunGeo, whiteMat);
  activeBun.scale.set(1.12, 0.86, 1.12);
  activeSiopao.add(activeBun);
  const bunStamp = new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 0.014, 10), sevRed);
  bunStamp.position.y = 0.09;
  activeSiopao.add(bunStamp);
  root.add(activeSiopao);

  // Big Bite Hotdog Roller Grill (-1.15, -4.92)
  const rollerBase = new three.Mesh(new three.BoxGeometry(0.76, 0.14, 0.56), chromeMat);
  rollerBase.position.set(-1.15, 1.15, -4.92);
  root.add(rollerBase);
  const dogGeo = new three.CapsuleGeometry(0.042, 0.26, 6, 8);
  for (let d = 0; d < 3; d += 1) {
    const dog = new three.Mesh(dogGeo, sevRed);
    dog.rotation.z = Math.PI / 2;
    dog.position.set(-1.15, 1.26, -5.06 + d * 0.14);
    balancedGroup.add(dog);
    hotdogRollers.push(dog);
  }

  const siopaoProxy = makeProxy("experience", "sev-siopao-station", 1.85, 2.0, 1.5, -2.0, 1.0, -4.92);
  root.add(siopaoProxy);
  interactables.push(siopaoProxy);

  // RIGHT COUNTER: Midnight Barcode Scanner Belt + Flashing Red Laser + Sliding Snack Box!
  const belt = new three.Mesh(new three.BoxGeometry(1.72, 0.06, 0.62), darkMat);
  belt.position.set(2.05, 1.11, -4.92);
  root.add(belt);
  const scanPad = new three.Mesh(new three.BoxGeometry(0.36, 0.07, 0.36), chromeMat);
  scanPad.position.set(2.05, 1.115, -4.92);
  root.add(scanPad);
  const scanLaserMat = new three.MeshBasicMaterial({
    color: "#FF1E2D",
    transparent: true,
    opacity: 0,
  });
  const scanLaser = new three.Mesh(new three.PlaneGeometry(0.44, 0.44), scanLaserMat);
  scanLaser.rotation.x = -Math.PI / 2;
  scanLaser.position.set(2.05, 1.16, -4.92);
  root.add(scanLaser);
  const scanItem = new three.Mesh(new three.BoxGeometry(0.24, 0.24, 0.24), sevOrange);
  scanItem.position.set(2.05, 1.26, -4.92);
  root.add(scanItem);

  // Backlit Overhead 24/7 Survival Menu Board on North Wall
  const sevMenuTex = createShopBoardTexture(three, {
    header: "7 EVELYN · 24/7 SURVIVAL",
    rows: [
      ["Sisig Busog Meal", "₱55"],
      ["Jumbo Siopao Asado", "₱49"],
      ["City Café Brew / Big Bite", "₱39"],
      ["Slurpee / Big Gulp Ice", "₱45"],
    ],
    bg: "#FFFFFF",
    headerBg: "#008163",
    accent: "#F97316",
    textColor: "#1E293B",
    anisotropy,
  });
  const sevBoard = makeFrontPanel(three, 5.2, 1.62, 0.14, sevMenuTex, sevGreen, 0.34);
  sevBoard.position.set(0, 2.45, -halfD + 0.12);
  root.add(sevBoard);

  const counterProxy = makeProxy("counter", "shop-counter", 4.1, 2.4, 2.35, 1.05, 1.2, -5.2);
  root.add(counterProxy);
  interactables.push(counterProxy);

  // 4. NORTH-WEST: Slurpee & Big Gulp Self-Serve Beverage Bar (-6.45, -5.45)
  const nwCounter = new three.Mesh(new three.BoxGeometry(4.65, 1.0, 1.25), whiteMat);
  nwCounter.position.set(-6.45, 0.5, -5.45);
  nwCounter.castShadow = true;
  root.add(nwCounter);
  const nwTop = new three.Mesh(new three.BoxGeometry(4.72, 0.08, 1.32), darkMat);
  nwTop.position.set(-6.45, 1.04, -5.45);
  root.add(nwTop);
  const nwStripe = new three.Mesh(new three.BoxGeometry(4.68, 0.16, 0.06), sevOrange);
  nwStripe.position.set(-6.45, 0.82, -4.81);
  root.add(nwStripe);

  // Iconic 3-Flavor Illuminated Slurpee Machine + Animated Lever + Rising Slurpee Swirl Cone!
  const slurpBody = new three.Mesh(new three.BoxGeometry(1.56, 1.1, 0.82), darkMat);
  slurpBody.position.set(-6.35, 1.63, -5.42);
  slurpBody.castShadow = true;
  root.add(slurpBody);
  const barrelGeo = new three.CylinderGeometry(0.15, 0.15, 0.52, 12);
  const paddleGeo = new three.BoxGeometry(0.2, 0.42, 0.04);
  for (const [tx, mat] of [
    [-6.78, cyanGlowMat],
    [-6.35, redGlowMat],
    [-5.92, greenGlowMat],
  ] as const) {
    const barrel = new three.Mesh(barrelGeo, mat);
    barrel.position.set(tx, 1.82, -4.98);
    root.add(barrel);
    const paddle = new three.Mesh(paddleGeo, whiteMat);
    paddle.position.set(tx, 1.82, -4.98);
    balancedGroup.add(paddle);
    augerSpins.push(paddle);
  }
  const slurpeeLever = new three.Group();
  slurpeeLever.position.set(-6.35, 1.5, -4.98);
  const leverArm = new three.Mesh(new three.CylinderGeometry(0.022, 0.022, 0.24, 8), chromeMat);
  leverArm.position.set(0, 0.1, 0.06);
  leverArm.rotation.x = 0.35;
  slurpeeLever.add(leverArm);
  const leverKnob = new three.Mesh(new three.SphereGeometry(0.045, 8, 7), sevOrange);
  leverKnob.position.set(0, 0.2, 0.11);
  slurpeeLever.add(leverKnob);
  root.add(slurpeeLever);

  const slurpeeStreamMat = new three.MeshBasicMaterial({ color: "#38BDF8" });
  const slurpeeStream = new three.Mesh(
    new three.CylinderGeometry(0.022, 0.028, 0.32, 8),
    slurpeeStreamMat,
  );
  slurpeeStream.position.set(-6.35, 1.32, -4.94);
  slurpeeStream.visible = false;
  root.add(slurpeeStream);
  const slurpeeCup = new three.Mesh(new three.CylinderGeometry(0.095, 0.072, 0.2, 12), whiteMat);
  slurpeeCup.position.set(-6.35, 1.18, -4.94);
  root.add(slurpeeCup);
  const slurpeeSwirlMat = new three.MeshBasicMaterial({ color: "#38BDF8" });
  const slurpeeSwirl = new three.Mesh(new three.ConeGeometry(0.088, 0.22, 12), slurpeeSwirlMat);
  slurpeeSwirl.position.set(-6.35, 1.28, -4.94);
  slurpeeSwirl.scale.set(0.1, 0.1, 0.1);
  root.add(slurpeeSwirl);

  // Big Gulp Fountain (-4.82) & Cup Dispenser Stack (-8.05)
  const gulpTower = new three.Mesh(new three.BoxGeometry(0.92, 0.92, 0.68), slateMat);
  gulpTower.position.set(-4.82, 1.54, -5.42);
  root.add(gulpTower);
  const gulpBadge = new three.Mesh(new three.BoxGeometry(0.84, 0.26, 0.06), blueMat);
  gulpBadge.position.set(-4.82, 1.82, -5.06);
  root.add(gulpBadge);
  for (const cx of [-8.28, -7.92]) {
    const cStack = new three.Mesh(new three.CylinderGeometry(0.09, 0.09, 0.42, 10), whiteMat);
    cStack.position.set(cx, 1.28, -5.32);
    balancedGroup.add(cStack);
  }

  const slurpeeSignTex = createSevenSlurpeeSignTexture(three, anisotropy);
  const slurpeeSign = makeFrontPanel(three, 4.3, 1.15, 0.12, slurpeeSignTex, darkMat, 0.45);
  slurpeeSign.position.set(-6.45, 2.78, -halfD + 0.12);
  root.add(slurpeeSign);

  const slurpeeProxy = makeProxy("experience", "sev-slurpee-station", 2.8, 2.2, 1.8, -6.35, 1.1, -5.25);
  root.add(slurpeeProxy);
  interactables.push(slurpeeProxy);

  // 5. NORTH-EAST: City Café Espresso Bar & Twin Busog Meal Microwaves (6.45, -5.45)
  const neCounter = new three.Mesh(new three.BoxGeometry(4.65, 1.0, 1.25), cedarMat);
  neCounter.position.set(6.45, 0.5, -5.45);
  neCounter.castShadow = true;
  root.add(neCounter);
  const neTop = new three.Mesh(new three.BoxGeometry(4.72, 0.08, 1.32), darkMat);
  neTop.position.set(6.45, 1.04, -5.45);
  root.add(neTop);

  // City Café Bean-to-Cup Espresso Machine (6.15) + Animated Foam Cup & Pressure Bar!
  const cafeBody = new three.Mesh(new three.BoxGeometry(1.18, 0.94, 0.72), darkMat);
  cafeBody.position.set(6.15, 1.55, -5.42);
  cafeBody.castShadow = true;
  root.add(cafeBody);
  const cafeTrim = new three.Mesh(new three.BoxGeometry(1.08, 0.48, 0.06), chromeMat);
  cafeTrim.position.set(6.15, 1.48, -5.04);
  root.add(cafeTrim);
  for (const hx of [5.85, 6.45]) {
    const hopper = new three.Mesh(new three.CylinderGeometry(0.14, 0.09, 0.28, 10), amberGlowMat);
    hopper.position.set(hx, 2.14, -5.42);
    balancedGroup.add(hopper);
  }
  const cafeCup = new three.Mesh(new three.CylinderGeometry(0.082, 0.065, 0.18, 12), sevOrange);
  cafeCup.position.set(6.15, 1.17, -4.98);
  root.add(cafeCup);
  const cafeFoam = new three.Mesh(new three.SphereGeometry(0.078, 10, 8), creamMat);
  cafeFoam.position.set(6.15, 1.27, -4.98);
  cafeFoam.scale.set(0.6, 0.35, 0.6);
  root.add(cafeFoam);
  const cafePressureBar = new three.Mesh(new three.BoxGeometry(0.55, 0.09, 0.04), greenGlowMat);
  cafePressureBar.position.set(6.15, 1.84, -5.04);
  root.add(cafePressureBar);

  // Twin Commercial Busog Meal Microwaves (8.05, -5.42) with Live Glowing Reheat Window!
  const microBody = new three.Mesh(new three.BoxGeometry(1.06, 0.64, 0.72), whiteMat);
  microBody.position.set(8.05, 1.4, -5.42);
  microBody.castShadow = true;
  root.add(microBody);
  const microWinMat = new three.MeshBasicMaterial({ color: "#475569" });
  const microWin = new three.Mesh(new three.PlaneGeometry(0.66, 0.38), microWinMat);
  microWin.position.set(7.94, 1.42, -5.05);
  root.add(microWin);

  const cityCafeTex = createShopBoardTexture(three, {
    header: "CITY CAFÉ · FRESH BREW",
    rows: [
      ["French Vanilla Brew", "₱39"],
      ["Iced Mocha / Caramel", "₱59"],
      ["Ethiopian Single Origin", "₱75"],
      ["Busog Meal Reheat", "FREE"],
    ],
    bg: "#1E293B",
    headerBg: "#F97316",
    accent: "#FDBA74",
    textColor: "#F8FAFC",
    anisotropy,
  });
  const cafeBoard = makeFrontPanel(three, 4.2, 1.2, 0.12, cityCafeTex, oakMat, 0.34);
  cafeBoard.position.set(6.45, 2.78, -halfD + 0.12);
  root.add(cafeBoard);

  const cafeProxy = makeProxy("experience", "sev-citycafe-station", 2.1, 2.2, 1.8, 6.0, 1.1, -5.25);
  const microProxy = makeProxy("experience", "sev-microwave-station", 1.5, 2.0, 1.8, 8.0, 1.0, -5.25);
  root.add(cafeProxy, microProxy);
  interactables.push(cafeProxy, microProxy);

  // 6. WEST WING: 2 Double-Sided Retail Snack Gondolas with 48 Instanced Snack Packs (1 draw call!)
  const gondolaGeo = new three.BoxGeometry(1.04, 1.68, 3.8);
  const gondolaCapGeo = new three.BoxGeometry(1.08, 0.1, 3.86);
  for (const gx of [-6.6, -3.55]) {
    const rack = new three.Mesh(gondolaGeo, whiteMat);
    rack.position.set(gx, 0.84, -0.15);
    rack.castShadow = true;
    root.add(rack);
    const cap = new three.Mesh(gondolaCapGeo, sevGreen);
    cap.position.set(gx, 1.72, -0.15);
    root.add(cap);
  }
  const snackInst = new three.InstancedMesh(
    new three.BoxGeometry(0.18, 0.28, 0.36),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    48,
  );
  const snackPalette = ["#EF4444", "#FACC15", "#38BDF8", "#F97316", "#22C55E", "#A855F7"].map(
    (c) => new three.Color(c),
  );
  let sIdx = 0;
  for (const gx of [-6.6, -3.55]) {
    for (const face of [-1, 1] as const) {
      for (let shelf = 0; shelf < 2; shelf += 1) {
        for (let col = 0; col < 6; col += 1) {
          dummy.position.set(gx + face * 0.54, 0.62 + shelf * 0.56, -1.6 + col * 0.58);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          snackInst.setMatrixAt(sIdx, dummy.matrix);
          snackInst.setColorAt(sIdx, snackPalette[(sIdx + shelf) % snackPalette.length]!);
          sIdx += 1;
        }
      }
    }
  }
  snackInst.instanceMatrix.needsUpdate = true;
  if (snackInst.instanceColor) snackInst.instanceColor.needsUpdate = true;
  root.add(snackInst);

  const snacksProxyA = makeProxy("experience", "sev-snacks-station", 1.3, 1.8, 3.9, -6.6, 0.9, -0.15);
  const snacksProxyB = makeProxy("experience", "sev-snacks-station", 1.3, 1.8, 3.9, -3.55, 0.9, -0.15);
  root.add(snacksProxyA, snacksProxyB);
  interactables.push(snacksProxyA, snacksProxyB);

  // 7. SOUTH-WEST: CLiQQ Self-Service Kiosk (-8.2, 3.75) + 24/7 Bank ATM (-8.2, 5.15) facing East!
  const cliqqBody = new three.Mesh(new three.BoxGeometry(0.76, 1.88, 0.86), sevGreen);
  cliqqBody.position.set(-8.2, 0.94, 3.75);
  cliqqBody.castShadow = true;
  root.add(cliqqBody);
  const cliqqHeader = new three.Mesh(new three.BoxGeometry(0.8, 0.22, 0.9), sevOrange);
  cliqqHeader.position.set(-8.2, 1.82, 3.75);
  root.add(cliqqHeader);
  const cliqqTex = createSevenCliqqTexture(three, anisotropy);
  const cliqqScreen = new three.Mesh(
    new three.PlaneGeometry(0.66, 0.98),
    new three.MeshStandardMaterial({
      map: cliqqTex,
      emissive: "#FFFFFF",
      emissiveMap: cliqqTex,
      emissiveIntensity: 0.36,
      roughness: 0.28,
    }),
  );
  cliqqScreen.rotation.y = Math.PI / 2;
  cliqqScreen.position.set(-7.81, 1.24, 3.75);
  root.add(cliqqScreen);
  const cliqqPulseMat = new three.MeshBasicMaterial({
    color: "#F97316",
    transparent: true,
    opacity: 0,
  });
  const cliqqPulse = new three.Mesh(new three.PlaneGeometry(0.72, 1.04), cliqqPulseMat);
  cliqqPulse.rotation.y = Math.PI / 2;
  cliqqPulse.position.set(-7.79, 1.24, 3.75);
  root.add(cliqqPulse);
  const cliqqSlip = new three.Mesh(new three.BoxGeometry(0.02, 0.22, 0.16), creamMat);
  cliqqSlip.position.set(-7.8, 0.65, 3.75);
  cliqqSlip.visible = false;
  root.add(cliqqSlip);

  const cliqqProxy = makeProxy("experience", "sev-cliqq-station", 1.3, 2.0, 1.2, -8.0, 1.0, 3.75);
  root.add(cliqqProxy);
  interactables.push(cliqqProxy);

  // Recessed 24/7 Bank ATM (-8.2, 5.15)
  const atmBody = new three.Mesh(new three.BoxGeometry(0.78, 1.94, 0.88), blueMat);
  atmBody.position.set(-8.2, 0.97, 5.15);
  atmBody.castShadow = true;
  root.add(atmBody);
  const atmScr = new three.Mesh(new three.PlaneGeometry(0.54, 0.44), cyanGlowMat);
  atmScr.rotation.y = Math.PI / 2;
  atmScr.position.set(-7.8, 1.32, 5.15);
  root.add(atmScr);
  const atmProxy = makeProxy("experience", "sev-atm-station", 1.3, 2.0, 1.2, -8.0, 1.0, 5.15);
  root.add(atmProxy);
  interactables.push(atmProxy);

  // 8. CENTER-EAST: Fresh Grab-and-Go Ready-to-Eat Island (2.45, -0.15) with 16 Instanced Busog Meals!
  const islandBase = new three.Mesh(new three.BoxGeometry(1.64, 0.96, 2.38), darkMat);
  islandBase.position.set(2.45, 0.48, -0.15);
  islandBase.castShadow = true;
  root.add(islandBase);
  const islandRim = new three.Mesh(new three.BoxGeometry(1.7, 0.1, 2.44), sevGreen);
  islandRim.position.set(2.45, 0.98, -0.15);
  root.add(islandRim);
  const mealInst = new three.InstancedMesh(
    new three.BoxGeometry(0.32, 0.12, 0.24),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    16,
  );
  const mealColors = ["#F97316", "#EF4444", "#FACC15", "#22C55E"].map((c) => new three.Color(c));
  let mIdx = 0;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      dummy.position.set(1.92 + col * 0.36, 1.08, -0.92 + row * 0.5);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mealInst.setMatrixAt(mIdx, dummy.matrix);
      mealInst.setColorAt(mIdx, mealColors[(row + col) % mealColors.length]!);
      mIdx += 1;
    }
  }
  mealInst.instanceMatrix.needsUpdate = true;
  if (mealInst.instanceColor) mealInst.instanceColor.needsUpdate = true;
  root.add(mealInst);

  const freshProxy = makeProxy("experience", "sev-fresh-station", 1.9, 1.3, 2.6, 2.45, 0.65, -0.15);
  root.add(freshProxy);
  interactables.push(freshProxy);

  // 9. EAST WALL: 6-Bay Illuminated Cold Beverage Chiller Wall (8.45, -0.05)
  const chillerTex = createSevenChillerTexture(three, anisotropy);
  const chillerBox = new three.Mesh(new three.BoxGeometry(1.06, 2.55, 4.78), darkMat);
  chillerBox.position.set(8.48, 1.275, -0.05);
  chillerBox.castShadow = true;
  root.add(chillerBox);
  const chillerFront = new three.Mesh(
    new three.PlaneGeometry(4.56, 2.28),
    new three.MeshStandardMaterial({
      map: chillerTex,
      emissive: "#E0F7FF",
      emissiveMap: chillerTex,
      emissiveIntensity: 0.44,
      roughness: 0.2,
    }),
  );
  chillerFront.rotation.y = -Math.PI / 2;
  chillerFront.position.set(7.94, 1.3, -0.05);
  root.add(chillerFront);
  const chillerGlow = new three.Mesh(new three.PlaneGeometry(1.6, 4.7), chillerFloorGlowMat);
  chillerGlow.rotation.x = -Math.PI / 2;
  chillerGlow.position.set(7.1, 0.016, -0.05);
  highGroup.add(chillerGlow);

  const chillerProxy = makeProxy("experience", "sev-chiller-station", 1.8, 2.4, 4.8, 7.6, 1.2, -0.05);
  root.add(chillerProxy);
  interactables.push(chillerProxy);

  // 10. SOUTH-EAST: Communal Oak Study/Dining Table + Window Bar + CLAYGO Station (3 Sittable Seats!)
  const commTable = new three.Mesh(new three.BoxGeometry(2.36, 0.09, 0.98), oakMat);
  commTable.position.set(4.55, 0.74, 3.65);
  commTable.castShadow = true;
  root.add(commTable);
  for (const lx of [3.65, 5.45]) {
    const leg = new three.Mesh(new three.BoxGeometry(0.12, 0.72, 0.76), darkMat);
    leg.position.set(lx, 0.36, 3.65);
    root.add(leg);
  }
  const chargeStrip = new three.Mesh(new three.BoxGeometry(0.75, 0.04, 0.12), darkMat);
  chargeStrip.position.set(4.55, 0.8, 3.65);
  balancedGroup.add(chargeStrip);

  const stoolGeo = new three.CylinderGeometry(0.27, 0.24, 0.44, 12);
  for (const [sx, sz, id] of [
    [4.55, 2.74, "sev-table-north"],
    [4.55, 4.56, "sev-table-south"],
  ] as const) {
    const stool = new three.Mesh(stoolGeo, sevOrange);
    stool.position.set(sx, 0.22, sz);
    stool.castShadow = true;
    root.add(stool);
    const sProxy = makeProxy("seat", id, 1.4, 1.0, 1.1, sx, 0.5, sz);
    root.add(sProxy);
    interactables.push(sProxy);
  }

  // East Window High Dining Bar (8.35, 4.35) + Twin Bar Stools
  const winBar = new three.Mesh(new three.BoxGeometry(0.84, 0.08, 2.38), oakMat);
  winBar.position.set(8.35, 0.82, 4.35);
  winBar.castShadow = true;
  root.add(winBar);
  const winBarLeg = new three.Mesh(new three.BoxGeometry(0.16, 0.8, 2.1), darkMat);
  winBarLeg.position.set(8.56, 0.4, 4.35);
  root.add(winBarLeg);
  for (const sz of [3.85, 4.85]) {
    const barStool = new three.Mesh(new three.CylinderGeometry(0.24, 0.2, 0.5, 12), sevGreen);
    barStool.position.set(7.42, 0.25, sz);
    barStool.castShadow = true;
    root.add(barStool);
  }
  const winBarProxy = makeProxy("seat", "sev-window-bar", 1.5, 1.1, 2.3, 7.65, 0.55, 4.35);
  root.add(winBarProxy);
  interactables.push(winBarProxy);

  // CLAYGO Clean-As-You-Go Waste & Tray Sorting Bin (2.85, 5.55)
  const claygoBody = new three.Mesh(new three.BoxGeometry(0.84, 0.96, 0.58), sevGreen);
  claygoBody.position.set(2.85, 0.48, 5.55);
  claygoBody.castShadow = true;
  root.add(claygoBody);
  const claygoTop = new three.Mesh(new three.BoxGeometry(0.88, 0.1, 0.62), sevOrange);
  claygoTop.position.set(2.85, 1.0, 5.55);
  root.add(claygoTop);
  const claygoProxy = makeProxy("experience", "sev-claygo-station", 1.2, 1.3, 1.0, 2.85, 0.65, 5.55);
  root.add(claygoProxy);
  interactables.push(claygoProxy);

  // 11. OVERHEAD FLAGSHIP ARCHITECTURE (Instanced Oak Baffles + High-Tier Linear Cool LED Strips!)
  const baffleInst = new three.InstancedMesh(
    new three.BoxGeometry(17.6, 0.14, 0.16),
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

  const ledGeo = new three.BoxGeometry(5.2, 0.07, 0.2);
  for (const [lx, lz] of [
    [-4.6, -2.1],
    [4.6, -2.1],
    [-4.6, 2.0],
    [4.6, 2.0],
  ] as const) {
    const tube = new three.Mesh(ledGeo, ledCoolMat);
    tube.position.set(lx, 3.74, lz);
    highGroup.add(tube);
  }

  const hitboxGrid = new SpatialHitboxGrid(
    hitboxes,
    toInteriorWorldBounds(SEVEN_EVELYN_INTERIOR_BOUNDS),
    2.0,
  );

  let activeQuality: WorldGraphicsQuality = "balanced";
  let lastActionSeq = 0;
  let slurpeeTimer = 0;
  let cafeTimer = 0;
  let scanFlash = 0;
  let cliqqFlash = 0;

  function setQuality(quality: WorldGraphicsQuality) {
    activeQuality = quality;
    balancedGroup.visible = quality !== "eco";
    highGroup.visible = quality === "high";
  }

  function applyStoreVisual(visual: StoreLiveVisualState | null, dt: number) {
    if (visual && visual.actionSeq !== lastActionSeq) {
      lastActionSeq = visual.actionSeq;
      if (visual.activeAction === "dispense-slurpee") slurpeeTimer = 1.0;
      if (visual.activeAction === "brew-cafe") cafeTimer = 1.0;
      if (visual.activeAction === "checkout-scan") scanFlash = 1.0;
      if (visual.activeAction === "microwave") cliqqFlash = 0.6;
    }

    // Live 3D Slurpee Dispenser Lever, Colored Stream & Growing Swirl!
    if (slurpeeTimer > 0) {
      slurpeeTimer = Math.max(0, slurpeeTimer - dt * 1.15);
      const fill = Math.sin(slurpeeTimer * Math.PI);
      const hex = visual?.slurpeeColorHex || "#38BDF8";
      slurpeeStreamMat.color.set(hex);
      slurpeeSwirlMat.color.set(hex);
      slurpeeLever.rotation.x = fill * 0.62;
      slurpeeStream.visible = fill > 0.14;
      const s = 0.25 + (1 - slurpeeTimer) * 0.95;
      slurpeeSwirl.scale.set(s, s, s);
      slurpeeSwirl.position.y = 1.28 + (1 - slurpeeTimer) * 0.12;
      for (const p of augerSpins) p.rotation.y += dt * 10;
    } else {
      slurpeeLever.rotation.x += (0 - slurpeeLever.rotation.x) * Math.min(1, dt * 10);
      slurpeeStream.visible = false;
      slurpeeSwirl.scale.set(0.1, 0.1, 0.1);
    }

    // Live 3D City Café Espresso Steam & Foam!
    if (cafeTimer > 0) {
      cafeTimer = Math.max(0, cafeTimer - dt * 0.95);
      const foamP = 1 - cafeTimer;
      cafeFoam.scale.set(0.7 + foamP * 0.65, 0.4 + foamP * 0.55, 0.7 + foamP * 0.65);
      cafePressureBar.scale.x = 0.4 + Math.sin(foamP * Math.PI) * 0.85;
    } else {
      cafeFoam.scale.set(0.6, 0.35, 0.6);
      cafePressureBar.scale.x = 1;
    }

    // Live 3D Busog Meal Commercial Microwave Glowing Amber Window!
    if (visual?.isMicrowaving) {
      microWinMat.color.set("#FDBA74");
    } else {
      microWinMat.color.set("#475569");
    }

    // Checkout Red Barcode Scanner Flash & CLiQQ Kiosk Pulse!
    scanFlash = Math.max(0, scanFlash - dt * 3.2);
    scanLaserMat.opacity = scanFlash * 0.82;
    if (scanFlash > 0.05) scanItem.rotation.y += dt * 8;

    cliqqFlash = Math.max(0, cliqqFlash - dt * 3.0);
    cliqqPulseMat.opacity = cliqqFlash * 0.42;
    cliqqSlip.visible = cliqqFlash > 0.05;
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

    if (!reducedMotion && activeQuality !== "eco") {
      for (const p of augerSpins) p.rotation.y += dt * 1.4;
      for (const dog of hotdogRollers) dog.rotation.x += dt * 0.9;
      steamerLid.position.y = 1.84 + Math.sin(nowSec * 1.8) * 0.008;
      activeSiopao.position.y = 1.34;
    }
  }

  function dispose() {
    keeperRig.dispose();
    disposeObject3DTree(three, root);
  }

  return {
    shopId: "seven-evelyn",
    meta: SEVEN_EVELYN_META,
    bounds: SEVEN_EVELYN_INTERIOR_BOUNDS,
    cameraConfig: SEVEN_EVELYN_CAMERA_CONFIG,
    root,
    floorMesh,
    interactables,
    hitboxes,
    hitboxGrid,
    stations,
    keeperRig,
    keeperPos,
    keeperName: SEVEN_EVELYN_META.keeperName,
    sceneBg: "#152329",
    fogColor: "#152329",
    ambientHex: "#F2FDFF",
    ambientIntensity: 0.92,
    hemiSkyHex: "#ECFEFF",
    hemiGroundHex: "#CBD5E1",
    hemiIntensity: 1.2,
    sunIntensity: 1.12,
    setQuality,
    applyStoreVisual,
    animate,
    dispose,
  };
}
