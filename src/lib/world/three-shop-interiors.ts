import type * as THREE from "three";
import {
  aabbFromRect,
  circleHitbox,
  SpatialHitboxGrid,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import {
  SHOP_INTERIOR_BOUNDS,
  SHOP_INTERIOR_WORLD_BOUNDS,
  type ShopInteriorBounds,
} from "@/lib/world/layout";
import {
  buildJabiliInterior,
  JABILI_META,
} from "@/lib/world/interiors/jabili";
import {
  buildMobyGymInterior,
  MOBY_GYM_META,
} from "@/lib/world/interiors/moby-gym";
import {
  buildSevenEvelynInterior,
  SEVEN_EVELYN_META,
} from "@/lib/world/interiors/seven-evelyn";
import {
  createThreeAvatarRig,
  type AvatarSharedKit,
  type ThreeAvatarRig,
} from "@/lib/world/three-avatar";
import {
  createBrickWallTexture,
  createCedarSlatTexture,
  createCircularEmblemTexture,
  createExitMatTexture,
  createShopBoardTexture,
  createShopFloorTileTexture,
} from "@/lib/world/three-textures";
import {
  createHitProxyKit,
  disposeObject3DTree,
  makeFrontSignBox as makeFrontPanel,
} from "@/lib/world/three-utils";
import type {
  GymMinigameId,
  GymWorkoutLiveState,
  StoreLiveVisualState,
  StoreStationActionId,
  WorldGraphicsQuality,
  WorldShopInteriorInfo,
  WorldShopZoneId,
} from "@/lib/world/types";

export interface ShopInteriorStation {
  id: string;
  kind: "counter" | "seat" | "exit" | "workout" | "experience";
  minigameId?: GymMinigameId;
  experienceAction?: StoreStationActionId;
  label: string;
  hint: string;
  interactX: number;
  interactZ: number;
  seatX?: number;
  seatZ?: number;
  seatYaw?: number;
  tableX?: number;
  tableY?: number;
  tableZ?: number;
  actionX?: number;
  actionZ?: number;
  actionYaw?: number;
  unseatX?: number;
  unseatZ?: number;
}

export interface ShopInteriorCameraConfig {
  readonly defaultDist: number;
  readonly compactDist: number;
  readonly minDist: number;
  readonly maxDist: number;
  readonly shadowSpan: number;
  readonly shadowFar: number;
  readonly orbitLookZ: number;
}

export const DEFAULT_SHOP_CAMERA_CONFIG: ShopInteriorCameraConfig = {
  defaultDist: 11.4,
  compactDist: 10.6,
  minDist: 4.2,
  maxDist: 16.5,
  shadowSpan: 7,
  shadowFar: 36,
  orbitLookZ: -0.2,
};

export interface BuiltShopInterior {
  shopId: WorldShopZoneId;
  meta: WorldShopInteriorInfo;
  bounds: ShopInteriorBounds;
  cameraConfig: ShopInteriorCameraConfig;
  root: THREE.Group;
  floorMesh: THREE.Mesh;
  interactables: THREE.Object3D[];
  hitboxes: WorldHitbox[];
  hitboxGrid: SpatialHitboxGrid;
  stations: ShopInteriorStation[];
  keeperRig: ThreeAvatarRig;
  keeperPos: { x: number; z: number };
  keeperName: string;
  sceneBg: string;
  fogColor: string;
  ambientHex: string;
  ambientIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  sunIntensity: number;
  setQuality: (quality: WorldGraphicsQuality) => void;
  applyWorkoutPose?: (
    workout: GymWorkoutLiveState | null,
    dt: number,
  ) => { overridePlayerPos?: { x: number; z: number } } | void;
  applyStoreVisual?: (visual: StoreLiveVisualState | null, dt: number) => void;
  animate: (
    nowSec: number,
    dt: number,
    playerX: number,
    playerZ: number,
    reducedMotion: boolean,
  ) => void;
  dispose: () => void;
}

export const SHOP_INTERIOR_META: Record<WorldShopZoneId, WorldShopInteriorInfo> = {
  jabili: JABILI_META,
  starsbak: {
    shopId: "starsbak",
    title: "Starsbak",
    keeperName: "Barista Bea",
    greeting: "Welcome to Starsbak! Step up to the espresso bar for your OJT coffee fix!",
  },
  "seven-evelyn": SEVEN_EVELYN_META,
  gym: MOBY_GYM_META,
};

export function buildShopInterior(
  three: typeof THREE,
  shopId: WorldShopZoneId,
  avatarKit: AvatarSharedKit,
  anisotropy: number,
): BuiltShopInterior {
  if (shopId === "gym") {
    return buildMobyGymInterior(three, avatarKit, anisotropy);
  }
  if (shopId === "jabili") {
    return buildJabiliInterior(three, avatarKit, anisotropy);
  }
  if (shopId === "seven-evelyn") {
    return buildSevenEvelynInterior(three, avatarKit, anisotropy);
  }
  const root = new three.Group();
  const balancedGroup = new three.Group();
  const highGroup = new three.Group();
  root.add(balancedGroup, highGroup);

  const proxyKit = createHitProxyKit(three);
  const makeProxy = (
    kind: "counter" | "seat" | "exit",
    id: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => proxyKit.create("interiorKind", kind, "interiorId", id, w, h, d, x, y, z);

  const interactables: THREE.Object3D[] = [];
  const hitboxes: WorldHitbox[] = [];
  const stations: ShopInteriorStation[] = [];

  const roomW = 11.6;
  const roomD = 8.6;
  const wallH = 3.65;
  const halfW = roomW * 0.5;
  const halfD = roomD * 0.5;

  const meta = SHOP_INTERIOR_META[shopId];

  // Shared quick materials
  const whiteMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const darkMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const woodMat = new three.MeshLambertMaterial({ color: "#A97449" });
  const darkWoodMat = new three.MeshLambertMaterial({ color: "#6E472B" });
  const chromeMat = new three.MeshStandardMaterial({
    color: "#E2E8F0",
    metalness: 0.7,
    roughness: 0.24,
  });

  // 1. Floor Deck + Textured Surface (walkable raycast floor!)
  const floorTex = createShopFloorTileTexture(three, shopId, anisotropy);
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

  // Starsbak palette, walls, lighting & shopkeeper config (remaining default interior until expanded)
  const theme = {
    wallMat: new three.MeshLambertMaterial({
      map: createBrickWallTexture(three, anisotropy),
    }),
    wainscotMat: new three.MeshLambertMaterial({
      map: createCedarSlatTexture(three, anisotropy),
    }),
    trimMat: new three.MeshLambertMaterial({ color: "#00704A" }),
    accentHex: "#00704A",
    sceneBg: "#1A1412",
    fogColor: "#1A1412",
    ambientHex: "#FFEAD2",
    ambientIntensity: 0.62,
    hemiSkyHex: "#FFE6C7",
    hemiGroundHex: "#6D4B37",
    hemiIntensity: 0.95,
    sunIntensity: 0.95,
    keyLightHex: "#FFD394",
    keeperStyle: { shirtColor: "#1E293B", skinColor: "#F5D0B5", accessory: "glasses" as const },
    keeperApron: "#00704A",
  };

  // 2. Cutaway Animal Crossing Diorama Walls (North, West, East full height; low South doorway sill!)
  const northWall = new three.Mesh(new three.BoxGeometry(roomW + 0.5, wallH, 0.28), theme.wallMat);
  northWall.position.set(0, wallH * 0.5, -halfD - 0.14);
  northWall.receiveShadow = true;
  root.add(northWall);

  const northWainscot = new three.Mesh(new three.BoxGeometry(roomW, 0.92, 0.08), theme.wainscotMat);
  northWainscot.position.set(0, 0.46, -halfD + 0.04);
  root.add(northWainscot);

  const northTrim = new three.Mesh(new three.BoxGeometry(roomW, 0.11, 0.12), theme.trimMat);
  northTrim.position.set(0, 0.96, -halfD + 0.06);
  root.add(northTrim);

  for (const side of [-1, 1] as const) {
    const sWall = new three.Mesh(new three.BoxGeometry(0.28, wallH, roomD), theme.wallMat);
    sWall.position.set(side * (halfW + 0.14), wallH * 0.5, 0);
    sWall.receiveShadow = true;
    root.add(sWall);

    const sWain = new three.Mesh(new three.BoxGeometry(0.08, 0.92, roomD - 0.06), theme.wainscotMat);
    sWain.position.set(side * (halfW - 0.04), 0.46, 0);
    root.add(sWain);

    const sTrim = new three.Mesh(new three.BoxGeometry(0.12, 0.11, roomD - 0.06), theme.trimMat);
    sTrim.position.set(side * (halfW - 0.06), 0.96, 0);
    root.add(sTrim);
  }

  // Low South Cutaway Sill + Twin Doorway Columns + Glowing EXIT Welcome Mat!
  for (const side of [-1, 1] as const) {
    const sill = new three.Mesh(new three.BoxGeometry(4.35, 0.24, 0.22), theme.wainscotMat);
    sill.position.set(side * 3.65, 0.12, halfD + 0.06);
    root.add(sill);
    const col = new three.Mesh(new three.BoxGeometry(0.26, 2.4, 0.26), theme.trimMat);
    col.position.set(side * 1.48, 1.2, halfD + 0.06);
    root.add(col);
  }
  const exitHeader = new three.Mesh(new three.BoxGeometry(3.22, 0.24, 0.28), theme.trimMat);
  exitHeader.position.set(0, 2.45, halfD + 0.06);
  root.add(exitHeader);

  const exitMatTex = createExitMatTexture(three, theme.accentHex, anisotropy);
  const exitMat = new three.Mesh(
    new three.BoxGeometry(2.35, 0.03, 1.0),
    [
      woodMat,
      woodMat,
      new three.MeshLambertMaterial({ map: exitMatTex }),
      woodMat,
      woodMat,
      woodMat,
    ],
  );
  exitMat.position.set(0, 0.015, SHOP_INTERIOR_BOUNDS.exitThresholdZ);
  root.add(exitMat);

  const exitProxy = makeProxy("exit", "exit-door", 2.7, 1.4, 1.2, 0, 0.7, 3.8);
  root.add(exitProxy);
  interactables.push(exitProxy);
  stations.push({
    id: "exit-door",
    kind: "exit",
    label: "Step Outside",
    hint: "Back to OJT Island",
    interactX: 0,
    interactZ: 3.35,
  });

  // Warm Indoor Ceiling Key Light
  const keyLight = new three.PointLight(theme.keyLightHex, 1.55, 22, 1.1);
  keyLight.position.set(0, 3.3, -0.3);
  root.add(keyLight);

  // 3. Animated 3D Shopkeeper NPC behind the main counter!
  const keeperPos = { x: 0, z: -2.42 };
  const keeperRig = createThreeAvatarRig(three, avatarKit, theme.keeperStyle, {
    apronColor: theme.keeperApron,
    hideBackpack: true,
  });
  keeperRig.root.position.set(keeperPos.x, 0, keeperPos.z);
  root.add(keeperRig.root);

  // Main Service Counter + Shopkeeper Hit Proxy & Station!
  const counterProxy = makeProxy("counter", "shop-counter", 6.4, 2.3, 2.25, 0, 1.15, -1.78);
  root.add(counterProxy);
  interactables.push(counterProxy);
  stations.push({
    id: "shop-counter",
    kind: "counter",
    label: `Order from ${meta.keeperName}`,
    hint: "Open Menu",
    interactX: 0,
    interactZ: -0.35,
  });

  // =========================================================================
  // SHOP-SPECIFIC 3D INTERIOR ARCHITECTURE, DISPLAY PROPS & SEATING
  // =========================================================================
  if (shopId === "starsbak") {
    const sbGreenMat = new three.MeshLambertMaterial({ color: "#00704A" });
    const sbDarkGreenMat = new three.MeshLambertMaterial({ color: "#064E3B" });
    const graniteMat = new three.MeshLambertMaterial({ color: "#27272A" });
    const glassMat = new three.MeshBasicMaterial({
      color: "#E0F2FE",
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });
    const pastryMat = new three.MeshLambertMaterial({ color: "#D97706" });
    const matchaMat = new three.MeshLambertMaterial({ color: "#65A30D" });

    // Cedar & Granite Espresso Bar Counter
    const counter = new three.Mesh(
      new three.BoxGeometry(6.4, 1.0, 1.02),
      new three.MeshLambertMaterial({ map: createCedarSlatTexture(three, anisotropy) }),
    );
    counter.position.set(0, 0.5, -1.5);
    counter.castShadow = true;
    root.add(counter);
    const cTop = new three.Mesh(new three.BoxGeometry(6.56, 0.1, 1.16), graniteMat);
    cTop.position.set(0, 1.05, -1.5);
    root.add(cTop);
    hitboxes.push(aabbFromRect(-3.28, -2.95, 6.56, 2.04));

    // Commercial 2-Group Chrome Espresso Machine + Curved Glass Pastry Display Case!
    const espMachine = new three.Mesh(new three.BoxGeometry(1.3, 0.68, 0.66), darkMat);
    espMachine.position.set(-1.95, 1.44, -1.52);
    espMachine.castShadow = true;
    root.add(espMachine);
    const espFront = new three.Mesh(new three.BoxGeometry(1.18, 0.42, 0.08), chromeMat);
    espFront.position.set(-1.95, 1.4, -1.17);
    root.add(espFront);

    // Transparent Glass Pastry Display Case stocked with 3D croissants & matcha cakes!
    const caseBase = new three.Mesh(new three.BoxGeometry(1.65, 0.12, 0.72), darkWoodMat);
    caseBase.position.set(1.85, 1.16, -1.48);
    root.add(caseBase);
    const caseGlass = new three.Mesh(new three.BoxGeometry(1.6, 0.58, 0.68), glassMat);
    caseGlass.position.set(1.85, 1.5, -1.48);
    root.add(caseGlass);
    for (const [px, col] of [
      [1.35, pastryMat],
      [1.85, matchaMat],
      [2.35, pastryMat],
    ] as const) {
      const pastry = new three.Mesh(new three.SphereGeometry(0.14, 9, 7), col);
      pastry.scale.set(1.2, 0.65, 0.9);
      pastry.position.set(px, 1.32, -1.48);
      root.add(pastry);
    }

    // Back Wall Huge Circular Starsbak Medallion + Hand-Lettered Roast Menu Chalkboard!
    const sbEmbTex = createCircularEmblemTexture(three, "starsbak", anisotropy);
    const sbDisc = new three.Mesh(
      new three.CircleGeometry(0.82, 26),
      new three.MeshStandardMaterial({
        map: sbEmbTex,
        emissive: "#FFFFFF",
        emissiveMap: sbEmbTex,
        emissiveIntensity: 0.28,
        roughness: 0.34,
      }),
    );
    sbDisc.position.set(-3.15, 2.58, -halfD + 0.12);
    root.add(sbDisc);

    const sbMenuTex = createShopBoardTexture(three, {
      header: "STARSBAK ESPRESSO BAR",
      rows: [
        ["Iced Spanish Latte", "₱195"],
        ["Caramel Macchiato", "₱210"],
        ["Matcha Cream Frappe", "₱205"],
        ["OT Cold Brew", "₱185"],
      ],
      bg: "#18211E",
      headerBg: "#00704A",
      accent: "#4ADE80",
      textColor: "#F8FAFC",
      anisotropy,
    });
    const sbBoard = makeFrontPanel(three, 4.4, 1.55, 0.12, sbMenuTex, darkWoodMat, 0.25);
    sbBoard.position.set(0.65, 2.58, -halfD + 0.12);
    root.add(sbBoard);

    // 2 Plush Café Armchair Lounge Corners (Sittable!)
    for (const [side, id] of [
      [-1, "cafe-west"],
      [1, "cafe-east"],
    ] as const) {
      const cx = side * 3.85;
      const cz = 1.25;
      const tbl = new three.Mesh(new three.CylinderGeometry(0.62, 0.62, 0.08, 16), woodMat);
      tbl.position.set(cx, 0.68, cz);
      tbl.castShadow = true;
      root.add(tbl);
      const leg = new three.Mesh(new three.CylinderGeometry(0.06, 0.18, 0.68, 8), darkMat);
      leg.position.set(cx, 0.34, cz);
      root.add(leg);
      const cup = new three.Mesh(new three.CylinderGeometry(0.08, 0.065, 0.18, 10), whiteMat);
      cup.position.set(cx + 0.16, 0.81, cz);
      balancedGroup.add(cup);

      const chairSeat = new three.Mesh(new three.BoxGeometry(0.92, 0.42, 0.82), sbDarkGreenMat);
      chairSeat.position.set(cx, 0.21, cz - 0.96);
      chairSeat.castShadow = true;
      root.add(chairSeat);
      const chairBack = new three.Mesh(new three.BoxGeometry(0.92, 0.62, 0.18), sbGreenMat);
      chairBack.position.set(cx, 0.68, cz - 1.28);
      root.add(chairBack);

      hitboxes.push(
        circleHitbox(cx, cz, 0.64),
        aabbFromRect(cx - 0.48, cz - 1.38, 0.96, 0.22),
      );
      const proxy = makeProxy("seat", id, 1.6, 1.1, 1.8, cx, 0.55, cz - 0.55);
      root.add(proxy);
      interactables.push(proxy);
      const approachX = cx - side * 1.15;
      const approachZ = cz - 0.65;
      stations.push({
        id,
        kind: "seat",
        label: "Relax in Café Chair",
        hint: "Sit & Sip",
        interactX: approachX,
        interactZ: approachZ,
        seatX: cx,
        seatZ: cz - 0.92,
        seatYaw: 0,
        unseatX: approachX,
        unseatZ: approachZ,
      });
    }

    // High-tier overhead Edison fairy light string across café!
    const bulbMat = new three.MeshBasicMaterial({ color: "#FFE599" });
    const bulbGeo = new three.SphereGeometry(0.09, 7, 6);
    for (let i = 0; i < 9; i += 1) {
      const bx = -4.2 + i * 1.05;
      const bulb = new three.Mesh(bulbGeo, bulbMat);
      bulb.position.set(bx, 3.15 - Math.sin((i / 8) * Math.PI) * 0.22, -0.4);
      highGroup.add(bulb);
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
    // Shopkeeper warmly faces & waves/bobs toward your villager as you explore the shop!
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
      activeEmote: dist < 3.6 ? "wave" : null,
      nowSec,
      reducedMotion,
    });
  }

  function dispose() {
    keeperRig.dispose();
    disposeObject3DTree(three, root);
  }

  const hitboxGrid = new SpatialHitboxGrid(
    hitboxes,
    SHOP_INTERIOR_WORLD_BOUNDS,
    2.0,
  );

  return {
    shopId,
    meta,
    bounds: SHOP_INTERIOR_BOUNDS,
    cameraConfig: DEFAULT_SHOP_CAMERA_CONFIG,
    root,
    floorMesh,
    interactables,
    hitboxes,
    hitboxGrid,
    stations,
    keeperRig,
    keeperPos,
    keeperName: meta.keeperName,
    sceneBg: theme.sceneBg,
    fogColor: theme.fogColor,
    ambientHex: theme.ambientHex,
    ambientIntensity: theme.ambientIntensity,
    hemiSkyHex: theme.hemiSkyHex,
    hemiGroundHex: theme.hemiGroundHex,
    hemiIntensity: theme.hemiIntensity,
    sunIntensity: theme.sunIntensity,
    setQuality,
    animate,
    dispose,
  };
}
