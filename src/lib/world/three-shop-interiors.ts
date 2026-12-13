import type * as THREE from "three";
import {
  aabbFromRect,
  circleHitbox,
  SpatialHitboxGrid,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import { SHOP_INTERIOR_BOUNDS, SHOP_INTERIOR_WORLD_BOUNDS } from "@/lib/world/layout";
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
  WorldGraphicsQuality,
  WorldShopInteriorInfo,
  WorldShopZoneId,
} from "@/lib/world/types";

export interface ShopInteriorStation {
  id: string;
  kind: "counter" | "seat" | "exit";
  label: string;
  hint: string;
  interactX: number;
  interactZ: number;
  seatX?: number;
  seatZ?: number;
  seatYaw?: number;
  unseatX?: number;
  unseatZ?: number;
}

export interface BuiltShopInterior {
  shopId: WorldShopZoneId;
  meta: WorldShopInteriorInfo;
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
  jabili: {
    shopId: "jabili",
    title: "Jabili",
    keeperName: "Chef Bee",
    greeting: "Welcome to Jabili! Crispy Chickenjoy & hot Jolly Spag ready at the counter!",
  },
  starsbak: {
    shopId: "starsbak",
    title: "Starsbak",
    keeperName: "Barista Bea",
    greeting: "Welcome to Starsbak! Step up to the espresso bar for your OJT coffee fix!",
  },
  "seven-evelyn": {
    shopId: "seven-evelyn",
    title: "Seven Evelyn",
    keeperName: "Kuya Jun",
    greeting: "Good day po! Busog Meals, fresh Siopao & ice-cold Big Gulp at the counter!",
  },
  gym: {
    shopId: "gym",
    title: "OJT Gym",
    keeperName: "Coach Marcus",
    greeting: "Let's get those post-shift gains! Check in at the bar or hit the bench!",
  },
};

export function buildShopInterior(
  three: typeof THREE,
  shopId: WorldShopZoneId,
  avatarKit: AvatarSharedKit,
  anisotropy: number,
): BuiltShopInterior {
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
  const spinFans: THREE.Object3D[] = [];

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

  // Per-shop palette, walls, lighting & shopkeeper config
  const theme =
    shopId === "jabili"
      ? {
          wallMat: new three.MeshLambertMaterial({
            map: createPlasterWallTexture(three, "#FFF9F2", anisotropy),
          }),
          wainscotMat: new three.MeshLambertMaterial({ color: "#E11D2E" }),
          trimMat: new three.MeshLambertMaterial({ color: "#FACC15" }),
          accentHex: "#E11D2E",
          sceneBg: "#2B1918",
          fogColor: "#2B1918",
          ambientHex: "#FFF8EC",
          ambientIntensity: 0.72,
          hemiSkyHex: "#FFF5E4",
          hemiGroundHex: "#D99B78",
          hemiIntensity: 1.05,
          sunIntensity: 1.1,
          keyLightHex: "#FFE7BA",
          keeperStyle: { shirtColor: "#E11D2E", skinColor: "#F5D0B5", accessory: "cap" as const },
          keeperApron: "#FACC15",
        }
      : shopId === "starsbak"
        ? {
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
          }
        : shopId === "seven-evelyn"
          ? {
              wallMat: new three.MeshLambertMaterial({
                map: createPlasterWallTexture(three, "#F8FAFC", anisotropy),
              }),
              wainscotMat: new three.MeshLambertMaterial({ color: "#E2E8F0" }),
              trimMat: new three.MeshLambertMaterial({ color: "#008163" }),
              accentHex: "#008163",
              sceneBg: "#152329",
              fogColor: "#152329",
              ambientHex: "#F0FDFF",
              ambientIntensity: 0.85,
              hemiSkyHex: "#ECFEFF",
              hemiGroundHex: "#CBD5E1",
              hemiIntensity: 1.15,
              sunIntensity: 1.05,
              keyLightHex: "#E0F7FF",
              keeperStyle: { shirtColor: "#F97316", skinColor: "#DDA982", accessory: "cap" as const },
              keeperApron: "#008163",
            }
          : {
              wallMat: new three.MeshLambertMaterial({
                map: createPlasterWallTexture(three, "#334155", anisotropy),
              }),
              wainscotMat: new three.MeshLambertMaterial({ color: "#1E293B" }),
              trimMat: new three.MeshLambertMaterial({ color: "#F97316" }),
              accentHex: "#F97316",
              sceneBg: "#11161F",
              fogColor: "#11161F",
              ambientHex: "#E2E8F0",
              ambientIntensity: 0.7,
              hemiSkyHex: "#E0F2FE",
              hemiGroundHex: "#334155",
              hemiIntensity: 1.05,
              sunIntensity: 1.15,
              keyLightHex: "#FFF1DC",
              keeperStyle: { shirtColor: "#F97316", skinColor: "#DDA982", accessory: "headphones" as const },
              keeperApron: "#1E293B",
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
    label: shopId === "gym" ? `Talk to ${meta.keeperName}` : `Order from ${meta.keeperName}`,
    hint: shopId === "gym" ? "Choose Workout" : "Open Menu",
    interactX: 0,
    interactZ: -0.35,
  });

  // =========================================================================
  // SHOP-SPECIFIC 3D INTERIOR ARCHITECTURE, DISPLAY PROPS & SEATING
  // =========================================================================
  if (shopId === "jabili") {
    const redMat = new three.MeshLambertMaterial({ color: "#E11D2E" });
    const yellowMat = new three.MeshLambertMaterial({ color: "#FACC15" });
    const goldenMat = new three.MeshLambertMaterial({ color: "#D97706" });

    // Long Red & White Fast-Food Order Counter
    const counter = new three.Mesh(new three.BoxGeometry(6.2, 1.0, 1.0), redMat);
    counter.position.set(0, 0.5, -1.5);
    counter.castShadow = true;
    root.add(counter);
    const cTop = new three.Mesh(new three.BoxGeometry(6.36, 0.1, 1.14), whiteMat);
    cTop.position.set(0, 1.05, -1.5);
    root.add(cTop);
    const cStripe = new three.Mesh(new three.BoxGeometry(6.26, 0.14, 1.04), yellowMat);
    cStripe.position.set(0, 0.86, -1.5);
    root.add(cStripe);
    hitboxes.push(aabbFromRect(-3.18, -2.95, 6.36, 2.02));

    // Twin POS Cash Registers + Golden Heat-Lamp Chickenjoy Bucket Display!
    for (const rx of [-1.45, 1.45]) {
      const reg = new three.Mesh(new three.BoxGeometry(0.54, 0.36, 0.42), darkMat);
      reg.position.set(rx, 1.28, -1.5);
      root.add(reg);
      const scr = new three.Mesh(
        new three.PlaneGeometry(0.42, 0.24),
        new three.MeshBasicMaterial({ color: "#FEF08A" }),
      );
      scr.position.set(rx, 1.32, -1.28);
      root.add(scr);
    }
    // 3D Chickenjoy buckets on display warmer!
    for (const bx of [-2.45, -2.05]) {
      const bkt = new three.Mesh(new three.CylinderGeometry(0.18, 0.14, 0.28, 12), whiteMat);
      bkt.position.set(bx, 1.24, -1.45);
      root.add(bkt);
      const bBand = new three.Mesh(new three.CylinderGeometry(0.185, 0.16, 0.1, 12), redMat);
      bBand.position.set(bx, 1.26, -1.45);
      root.add(bBand);
      const chkn = new three.Mesh(new three.SphereGeometry(0.11, 8, 7), goldenMat);
      chkn.position.set(bx, 1.4, -1.45);
      root.add(chkn);
    }
    // Drink Dispenser Tower on right counter
    const soda = new three.Mesh(new three.BoxGeometry(0.76, 0.72, 0.56), darkMat);
    soda.position.set(2.5, 1.46, -1.52);
    root.add(soda);

    // Backlit Overhead Jabili Menu Board + Circular Smiling Bee Medallion on Back Wall!
    const menuTex = createShopBoardTexture(three, {
      header: "JABILI · BIDA ANG OJT",
      rows: [
        ["2pc Chickenjoy + Gravy", "₱165"],
        ["Jolly Spaghetti Solo", "₱62"],
        ["Peach Mango Pie", "₱48"],
        ["Yumburger Classic", "₱42"],
      ],
      bg: "#FFF8EC",
      headerBg: "#E11D2E",
      accent: "#E11D2E",
      textColor: "#1E293B",
      anisotropy,
    });
    const menuBoard = makeFrontPanel(three, 4.4, 1.55, 0.12, menuTex, redMat, 0.34);
    menuBoard.position.set(0.65, 2.58, -halfD + 0.12);
    root.add(menuBoard);

    const beeEmbTex = createCircularEmblemTexture(three, "jabili", anisotropy);
    const beeDisc = new three.Mesh(
      new three.CircleGeometry(0.75, 26),
      new three.MeshStandardMaterial({
        map: beeEmbTex,
        emissive: "#FFFFFF",
        emissiveMap: beeEmbTex,
        emissiveIntensity: 0.25,
        roughness: 0.35,
      }),
    );
    beeDisc.position.set(-3.1, 2.58, -halfD + 0.12);
    root.add(beeDisc);

    // 2 Cozy Sittable Red & Yellow Dining Booths!
    for (const [side, id] of [
      [-1, "booth-west"],
      [1, "booth-east"],
    ] as const) {
      const bx = side * 3.85;
      const bz = 1.15;
      const tbl = new three.Mesh(new three.BoxGeometry(1.5, 0.08, 1.15), whiteMat);
      tbl.position.set(bx, 0.74, bz);
      tbl.castShadow = true;
      root.add(tbl);
      const tLeg = new three.Mesh(new three.CylinderGeometry(0.08, 0.16, 0.74, 8), darkMat);
      tLeg.position.set(bx, 0.37, bz);
      root.add(tLeg);
      // Ketchup & gravy condiment bottles on dining table!
      const ketchup = new three.Mesh(new three.CylinderGeometry(0.05, 0.055, 0.2, 8), redMat);
      ketchup.position.set(bx - 0.2, 0.88, bz);
      balancedGroup.add(ketchup);
      const gravy = new three.Mesh(new three.CylinderGeometry(0.06, 0.055, 0.16, 8), yellowMat);
      gravy.position.set(bx + 0.18, 0.86, bz + 0.08);
      balancedGroup.add(gravy);

      const bench = new three.Mesh(new three.BoxGeometry(1.6, 0.44, 0.62), redMat);
      bench.position.set(bx, 0.22, bz - 0.96);
      bench.castShadow = true;
      root.add(bench);
      const bBack = new three.Mesh(new three.BoxGeometry(1.6, 0.62, 0.16), yellowMat);
      bBack.position.set(bx, 0.68, bz - 1.22);
      root.add(bBack);

      hitboxes.push(
        aabbFromRect(bx - 0.78, bz - 0.58, 1.56, 1.18),
        aabbFromRect(bx - 0.8, bz - 1.32, 1.6, 0.22),
      );
      const proxy = makeProxy("seat", id, 1.8, 1.1, 1.8, bx, 0.55, bz - 0.55);
      root.add(proxy);
      interactables.push(proxy);
      const approachX = bx - side * 1.25;
      const approachZ = bz - 0.65;
      stations.push({
        id,
        kind: "seat",
        label: "Sit at Jabili Booth",
        hint: "Dine-in Seat",
        interactX: approachX,
        interactZ: approachZ,
        seatX: bx,
        seatZ: bz - 0.9,
        seatYaw: 0,
        unseatX: approachX,
        unseatZ: approachZ,
      });
    }

    // High-tier overhead crimson pendant lamps!
    const bulbMat = new three.MeshBasicMaterial({ color: "#FFF7CC" });
    for (const lx of [-3.85, 0, 3.85]) {
      const rod = new three.Mesh(new three.CylinderGeometry(0.025, 0.025, 0.8, 6), darkMat);
      rod.position.set(lx, 3.45, lx === 0 ? -1.45 : 1.15);
      highGroup.add(rod);
      const shade = new three.Mesh(new three.ConeGeometry(0.42, 0.28, 14), redMat);
      shade.position.set(lx, 3.02, lx === 0 ? -1.45 : 1.15);
      highGroup.add(shade);
      const bulb = new three.Mesh(new three.SphereGeometry(0.14, 8, 7), bulbMat);
      bulb.position.set(lx, 2.88, lx === 0 ? -1.45 : 1.15);
      highGroup.add(bulb);
    }
  } else if (shopId === "starsbak") {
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
  } else if (shopId === "seven-evelyn") {
    const sevOrange = new three.MeshLambertMaterial({ color: "#F97316" });
    const sevGreen = new three.MeshLambertMaterial({ color: "#008163" });
    const sevRed = new three.MeshLambertMaterial({ color: "#EE2526" });
    const glassMat = new three.MeshBasicMaterial({
      color: "#E0F7FF",
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });

    // Iconic Upper O-G-R Stripes wrapping inside the convenience store!
    for (const [sy, mat] of [
      [3.38, sevOrange],
      [3.18, sevGreen],
      [2.98, sevRed],
    ] as const) {
      const stripe = new three.Mesh(new three.BoxGeometry(roomW, 0.16, 0.06), mat);
      stripe.position.set(0, sy, -halfD + 0.04);
      root.add(stripe);
    }

    // Checkout & Hot Food Counter with Glass Siopao Steamer + Big Gulp Dispenser!
    const counter = new three.Mesh(new three.BoxGeometry(6.2, 0.98, 1.02), whiteMat);
    counter.position.set(0, 0.49, -1.5);
    counter.castShadow = true;
    root.add(counter);
    const cTop = new three.Mesh(new three.BoxGeometry(6.34, 0.09, 1.14), sevGreen);
    cTop.position.set(0, 1.02, -1.5);
    root.add(cTop);
    hitboxes.push(aabbFromRect(-3.18, -2.95, 6.36, 2.02));

    // Transparent 3D Siopao Steamer Cabinet filled with fluffy white buns!
    const steamerBase = new three.Mesh(new three.BoxGeometry(0.84, 0.16, 0.64), sevRed);
    steamerBase.position.set(-2.15, 1.14, -1.48);
    root.add(steamerBase);
    const steamerGlass = new three.Mesh(new three.BoxGeometry(0.78, 0.56, 0.58), glassMat);
    steamerGlass.position.set(-2.15, 1.5, -1.48);
    root.add(steamerGlass);
    for (const bx of [-2.34, -2.15, -1.96]) {
      const bun = new three.Mesh(new three.SphereGeometry(0.1, 9, 7), whiteMat);
      bun.scale.set(1, 0.82, 1);
      bun.position.set(bx, 1.32, -1.48);
      root.add(bun);
    }

    // Big Gulp / Slurpee Dispenser on right counter
    const slurpee = new three.Mesh(new three.BoxGeometry(0.95, 0.82, 0.62), darkMat);
    slurpee.position.set(2.2, 1.47, -1.52);
    root.add(slurpee);
    for (const [nx, col] of [
      [1.92, "#38BDF8"],
      [2.2, "#EF4444"],
      [2.48, "#22C55E"],
    ] as const) {
      const tank = new three.Mesh(
        new three.CylinderGeometry(0.1, 0.1, 0.42, 10),
        new three.MeshBasicMaterial({ color: col }),
      );
      tank.position.set(nx, 1.62, -1.24);
      root.add(tank);
    }

    // Back Wall 24/7 Menu Board
    const sevMenuTex = createShopBoardTexture(three, {
      header: "7 EVELYN · 24/7 SURVIVAL",
      rows: [
        ["Sisig Busog Meal", "₱55"],
        ["Jumbo Siopao Asado", "₱49"],
        ["City Blends Coffee", "₱39"],
        ["Big Gulp Ice Cold", "₱45"],
      ],
      bg: "#FFFFFF",
      headerBg: "#008163",
      accent: "#F97316",
      textColor: "#1E293B",
      anisotropy,
    });
    const sevBoard = makeFrontPanel(three, 4.6, 1.48, 0.12, sevMenuTex, sevGreen, 0.34);
    sevBoard.position.set(0, 2.25, -halfD + 0.12);
    root.add(sevBoard);

    // West Stocked Snack Gondola Aisle!
    const aisle = new three.Mesh(new three.BoxGeometry(1.1, 1.65, 3.1), whiteMat);
    aisle.position.set(-3.85, 0.825, 0.9);
    aisle.castShadow = true;
    root.add(aisle);
    hitboxes.push(aabbFromRect(-4.42, -0.68, 1.16, 3.16));
    // Instanced stocked snack packs (1 draw call instead of 15!)
    const snackInst = new three.InstancedMesh(
      new three.BoxGeometry(0.24, 0.28, 0.34),
      new three.MeshLambertMaterial({ color: "#FFFFFF" }),
      15,
    );
    const snackPalette = ["#EF4444", "#FACC15", "#38BDF8", "#A855F7", "#22C55E"].map(
      (hex) => new three.Color(hex),
    );
    const sDummy = new three.Object3D();
    let sIdx = 0;
    for (let row = 0; row < 3; row += 1) {
      for (let s = 0; s < 5; s += 1) {
        sDummy.position.set(-3.26, 0.48 + row * 0.44, -0.2 + s * 0.56);
        sDummy.updateMatrix();
        snackInst.setMatrixAt(sIdx, sDummy.matrix);
        snackInst.setColorAt(sIdx, snackPalette[(row + s) % snackPalette.length]!);
        sIdx += 1;
      }
    }
    snackInst.instanceMatrix.needsUpdate = true;
    if (snackInst.instanceColor) snackInst.instanceColor.needsUpdate = true;
    root.add(snackInst);

    // East Illuminated Glass-Door Beverage Chiller Fridge!
    const fridge = new three.Mesh(new three.BoxGeometry(0.9, 2.35, 3.4), darkMat);
    fridge.position.set(halfW - 0.52, 1.18, 0.8);
    root.add(fridge);
    const fridgeGlow = new three.Mesh(
      new three.PlaneGeometry(3.1, 2.05),
      new three.MeshBasicMaterial({ color: "#CCFBF1" }),
    );
    fridgeGlow.rotation.y = -Math.PI / 2;
    fridgeGlow.position.set(halfW - 0.99, 1.24, 0.8);
    root.add(fridgeGlow);
    hitboxes.push(aabbFromRect(halfW - 1.0, -0.92, 1.0, 3.44));

    // Window Dining Stool Counter (Sittable!)
    const stool = new three.Mesh(new three.CylinderGeometry(0.28, 0.26, 0.52, 12), sevOrange);
    stool.position.set(3.2, 0.26, 2.55);
    root.add(stool);
    hitboxes.push(circleHitbox(3.2, 2.55, 0.26));
    const sProxy = makeProxy("seat", "sev-stool", 1.1, 1.0, 1.1, 3.2, 0.5, 2.55);
    root.add(sProxy);
    interactables.push(sProxy);
    stations.push({
      id: "sev-stool",
      kind: "seat",
      label: "Sit & Eat Busog Meal",
      hint: "Store Stool",
      interactX: 2.48,
      interactZ: 2.55,
      seatX: 3.2,
      seatZ: 2.55,
      seatYaw: -Math.PI * 0.5,
      unseatX: 2.48,
      unseatZ: 2.55,
    });

    // High-tier bright LED ceiling light bars!
    const ledMat = new three.MeshBasicMaterial({ color: "#F0FDFF" });
    for (const lz of [-1.2, 1.4]) {
      const tube = new three.Mesh(new three.BoxGeometry(6.8, 0.08, 0.22), ledMat);
      tube.position.set(0, 3.46, lz);
      highGroup.add(tube);
    }
  } else {
    // 4. OJT GYM INTERIOR (Squat Rack, Bench Press, Treadmill, Protein Bar & Spinning Ceiling Fan!)
    const orangeMat = new three.MeshLambertMaterial({ color: "#F97316" });
    const slateMat = new three.MeshLambertMaterial({ color: "#1E293B" });
    const mirrorMat = new three.MeshStandardMaterial({
      color: "#BAE6FD",
      emissive: "#0EA5E9",
      emissiveIntensity: 0.16,
      metalness: 0.8,
      roughness: 0.12,
    });

    // Front Protein & Check-In Bar Counter
    const counter = new three.Mesh(new three.BoxGeometry(4.8, 1.0, 0.96), slateMat);
    counter.position.set(0, 0.5, -1.55);
    counter.castShadow = true;
    root.add(counter);
    const cTop = new three.Mesh(new three.BoxGeometry(4.95, 0.09, 1.08), orangeMat);
    cTop.position.set(0, 1.04, -1.55);
    root.add(cTop);
    hitboxes.push(aabbFromRect(-2.48, -2.95, 4.96, 1.96));

    // Shaker bottles & towel stack on Gym Bar
    for (const [sx, col] of [
      [-1.55, "#F97316"],
      [-1.25, "#38BDF8"],
      [1.45, "#FFFFFF"],
    ] as const) {
      const bottle = new three.Mesh(
        new three.CylinderGeometry(0.08, 0.07, 0.28, 10),
        new three.MeshLambertMaterial({ color: col }),
      );
      bottle.position.set(sx, 1.22, -1.5);
      root.add(bottle);
    }

    // Back Wall Gym Menu Board + Bright Wall Mirror!
    const gymMenuTex = createShopBoardTexture(three, {
      header: "OJT GYM · 486H GAINS",
      rows: [
        ["Bench Press (5x5)", "+10 STR"],
        ["Treadmill 15m Run", "+10 STA"],
        ["Desk Posture Stretch", "+20 HP"],
        ["Hydrate & Protein", "+15 NRG"],
      ],
      bg: "#0F172A",
      headerBg: "#F97316",
      accent: "#FB923C",
      textColor: "#F8FAFC",
      anisotropy,
    });
    const gymBoard = makeFrontPanel(three, 4.4, 1.5, 0.12, gymMenuTex, orangeMat, 0.3);
    gymBoard.position.set(0, 2.55, -halfD + 0.12);
    root.add(gymBoard);

    const westMirror = new three.Mesh(new three.BoxGeometry(0.08, 2.1, 4.4), mirrorMat);
    westMirror.position.set(-halfW + 0.08, 1.95, 0.6);
    root.add(westMirror);

    // West Zone: Full 3D Power Squat Rack + Loaded Barbell + Sittable Weight Bench!
    const rackX = -3.85;
    const rackZ = 0.75;
    for (const [rx, rz] of [
      [-0.75, -0.55],
      [0.75, -0.55],
      [-0.75, 0.55],
      [0.75, 0.55],
    ] as const) {
      const post = new three.Mesh(new three.BoxGeometry(0.1, 2.35, 0.1), slateMat);
      post.position.set(rackX + rx, 1.18, rackZ + rz);
      post.castShadow = true;
      root.add(post);
    }
    const bar = new three.Mesh(new three.CylinderGeometry(0.036, 0.036, 2.1, 8), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(rackX, 1.25, rackZ - 0.35);
    root.add(bar);
    for (const dir of [-1, 1]) {
      const plate = new three.Mesh(new three.CylinderGeometry(0.28, 0.28, 0.08, 14), orangeMat);
      plate.rotation.z = Math.PI / 2;
      plate.position.set(rackX + dir * 0.88, 1.25, rackZ - 0.35);
      root.add(plate);
    }
    const benchPad = new three.Mesh(new three.BoxGeometry(0.54, 0.14, 1.48), orangeMat);
    benchPad.position.set(rackX, 0.46, rackZ + 0.1);
    root.add(benchPad);
    hitboxes.push(aabbFromRect(rackX - 0.88, rackZ - 0.68, 1.76, 1.52));
    const benchProxy = makeProxy("seat", "gym-bench", 1.9, 1.7, 1.9, rackX, 0.85, rackZ);
    root.add(benchProxy);
    interactables.push(benchProxy);
    stations.push({
      id: "gym-bench",
      kind: "seat",
      label: "Rest on Gym Bench",
      hint: "Bench Station",
      interactX: rackX + 1.38,
      interactZ: rackZ + 0.2,
      seatX: rackX,
      seatZ: rackZ + 0.35,
      seatYaw: 0,
      unseatX: rackX + 1.38,
      unseatZ: rackZ + 0.2,
    });

    // East Zone: Detailed 3D Treadmill + Heavy Red Punching Bag (Balanced/High)!
    const tmX = 3.85;
    const tmZ = 0.85;
    const tmDeck = new three.Mesh(new three.BoxGeometry(1.05, 0.16, 2.1), slateMat);
    tmDeck.position.set(tmX, 0.08, tmZ);
    root.add(tmDeck);
    for (const ox of [-0.48, 0.48]) {
      const rail = new three.Mesh(new three.CylinderGeometry(0.035, 0.035, 1.25, 8), orangeMat);
      rail.position.set(tmX + ox, 0.72, tmZ - 0.78);
      root.add(rail);
    }
    const tmConsole = new three.Mesh(new three.BoxGeometry(1.02, 0.46, 0.24), slateMat);
    tmConsole.position.set(tmX, 1.32, tmZ - 0.78);
    tmConsole.rotation.x = -0.35;
    root.add(tmConsole);
    const tmScreen = new three.Mesh(
      new three.PlaneGeometry(0.76, 0.28),
      new three.MeshBasicMaterial({ color: "#38BDF8" }),
    );
    tmScreen.position.set(tmX, 1.35, tmZ - 0.65);
    tmScreen.rotation.x = -0.35;
    root.add(tmScreen);
    hitboxes.push(
      aabbFromRect(tmX - 0.58, tmZ - 1.1, 1.16, 2.2),
      circleHitbox(3.85, -1.65, 0.26),
    );

    const bag = new three.Mesh(
      new three.CapsuleGeometry(0.22, 0.95, 7, 12),
      new three.MeshLambertMaterial({ color: "#DC2626" }),
    );
    bag.position.set(3.85, 1.55, -1.65);
    balancedGroup.add(bag);

    // High-tier Spinning Industrial Ceiling Fan + Orange Neon Wall Trim!
    const fanHub = new three.Group();
    fanHub.position.set(0, 3.45, 0.4);
    const fBladeGeo = new three.BoxGeometry(2.6, 0.04, 0.22);
    const b1 = new three.Mesh(fBladeGeo, slateMat);
    const b2 = new three.Mesh(fBladeGeo, slateMat);
    b2.rotation.y = Math.PI / 2;
    fanHub.add(b1, b2);
    highGroup.add(fanHub);
    spinFans.push(fanHub);

    const neon = new three.Mesh(
      new three.BoxGeometry(0.08, 0.08, 4.4),
      new three.MeshBasicMaterial({ color: "#FB923C" }),
    );
    neon.position.set(-halfW + 0.14, 3.06, 0.6);
    highGroup.add(neon);
  }

  let activeQuality: WorldGraphicsQuality = "balanced";
  function setQuality(quality: WorldGraphicsQuality) {
    activeQuality = quality;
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

    if (!reducedMotion && activeQuality === "high") {
      for (const f of spinFans) {
        f.rotation.y += dt * 3.2;
      }
    }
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
