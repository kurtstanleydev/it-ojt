import type * as THREE from "three";
import {
  OFFICE_BOTTOM,
  OFFICE_FLOOR_Y,
  OFFICE_LEFT,
  OFFICE_RIGHT,
  OFFICE_TOP,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  WORLD_ZONES,
} from "@/lib/world/layout";
import {
  createExpeditionMapTexture,
  createHoneyOakTexture,
  createPlasterWallTexture,
  createRoofShingleTexture,
  createServerMonitorTexture,
  createShopSignTexture,
  createSoftRectShadowTexture,
  createWhiteboardTexture,
  createWovenRugTexture,
} from "@/lib/world/three-textures";
import { createHitProxyKit, makeFaceBox } from "@/lib/world/three-utils";
import type { WorldMemberSnapshot } from "@/lib/world/types";

export const SCALE_3D = 0.025;

export function to3dX(wx: number): number {
  return (wx - WORLD_WIDTH * 0.5) * SCALE_3D;
}

export function to3dZ(wy: number): number {
  return (wy - WORLD_HEIGHT * 0.5) * SCALE_3D;
}

export function from3dX(x: number): number {
  return x / SCALE_3D + WORLD_WIDTH * 0.5;
}

export function from3dZ(z: number): number {
  return z / SCALE_3D + WORLD_HEIGHT * 0.5;
}

export interface SteamPuffSlot {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  maxAge: number;
  vx: number;
  vz: number;
}

export interface ThreeRoomHandles {
  serverLeds: Array<{ mesh: THREE.Mesh; phase: number; speed: number }>;
  reviewBeacon: THREE.Mesh;
  steamPool: SteamPuffSlot[];
  clockHourHand: THREE.Object3D;
  clockMinuteHand: THREE.Object3D;
  studioLight: THREE.PointLight;
  pendantBulbMat: THREE.MeshStandardMaterial;
  windowSpillMat: THREE.MeshBasicMaterial;
  fairyBulbMat: THREE.MeshStandardMaterial;
  balancedDetailGroup: THREE.Group;
  highDetailGroup: THREE.Group;
  corkNoteGroup: THREE.Group;
  interactables: THREE.Object3D[];
  spawnSteam: (count: number) => void;
  syncCorkCount: (count: number) => void;
}

export function buildThreeOfficeRoom(
  three: typeof THREE,
  parent: THREE.Object3D,
  members: readonly WorldMemberSnapshot[],
  isDarkUi: boolean,
  anisotropy: number,
): ThreeRoomHandles {
  const proxyKit = createHitProxyKit(three);
  const makeZoneProxy = (
    _three: typeof THREE,
    zoneId: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => proxyKit.create("interactKind", "zone", "interactId", zoneId, w, h, d, x, y, z);
  const officeW = (OFFICE_RIGHT - OFFICE_LEFT) * SCALE_3D;
  const officeD = (OFFICE_BOTTOM - OFFICE_TOP) * SCALE_3D;
  const centerX = to3dX((OFFICE_LEFT + OFFICE_RIGHT) * 0.5);
  const centerZ = to3dZ((OFFICE_TOP + OFFICE_BOTTOM) * 0.5);
  const northZ = to3dZ(OFFICE_TOP);
  const southZ = to3dZ(OFFICE_BOTTOM);
  const westX = to3dX(OFFICE_LEFT);
  const eastX = to3dX(OFFICE_RIGHT);
  const wallH = 3.55;
  const fY = OFFICE_FLOOR_Y;

  const interactables: THREE.Object3D[] = [];
  const serverLeds: ThreeRoomHandles["serverLeds"] = [];
  const balancedDetailGroup = new three.Group();
  const highDetailGroup = new three.Group();
  parent.add(balancedDetailGroup, highDetailGroup);

  // 1. Honey-Oak Studio Deck (6-face materials: oak planks strictly on top!)
  const floorTex = createHoneyOakTexture(three, isDarkUi, anisotropy);
  const deckSideMat = new three.MeshLambertMaterial({ color: "#B88656" });
  const floorDeck = new three.Mesh(
    new three.BoxGeometry(officeW + 0.3, fY, officeD + 0.3),
    [
      deckSideMat,
      deckSideMat,
      new three.MeshLambertMaterial({ map: floorTex }),
      deckSideMat,
      deckSideMat,
      deckSideMat,
    ],
  );
  floorDeck.position.set(centerX, fY * 0.5, centerZ);
  floorDeck.receiveShadow = true;
  floorDeck.userData.isFloor = true;
  parent.add(floorDeck);

  // Baked Ground AO shadow skirt under cottage deck
  const deckAo = new three.Mesh(
    new three.PlaneGeometry(officeW + 2.4, officeD + 2.4),
    new three.MeshBasicMaterial({
      map: createSoftRectShadowTexture(three),
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
  );
  deckAo.rotation.x = -Math.PI / 2;
  deckAo.position.set(centerX, 0.014, centerZ);
  parent.add(deckAo);

  // 2. Tactile Plaster Cottage Walls, Sage Wainscoting, Baseboards & Terracotta Roof Eaves!
  const plasterTex = createPlasterWallTexture(three, "#F8F2E7", anisotropy);
  const shingleTex = createRoofShingleTexture(three, "#D97757", "#C26040", anisotropy);
  const creamWallMat = new three.MeshLambertMaterial({ map: plasterTex });
  const sageTrimMat = new three.MeshLambertMaterial({ color: "#84AC8D" });
  const deepSageMat = new three.MeshLambertMaterial({ color: "#5E8B7E" });
  const woodTrimMat = new three.MeshLambertMaterial({ color: "#A97449" });
  const darkWoodMat = new three.MeshLambertMaterial({ color: "#7C4F2B" });
  const stonePlinthMat = new three.MeshLambertMaterial({ color: "#D6CFC4" });
  const terracottaMat = new three.MeshLambertMaterial({ map: shingleTex });
  const brassMat = new three.MeshStandardMaterial({
    color: "#EAB308",
    metalness: 0.65,
    roughness: 0.3,
  });
  const chromeMat = new three.MeshStandardMaterial({
    color: "#E2E8F0",
    metalness: 0.68,
    roughness: 0.25,
  });

  const northW = officeW + 0.52;
  const northMidX = (westX - 0.32 + eastX + 0.2) * 0.5;
  const northSill = new three.Mesh(new three.BoxGeometry(northW, 0.96, 0.36), sageTrimMat);
  northSill.position.set(northMidX, fY + 0.48, northZ - 0.18);
  northSill.castShadow = true;
  northSill.receiveShadow = true;
  parent.add(northSill);

  // Interior chair-rail & floor baseboard trim molding (zero overlap!)
  const chairRailN = new three.Mesh(new three.BoxGeometry(officeW, 0.08, 0.06), woodTrimMat);
  chairRailN.position.set(centerX, fY + 0.98, northZ + 0.03);
  parent.add(chairRailN);

  const baseBoardN = new three.Mesh(new three.BoxGeometry(officeW, 0.12, 0.05), darkWoodMat);
  baseBoardN.position.set(centerX, fY + 0.06, northZ + 0.025);
  parent.add(baseBoardN);

  const chairRailW = new three.Mesh(new three.BoxGeometry(0.06, 0.08, officeD - 0.08), woodTrimMat);
  chairRailW.position.set(westX + 0.03, fY + 0.98, centerZ + 0.04);
  parent.add(chairRailW);

  const baseBoardW = new three.Mesh(new three.BoxGeometry(0.05, 0.12, officeD - 0.08), darkWoodMat);
  baseBoardW.position.set(westX + 0.025, fY + 0.06, centerZ + 0.04);
  parent.add(baseBoardW);

  const northTop = new three.Mesh(new three.BoxGeometry(northW, 0.62, 0.36), creamWallMat);
  northTop.position.set(northMidX, fY + wallH - 0.31, northZ - 0.18);
  northTop.castShadow = true;
  parent.add(northTop);

  // Terracotta cottage eaves (strictly non-overlapping at NW corner!)
  const roofTrimN = new three.Mesh(new three.BoxGeometry(officeW + 1.24, 0.28, 1.12), terracottaMat);
  roofTrimN.position.set(northMidX, fY + wallH + 0.14, northZ - 0.18);
  roofTrimN.castShadow = true;
  parent.add(roofTrimN);

  const roofFasciaN = new three.Mesh(new three.BoxGeometry(officeW + 1.28, 0.1, 0.1), darkWoodMat);
  roofFasciaN.position.set(northMidX, fY + wallH + 0.02, northZ + 0.42);
  parent.add(roofFasciaN);

  const westEaveStartZ = northZ + 0.4;
  const westEaveLen = southZ - westEaveStartZ + 0.36;
  const roofTrimW = new three.Mesh(new three.BoxGeometry(1.06, 0.28, westEaveLen), terracottaMat);
  roofTrimW.position.set(westX - 0.18, fY + wallH + 0.14, westEaveStartZ + westEaveLen * 0.5);
  roofTrimW.castShadow = true;
  parent.add(roofTrimW);

  // Vertical pillars framing 3 panoramic windows
  const pillars: Array<[number, number]> = [
    [OFFICE_LEFT, OFFICE_LEFT + 56],
    [OFFICE_LEFT + 232, OFFICE_LEFT + 424],
    [OFFICE_LEFT + 568, OFFICE_LEFT + 784],
    [OFFICE_LEFT + 972, OFFICE_RIGHT],
  ];
  for (const [x1, x2] of pillars) {
    const pw = (x2 - x1) * SCALE_3D;
    const pillar = new three.Mesh(new three.BoxGeometry(pw, wallH - 1.58, 0.36), creamWallMat);
    pillar.position.set(to3dX((x1 + x2) * 0.5), fY + 0.96 + (wallH - 1.58) * 0.5, northZ - 0.18);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    parent.add(pillar);
  }

  // Panoramic cottage windows + Exterior Slatted Shutters + Flower Planter Boxes + Curtain Rods!
  const glassMat = new three.MeshBasicMaterial({
    color: "#E0F2FE",
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const flowerBoxLeafMat = new three.MeshLambertMaterial({ color: "#4CAF50" });
  const bloomMats = [
    new three.MeshLambertMaterial({ color: "#FB7185" }),
    new three.MeshLambertMaterial({ color: "#FDE047" }),
    new three.MeshLambertMaterial({ color: "#C084FC" }),
  ];
  const bloomGeo = new three.SphereGeometry(0.11, 7, 6);

  const windowSpans: Array<[number, number]> = [
    [OFFICE_LEFT + 56, OFFICE_LEFT + 232],
    [OFFICE_LEFT + 424, OFFICE_LEFT + 568],
    [OFFICE_LEFT + 784, OFFICE_LEFT + 972],
  ];
  windowSpans.forEach(([x1, x2], wIdx) => {
    const ww = (x2 - x1) * SCALE_3D;
    const cx = to3dX((x1 + x2) * 0.5);
    const glass = new three.Mesh(new three.PlaneGeometry(ww, 1.94), glassMat);
    glass.position.set(cx, fY + 1.94, northZ - 0.24);
    parent.add(glass);

    const vBar = new three.Mesh(new three.BoxGeometry(0.09, 1.96, 0.115), woodTrimMat);
    vBar.position.set(cx, fY + 1.94, northZ - 0.14);
    parent.add(vBar);

    const hBar = new three.Mesh(new three.BoxGeometry(ww, 0.08, 0.09), woodTrimMat);
    hBar.position.set(cx, fY + 1.94, northZ - 0.14);
    parent.add(hBar);

    const sill = new three.Mesh(new three.BoxGeometry(ww + 0.22, 0.1, 0.5), woodTrimMat);
    sill.position.set(cx, fY + 0.98, northZ - 0.12);
    parent.add(sill);

    // Exterior decorative cottage shutters (Balanced/High) for gorgeous 360° back view!
    for (const side of [-1, 1]) {
      const shutter = new three.Mesh(new three.BoxGeometry(0.42, 1.88, 0.08), deepSageMat);
      shutter.position.set(cx + side * (ww * 0.5 + 0.26), fY + 1.94, northZ - 0.41);
      shutter.castShadow = true;
      balancedDetailGroup.add(shutter);
    }

    // High-tier brass curtain rod, rings, sage valance & tied-back side drapes!
    const rod = new three.Mesh(new three.CylinderGeometry(0.024, 0.024, ww + 0.54, 8), brassMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(cx, fY + 2.98, northZ + 0.1);
    highDetailGroup.add(rod);
    const valance = new three.Mesh(new three.BoxGeometry(ww + 0.26, 0.22, 0.12), sageTrimMat);
    valance.position.set(cx, fY + 2.86, northZ + 0.07);
    highDetailGroup.add(valance);
    for (const side of [-1, 1]) {
      const drape = new three.Mesh(new three.BoxGeometry(0.28, 1.84, 0.11), sageTrimMat);
      drape.position.set(cx + side * (ww * 0.5 - 0.08), fY + 1.92, northZ + 0.06);
      highDetailGroup.add(drape);
      const finial = new three.Mesh(new three.SphereGeometry(0.048, 7, 6), brassMat);
      finial.position.set(cx + side * (ww * 0.5 + 0.28), fY + 2.98, northZ + 0.1);
      highDetailGroup.add(finial);
    }

    // Exterior flower box visible right outside each window!
    const planter = new three.Mesh(new three.BoxGeometry(ww * 0.78, 0.26, 0.36), darkWoodMat);
    planter.position.set(cx, fY + 0.84, northZ - 0.55);
    parent.add(planter);
    const hedge = new three.Mesh(new three.BoxGeometry(ww * 0.72, 0.22, 0.28), flowerBoxLeafMat);
    hedge.position.set(cx, fY + 1.06, northZ - 0.55);
    parent.add(hedge);
    for (let b = -1; b <= 1; b += 1) {
      const bloom = new three.Mesh(bloomGeo, bloomMats[(wIdx + b + 3) % bloomMats.length]!);
      bloom.position.set(cx + b * 0.85, fY + 1.2, northZ - 0.53);
      parent.add(bloom);
    }
  });

  // Warm sunlit / moonlit window light-spill quads across the oak floor
  const windowSpillMat = new three.MeshBasicMaterial({
    color: "#FFF4CC",
    transparent: true,
    opacity: 0.16,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  for (const [x1, x2] of windowSpans) {
    const ww = (x2 - x1) * SCALE_3D;
    const cx = to3dX((x1 + x2) * 0.5);
    const spill = new three.Mesh(new three.PlaneGeometry(ww * 0.92, 3.1), windowSpillMat);
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(cx, fY + 0.012, northZ + 1.65);
    parent.add(spill);
  }

  // Authentic PH Office Split-Type Aircon Unit high on North Wall!
  const acBody = new three.Mesh(
    new three.BoxGeometry(2.15, 0.52, 0.44),
    new three.MeshLambertMaterial({ color: "#F8FAFC" }),
  );
  acBody.position.set(to3dX(882), fY + 3.06, northZ + 0.23);
  acBody.castShadow = true;
  parent.add(acBody);
  const acVent = new three.Mesh(
    new three.BoxGeometry(1.82, 0.09, 0.05),
    new three.MeshLambertMaterial({ color: "#334155" }),
  );
  acVent.position.set(to3dX(882), fY + 2.88, northZ + 0.45);
  parent.add(acVent);
  const acLed = new three.Mesh(
    new three.BoxGeometry(0.14, 0.045, 0.04),
    new three.MeshBasicMaterial({ color: "#4ADE80" }),
  );
  acLed.position.set(to3dX(882) + 0.78, fY + 3.05, northZ + 0.45);
  parent.add(acLed);

  // West cottage wall
  const westLower = new three.Mesh(new three.BoxGeometry(0.32, 0.96, officeD), sageTrimMat);
  westLower.position.set(westX - 0.16, fY + 0.48, centerZ);
  westLower.castShadow = true;
  westLower.receiveShadow = true;
  parent.add(westLower);

  const westUpper = new three.Mesh(new three.BoxGeometry(0.32, wallH - 0.96, officeD), creamWallMat);
  westUpper.position.set(westX - 0.16, fY + 0.96 + (wallH - 0.96) * 0.5, centerZ);
  westUpper.castShadow = true;
  parent.add(westUpper);

  // West Wall Feature 1: Crisp "OJT SPRINT BOARD" Kanban Whiteboard with marker ledge!
  const wbTex = createWhiteboardTexture(three, anisotropy);
  const whiteboard = makeFaceBox(
    three,
    0.1,
    1.62,
    3.2,
    new three.MeshLambertMaterial({ map: wbTex }),
    woodTrimMat,
    0,
  );
  whiteboard.position.set(westX + 0.08, fY + 2.04, to3dZ(248));
  whiteboard.castShadow = true;
  parent.add(whiteboard);
  const wbLedge = new three.Mesh(new three.BoxGeometry(0.16, 0.05, 3.0), chromeMat);
  wbLedge.position.set(westX + 0.14, fY + 1.22, to3dZ(248));
  parent.add(wbLedge);

  const wbProxy = makeZoneProxy(three, "whiteboard", 0.9, 2.0, 3.5, westX + 0.25, fY + 2.0, to3dZ(248));
  parent.add(wbProxy);
  interactables.push(wbProxy);

  // West Wall Feature 2: Open Multi-Shelf Wooden Tech Bookcase + Tilted CS Books + Dual-Antenna Wi-Fi 6 Router!
  const shelfX = westX + 0.34;
  const shelfZ = to3dZ(396);
  const shelfBack = new three.Mesh(new three.BoxGeometry(0.06, 1.9, 1.56), darkWoodMat);
  shelfBack.position.set(shelfX - 0.24, fY + 0.95, shelfZ);
  parent.add(shelfBack);
  for (const sz of [-0.75, 0.75]) {
    const side = new three.Mesh(new three.BoxGeometry(0.54, 1.9, 0.07), woodTrimMat);
    side.position.set(shelfX, fY + 0.95, shelfZ + sz);
    side.castShadow = true;
    parent.add(side);
  }
  for (const sy of [0.1, 0.7, 1.3, 1.88]) {
    const plank = new three.Mesh(new three.BoxGeometry(0.54, 0.06, 1.52), woodTrimMat);
    plank.position.set(shelfX, fY + sy, shelfZ);
    parent.add(plank);
  }
  // Shared geometry + 6 palette materials across all 15 books (saves 14 buffers & 9 materials!)
  const bookGeo = new three.BoxGeometry(0.32, 0.3, 0.15);
  const bookMats = ["#EF4444", "#3B82F6", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899"].map(
    (c) => new three.MeshLambertMaterial({ color: c }),
  );
  for (let row = 0; row < 3; row += 1) {
    for (let b = 0; b < 5; b += 1) {
      const hScale = 0.93 + ((b + row) % 3) * 0.16;
      const book = new three.Mesh(bookGeo, bookMats[(b + row * 2) % bookMats.length]!);
      book.scale.y = hScale;
      book.position.set(shelfX + 0.04, fY + 0.13 + row * 0.6 + 0.15 * hScale, shelfZ - 0.46 + b * 0.22);
      if (b === 4) book.rotation.x = 0.22;
      parent.add(book);
    }
  }
  // Dual-antenna Wi-Fi 6 Router on top shelf!
  const routerMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const router = new three.Mesh(new three.BoxGeometry(0.32, 0.08, 0.48), routerMat);
  router.position.set(shelfX + 0.04, fY + 1.95, shelfZ - 0.1);
  parent.add(router);
  for (const az of [-0.26, 0.06]) {
    const ant = new three.Mesh(new three.CylinderGeometry(0.012, 0.014, 0.34, 6), routerMat);
    ant.position.set(shelfX - 0.06, fY + 2.13, shelfZ + az);
    ant.rotation.z = 0.16;
    parent.add(ant);
  }
  const routerLed = new three.Mesh(
    new three.BoxGeometry(0.05, 0.04, 0.06),
    new three.MeshBasicMaterial({ color: "#4ADE80" }),
  );
  routerLed.position.set(shelfX + 0.21, fY + 1.95, shelfZ + 0.04);
  parent.add(routerLed);
  serverLeds.push({ mesh: routerLed, phase: 0.7, speed: 3.4 });

  // Cutaway porch rails + Upgraded South Doorway Archway with Stone Plinths, Gable Trim & Porch Steps!
  const eastRail = new three.Mesh(new three.BoxGeometry(0.24, 0.54, officeD - 0.12), woodTrimMat);
  eastRail.position.set(eastX + 0.12, fY + 0.27, centerZ - 0.06);
  eastRail.castShadow = true;
  parent.add(eastRail);

  const southLeftW = (790 - OFFICE_LEFT) * SCALE_3D;
  const southLeft = new three.Mesh(new three.BoxGeometry(southLeftW, 0.54, 0.22), woodTrimMat);
  southLeft.position.set(to3dX((OFFICE_LEFT + 790) * 0.5), fY + 0.27, southZ + 0.11);
  southLeft.castShadow = true;
  parent.add(southLeft);

  const southRightW = (OFFICE_RIGHT - 1010) * SCALE_3D;
  const southRight = new three.Mesh(new three.BoxGeometry(southRightW, 0.54, 0.22), woodTrimMat);
  southRight.position.set(to3dX((1010 + OFFICE_RIGHT) * 0.5), fY + 0.27, southZ + 0.11);
  southRight.castShadow = true;
  parent.add(southRight);

  const doorPostGeo = new three.CylinderGeometry(0.12, 0.14, 2.55, 12);
  const plinthGeo = new three.BoxGeometry(0.42, 0.36, 0.42);
  for (const dx of [794, 1006] as const) {
    const px = to3dX(dx);
    const plinth = new three.Mesh(plinthGeo, stonePlinthMat);
    plinth.position.set(px, fY + 0.18, southZ + 0.14);
    plinth.castShadow = true;
    parent.add(plinth);
    const col = new three.Mesh(doorPostGeo, darkWoodMat);
    col.position.set(px, fY + 1.56, southZ + 0.14);
    col.castShadow = true;
    parent.add(col);
  }
  const entryBeam = new three.Mesh(new three.BoxGeometry(6.0, 0.26, 1.05), terracottaMat);
  entryBeam.position.set(to3dX(900), fY + 2.86, southZ + 0.28);
  entryBeam.castShadow = true;
  parent.add(entryBeam);
  // Subtle pitched pediment crest crowning the studio porch archway!
  const entryCrest = new three.Mesh(new three.CylinderGeometry(0.42, 0.42, 5.7, 3), terracottaMat);
  entryCrest.rotation.z = Math.PI / 2;
  entryCrest.position.set(to3dX(900), fY + 3.16, southZ + 0.28);
  entryCrest.scale.set(0.65, 1, 1.25);
  balancedDetailGroup.add(entryCrest);

  // Warm Glowing Porch Fairy Lights strung along the entrance archway!
  const fairyBulbMat = new three.MeshStandardMaterial({
    color: "#FFF7D6",
    emissive: "#FFD06B",
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const fairyGeo = new three.SphereGeometry(0.08, 8, 6);
  for (let i = 0; i < 7; i += 1) {
    const t = i / 6;
    const fx = to3dX(798 + t * 204);
    const sag = Math.sin(t * Math.PI) * 0.14;
    const bulb = new three.Mesh(fairyGeo, fairyBulbMat);
    bulb.position.set(fx, fY + 2.66 - sag, southZ + 0.76);
    parent.add(bulb);
  }

  // High-tier leafy porch vine garland draping above the fairy lights!
  const vineLeafGeo = new three.SphereGeometry(0.11, 7, 6);
  for (let v = 0; v < 9; v += 1) {
    const vt = v / 8;
    const vx = to3dX(802 + vt * 196);
    const leaf = new three.Mesh(vineLeafGeo, flowerBoxLeafMat);
    leaf.scale.set(1.2, 0.7, 0.8);
    leaf.position.set(vx, fY + 2.75 - Math.sin(vt * Math.PI) * 0.08, southZ + 0.78);
    highDetailGroup.add(leaf);
  }

  // Cozy Wooden Porch Signboard ("OJT STUDIO")
  const studioSignTex = createShopSignTexture(three, {
    title: "OJT STUDIO",
    subtitle: "HEADQUARTERS",
    bg: "#FFF8EC",
    border: "#A97449",
    textColor: "#4A321F",
    anisotropy,
  });
  const porchSignPost = new three.Mesh(
    new three.CylinderGeometry(0.06, 0.075, 1.48, 8),
    woodTrimMat,
  );
  porchSignPost.position.set(to3dX(744), 0.74, southZ + 0.52);
  porchSignPost.castShadow = true;
  parent.add(porchSignPost);
  const porchSignBoard = makeFaceBox(
    three,
    1.76,
    0.66,
    0.09,
    new three.MeshLambertMaterial({ map: studioSignTex }),
    woodTrimMat,
    4,
  );
  porchSignBoard.position.set(to3dX(744), 1.4, southZ + 0.52);
  porchSignBoard.castShadow = true;
  parent.add(porchSignBoard);

  // Welcome doormat + Doorway Umbrella Stand + Sculpted Multi-Frond Studio Potted Plants!
  const doormat = new three.Mesh(
    new three.BoxGeometry(2.65, 0.026, 1.12),
    new three.MeshLambertMaterial({ color: "#C68B59" }),
  );
  doormat.position.set(to3dX(900), fY + 0.013, southZ - 0.35);
  doormat.receiveShadow = true;
  parent.add(doormat);

  const umbStand = new three.Mesh(
    new three.CylinderGeometry(0.18, 0.15, 0.56, 12),
    darkWoodMat,
  );
  umbStand.position.set(to3dX(1036), fY + 0.28, southZ - 0.32);
  umbStand.castShadow = true;
  parent.add(umbStand);
  for (const [ux, col, rot] of [
    [0.04, "#38BDF8", -0.18],
    [-0.04, "#FB7185", 0.16],
  ] as const) {
    const umb = new three.Mesh(
      new three.CylinderGeometry(0.028, 0.028, 0.48, 6),
      new three.MeshLambertMaterial({ color: col }),
    );
    umb.position.set(to3dX(1036) + ux, fY + 0.64, southZ - 0.32);
    umb.rotation.z = rot;
    parent.add(umb);
  }

  // High-tier framed studio gallery prints along the west wall
  const artColors = ["#BAE6FD", "#FDE68A", "#FECDD3"] as const;
  artColors.forEach((col, i) => {
    const frame = new three.Mesh(new three.BoxGeometry(0.06, 0.54, 0.44), woodTrimMat);
    frame.position.set(westX + 0.06, fY + 2.15, to3dZ(488 + i * 34));
    highDetailGroup.add(frame);
    const art = new three.Mesh(
      new three.BoxGeometry(0.07, 0.4, 0.3),
      new three.MeshLambertMaterial({ color: col }),
    );
    art.position.set(westX + 0.065, fY + 2.15, to3dZ(488 + i * 34));
    highDetailGroup.add(art);
  });

  // Sculpted Multi-Frond Studio Potted Plants (terracotta pot + stem + 4 layered foliage clusters!)
  const potGeo = new three.CylinderGeometry(0.28, 0.22, 0.44, 12);
  const potRimGeo = new three.TorusGeometry(0.28, 0.035, 7, 14);
  const stemGeo = new three.CylinderGeometry(0.045, 0.055, 0.42, 7);
  const frondGeo = new three.SphereGeometry(0.26, 9, 8);
  const plantLeafMat = new three.MeshLambertMaterial({ color: "#4CAF50" });
  const plantBrightMat = new three.MeshLambertMaterial({ color: "#66BB6A" });
  for (const [px, pz] of [
    [to3dX(428), to3dZ(158)],
    [to3dX(1378), to3dZ(392)],
    [to3dX(1162), to3dZ(526)],
  ] as const) {
    const pot = new three.Mesh(potGeo, terracottaMat);
    pot.position.set(px, fY + 0.22, pz);
    pot.castShadow = true;
    parent.add(pot);
    const rim = new three.Mesh(potRimGeo, terracottaMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(px, fY + 0.43, pz);
    parent.add(rim);
    const stem = new three.Mesh(stemGeo, darkWoodMat);
    stem.position.set(px, fY + 0.56, pz);
    parent.add(stem);
    const topFrond = new three.Mesh(frondGeo, plantBrightMat);
    topFrond.position.set(px, fY + 0.92, pz);
    topFrond.castShadow = true;
    parent.add(topFrond);
    for (let f = 0; f < 3; f += 1) {
      const fa = (Math.PI * 2 * f) / 3;
      const fr = new three.Mesh(frondGeo, plantLeafMat);
      fr.scale.set(1.1, 0.65, 0.9);
      fr.position.set(px + Math.cos(fa) * 0.2, fY + 0.72, pz + Math.sin(fa) * 0.2);
      parent.add(fr);
    }
  }

  // 3. Exposed Overhead Timber Ceiling Beams + Diagonal Knee Braces + Hanging Pendant Lamps!
  const beamGeo = new three.BoxGeometry(officeW - 0.2, 0.22, 0.24);
  for (const bz of [to3dZ(200), to3dZ(305), to3dZ(440)] as const) {
    const crossBeam = new three.Mesh(beamGeo, darkWoodMat);
    crossBeam.position.set(centerX, fY + wallH + 0.42, bz);
    if (bz === to3dZ(305)) parent.add(crossBeam);
    else balancedDetailGroup.add(crossBeam);
  }

  const pendantBulbMat = new three.MeshStandardMaterial({
    color: "#FFF7D6",
    emissive: "#FFD27D",
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const rodGeo = new three.CylinderGeometry(0.026, 0.026, 0.56, 7);
  const shadeGeo = new three.ConeGeometry(0.48, 0.32, 16);
  const shadeTrimGeo = new three.TorusGeometry(0.47, 0.022, 7, 18);
  const globeGeo = new three.SphereGeometry(0.18, 10, 8);
  for (const [px, pz] of [
    [to3dX(710), to3dZ(305)],
    [to3dX(1060), to3dZ(305)],
  ] as const) {
    const rod = new three.Mesh(rodGeo, darkWoodMat);
    rod.position.set(px, fY + wallH + 0.14, pz);
    parent.add(rod);
    const shade = new three.Mesh(shadeGeo, terracottaMat);
    shade.position.set(px, 3.68, pz);
    parent.add(shade);
    const trim = new three.Mesh(shadeTrimGeo, brassMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.set(px, 3.53, pz);
    parent.add(trim);
    const globe = new three.Mesh(globeGeo, pendantBulbMat);
    globe.position.set(px, 3.5, pz);
    parent.add(globe);
  }
  const studioLight = new three.PointLight("#FFE1A8", 1.35, 32, 1.15);
  studioLight.position.set(centerX, 3.55, centerZ);
  parent.add(studioLight);

  // 4. Wall Corkboard (Zone 0)
  const corkZone = WORLD_ZONES[0]!;
  const corkX = to3dX(corkZone.rect.x + corkZone.rect.w * 0.5);
  const corkGroup = new three.Group();
  corkGroup.position.set(corkX, fY + 1.9, northZ + 0.08);
  const corkFrame = new three.Mesh(new three.BoxGeometry(3.84, 1.76, 0.12), woodTrimMat);
  corkFrame.castShadow = true;
  corkGroup.add(corkFrame);
  corkGroup.add(
    new three.Mesh(
      new three.BoxGeometry(3.52, 1.44, 0.15),
      new three.MeshLambertMaterial({ color: "#D6A77A" }),
    ),
  );
  const corkNoteGroup = new three.Group();
  corkNoteGroup.position.z = 0.1;
  corkGroup.add(corkNoteGroup);
  parent.add(corkGroup);

  const corkProxy = makeZoneProxy(three, "corkboard", 4.0, 2.0, 0.6, corkX, fY + 1.9, northZ + 0.15);
  parent.add(corkProxy);
  interactables.push(corkProxy);

  const noteMats: Record<"amber" | "sky" | "emerald" | "rose", THREE.MeshLambertMaterial> = {
    amber: new three.MeshLambertMaterial({ color: "#FEF08A" }),
    sky: new three.MeshLambertMaterial({ color: "#BAE6FD" }),
    emerald: new three.MeshLambertMaterial({ color: "#A7F3D0" }),
    rose: new three.MeshLambertMaterial({ color: "#FECDD3" }),
  };
  const sharedNoteGeo = new three.BoxGeometry(0.42, 0.42, 0.03);
  const pinGeo = new three.SphereGeometry(0.04, 6, 5);
  const pinMat = new three.MeshLambertMaterial({ color: "#EF4444" });

  const notePalette = [noteMats.amber, noteMats.sky, noteMats.emerald, noteMats.rose] as const;

  function syncCorkCount(count: number) {
    corkNoteGroup.clear();
    const total = Math.min(8, Math.max(1, count));
    for (let idx = 0; idx < total; idx += 1) {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const m = new three.Mesh(sharedNoteGeo, notePalette[idx % notePalette.length]!);
      m.position.set(-1.15 + col * 0.76, 0.28 - row * 0.62, 0);
      m.rotation.z = ((idx % 3) - 1) * 0.09;
      corkNoteGroup.add(m);
      const p = new three.Mesh(pinGeo, pinMat);
      p.position.set(-1.15 + col * 0.76, 0.44 - row * 0.62, 0.03);
      corkNoteGroup.add(p);
    }
  }
  syncCorkCount(4);

  // 5. 486h Illuminated Expedition Wall Plaque (Zone 1)
  const expZone = WORLD_ZONES.find((z) => z.id === "expedition")!;
  const expX = to3dX(expZone.rect.x + expZone.rect.w * 0.5);
  const expMapTex = createExpeditionMapTexture(three, anisotropy);
  const expGroup = new three.Group();
  expGroup.position.set(expX, fY + 1.9, northZ + 0.08);
  expGroup.add(new three.Mesh(new three.BoxGeometry(4.56, 1.76, 0.12), woodTrimMat));
  const expFace = makeFaceBox(
    three,
    4.28,
    1.5,
    0.15,
    new three.MeshStandardMaterial({
      map: expMapTex,
      emissive: "#FFFFFF",
      emissiveMap: expMapTex,
      emissiveIntensity: 0.3,
      roughness: 0.4,
    }),
    woodTrimMat,
    4,
  );
  expGroup.add(expFace);

  const dotGeo = new three.SphereGeometry(0.1, 8, 8);
  const dotGoldMat = new three.MeshBasicMaterial({ color: "#FDE047" });
  const dotBlueMat = new three.MeshBasicMaterial({ color: "#7DD3FC" });
  for (let i = 0; i < Math.min(8, Math.max(1, members.length)); i += 1) {
    const pct = members[i]?.percentComplete ?? 0;
    const dot = new three.Mesh(dotGeo, pct >= 100 ? dotGoldMat : dotBlueMat);
    dot.position.set(-1.7 + (pct / 100) * 3.4, 0.08 + (i % 2) * 0.18, 0.13);
    expGroup.add(dot);
  }
  parent.add(expGroup);

  const expProxy = makeZoneProxy(three, "expedition", 4.7, 2.0, 0.6, expX, fY + 1.9, northZ + 0.15);
  parent.add(expProxy);
  interactables.push(expProxy);

  // 6. Upgraded Glass-Partitioned Server Room with Aluminum Mullions, Vented Racks & Status Light Bar!
  const srvPad = new three.Mesh(
    new three.BoxGeometry(4.4, 0.026, 3.6),
    new three.MeshLambertMaterial({ color: "#94A3B8" }),
  );
  srvPad.position.set(to3dX(1304), fY + 0.013, to3dZ(186));
  srvPad.receiveShadow = true;
  parent.add(srvPad);

  const partX = to3dX(1218);
  const partZ = to3dZ(186);
  const partition = new three.Mesh(
    new three.BoxGeometry(0.06, 2.4, 3.4),
    new three.MeshBasicMaterial({
      color: "#7DD3FC",
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }),
  );
  partition.position.set(partX, fY + 1.2, partZ);
  parent.add(partition);
  const mullionMat = new three.MeshLambertMaterial({ color: "#334155" });
  for (const mz of [-1.7, 0, 1.7]) {
    const post = new three.Mesh(new three.BoxGeometry(0.1, 2.48, 0.08), mullionMat);
    post.position.set(partX, fY + 1.24, partZ + mz);
    parent.add(post);
  }
  const topRail = new three.Mesh(new three.BoxGeometry(0.1, 0.08, 3.48), mullionMat);
  topRail.position.set(partX, fY + 2.44, partZ);
  parent.add(topRail);

  const rackMat = new three.MeshStandardMaterial({
    color: "#1E293B",
    roughness: 0.45,
    metalness: 0.35,
  });
  const unitMat = new three.MeshLambertMaterial({ color: "#0F172A" });
  const rackGeo = new three.BoxGeometry(1.3, 2.28, 1.3);
  const unitGeo = new three.BoxGeometry(1.08, 0.18, 0.06);
  const ledGeo = new three.BoxGeometry(0.11, 0.055, 0.04);
  const ledMats = [0x4ade80, 0x38bdf8, 0xfbbf24].map(
    (color) => new three.MeshBasicMaterial({ color }),
  );

  for (let r = 0; r < 2; r += 1) {
    const rx = to3dX(1264 + r * 76);
    const rz = to3dZ(178);
    const rack = new three.Mesh(rackGeo, rackMat);
    rack.position.set(rx, fY + 1.14, rz);
    rack.castShadow = true;
    rack.receiveShadow = true;
    parent.add(rack);

    for (let u = 0; u < 6; u += 1) {
      const unit = new three.Mesh(unitGeo, unitMat);
      unit.position.set(rx, fY + 0.42 + u * 0.29, rz + 0.65);
      parent.add(unit);
      const led = new three.Mesh(ledGeo, ledMats[u % 3]!);
      led.position.set(rx - 0.35 + (u % 2) * 0.24, fY + 0.42 + u * 0.29, rz + 0.695);
      parent.add(led);
      serverLeds.push({ mesh: led, phase: u * 1.1 + r * 2.3, speed: 2.3 + (u % 3) * 1.2 });
    }
  }
  const srvGlowBar = new three.Mesh(
    new three.BoxGeometry(3.2, 0.06, 0.08),
    new three.MeshBasicMaterial({ color: "#38BDF8" }),
  );
  srvGlowBar.position.set(to3dX(1302), fY + 2.35, to3dZ(178) + 0.68);
  balancedDetailGroup.add(srvGlowBar);

  // Admin Pending-Review Alert Beacon perched atop Server Rack 1 (visible only when reviews await!)
  const reviewBeacon = new three.Mesh(
    new three.SphereGeometry(0.16, 10, 8),
    new three.MeshBasicMaterial({ color: "#F59E0B" }),
  );
  reviewBeacon.position.set(to3dX(1264), fY + 2.44, to3dZ(178));
  reviewBeacon.visible = false;
  parent.add(reviewBeacon);

  // Wall-mounted Server Uptime Screen
  const srvMonTex = createServerMonitorTexture(three, anisotropy);
  const srvMon = makeFaceBox(
    three,
    1.55,
    0.88,
    0.08,
    new three.MeshBasicMaterial({ map: srvMonTex }),
    rackMat,
    4,
  );
  srvMon.position.set(to3dX(1302), fY + 2.74, northZ + 0.08);
  parent.add(srvMon);

  const srvProxy = makeZoneProxy(
    three,
    "server-rack",
    4.5,
    2.6,
    3.6,
    to3dX(1304),
    fY + 1.3,
    to3dZ(186),
  );
  parent.add(srvProxy);
  interactables.push(srvProxy);

  // 7. Upgraded Pastel Pantry / 2-Group Italian Espresso Bar + Floating Mug Shelf + Hot/Cold Cooler!
  const pantryTile = new three.Mesh(
    new three.BoxGeometry(4.9, 0.024, 3.1),
    new three.MeshLambertMaterial({ color: "#F1E9DC" }),
  );
  pantryTile.position.set(to3dX(510), fY + 0.012, to3dZ(514));
  pantryTile.receiveShadow = true;
  parent.add(pantryTile);

  const counterBase = new three.Mesh(
    new three.BoxGeometry(4.1, 0.9, 1.35),
    new three.MeshLambertMaterial({ color: "#6FA58F" }),
  );
  counterBase.position.set(to3dX(510), fY + 0.45, to3dZ(514));
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  parent.add(counterBase);

  const counterTop = new three.Mesh(
    new three.BoxGeometry(4.28, 0.1, 1.5),
    new three.MeshLambertMaterial({ color: "#C69060" }),
  );
  counterTop.position.set(to3dX(510), fY + 0.95, to3dZ(514));
  counterTop.castShadow = true;
  parent.add(counterTop);

  // Detailed 2-Group Commercial Espresso Machine with Chrome Portafilters & Cup Rail!
  const espX = to3dX(470);
  const espZ = to3dZ(512);
  const espresso = new three.Mesh(
    new three.BoxGeometry(1.06, 0.72, 0.68),
    new three.MeshLambertMaterial({ color: "#E26D5C" }),
  );
  espresso.position.set(espX, fY + 1.36, espZ);
  espresso.castShadow = true;
  parent.add(espresso);

  const espChromeFront = new three.Mesh(new three.BoxGeometry(0.96, 0.42, 0.06), chromeMat);
  espChromeFront.position.set(espX, fY + 1.3, espZ + 0.34);
  parent.add(espChromeFront);

  const dripTray = new three.Mesh(new three.BoxGeometry(0.96, 0.06, 0.28), chromeMat);
  dripTray.position.set(espX, fY + 1.03, espZ + 0.4);
  parent.add(dripTray);

  for (const gx of [-0.22, 0.22]) {
    const groupHead = new three.Mesh(new three.CylinderGeometry(0.08, 0.07, 0.1, 10), chromeMat);
    groupHead.position.set(espX + gx, fY + 1.36, espZ + 0.42);
    parent.add(groupHead);
    const portafilter = new three.Mesh(new three.CylinderGeometry(0.02, 0.025, 0.22, 6), routerMat);
    portafilter.rotation.x = Math.PI / 2;
    portafilter.position.set(espX + gx, fY + 1.32, espZ + 0.56);
    parent.add(portafilter);
  }
  const cupRail = new three.Mesh(new three.BoxGeometry(0.98, 0.06, 0.58), chromeMat);
  cupRail.position.set(espX, fY + 1.75, espZ);
  parent.add(cupRail);

  // Cute pastel mugs & coffee bean canisters on pantry counter + Floating Wall Mug Shelf!
  const mugGeo = new three.CylinderGeometry(0.08, 0.07, 0.16, 10);
  for (const [mx, col] of [
    [to3dX(512), "#FDE047"],
    [to3dX(526), "#7DD3FC"],
    [to3dX(540), "#FB7185"],
  ] as const) {
    const mug = new three.Mesh(mugGeo, new three.MeshLambertMaterial({ color: col }));
    mug.position.set(mx, fY + 1.08, to3dZ(512));
    parent.add(mug);
  }
  const beanJar = new three.Mesh(
    new three.CylinderGeometry(0.11, 0.11, 0.24, 10),
    new three.MeshLambertMaterial({ color: "#6F4E37" }),
  );
  beanJar.position.set(to3dX(556), fY + 1.12, to3dZ(512));
  balancedDetailGroup.add(beanJar);

  // Water Dispenser with Hot/Cold Taps
  const coolerX = to3dX(578);
  const coolerZ = to3dZ(514);
  const coolerBase = new three.Mesh(
    new three.BoxGeometry(0.68, 0.96, 0.68),
    new three.MeshLambertMaterial({ color: "#FFFDF9" }),
  );
  coolerBase.position.set(coolerX, fY + 0.48, coolerZ);
  coolerBase.castShadow = true;
  parent.add(coolerBase);
  for (const [tx, col] of [
    [-0.1, "#EF4444"],
    [0.1, "#38BDF8"],
  ] as const) {
    const tap = new three.Mesh(
      new three.BoxGeometry(0.06, 0.08, 0.08),
      new three.MeshLambertMaterial({ color: col }),
    );
    tap.position.set(coolerX + tx, fY + 0.72, coolerZ + 0.36);
    parent.add(tap);
  }
  const waterJug = new three.Mesh(
    new three.CylinderGeometry(0.26, 0.26, 0.56, 14),
    new three.MeshLambertMaterial({ color: "#7DD3FC", transparent: true, opacity: 0.74 }),
  );
  waterJug.position.set(coolerX, fY + 1.24, coolerZ);
  parent.add(waterJug);

  const coffeeProxy = makeZoneProxy(
    three,
    "coffee-bar",
    4.6,
    2.0,
    2.2,
    to3dX(510),
    fY + 1.0,
    to3dZ(514),
  );
  parent.add(coffeeProxy);
  interactables.push(coffeeProxy);

  const steamGeo = new three.SphereGeometry(0.11, 6, 5);
  const steamPool: SteamPuffSlot[] = Array.from({ length: 10 }, () => {
    const mesh = new three.Mesh(
      steamGeo,
      new three.MeshBasicMaterial({
        color: "#FFFFFF",
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    mesh.visible = false;
    parent.add(mesh);
    return { mesh, active: false, age: 0, maxAge: 1.4, vx: 0, vz: 0 };
  });

  function spawnSteam(count: number) {
    let spawned = 0;
    for (const slot of steamPool) {
      if (slot.active) continue;
      slot.active = true;
      slot.age = 0;
      slot.maxAge = 1.25 + Math.random() * 0.55;
      slot.vx = (Math.random() - 0.5) * 0.22;
      slot.vz = (Math.random() - 0.5) * 0.22;
      slot.mesh.position.set(
        espX + (Math.random() - 0.5) * 0.28,
        fY + 1.82,
        espZ + (Math.random() - 0.5) * 0.2,
      );
      slot.mesh.scale.setScalar(1);
      slot.mesh.visible = true;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  // 8. Upgraded Tufted Plush ACNH Break Lounge + Standing Brass Arc Lamp + Coffee Table!
  const rugTex = createWovenRugTexture(three, anisotropy);
  const rugEdgeMat = new three.MeshLambertMaterial({ color: "#D97757" });
  const rug = new three.Mesh(
    new three.CylinderGeometry(2.5, 2.5, 0.024, 28),
    [rugEdgeMat, new three.MeshLambertMaterial({ map: rugTex }), rugEdgeMat],
  );
  rug.position.set(to3dX(1280), fY + 0.012, to3dZ(504));
  rug.receiveShadow = true;
  parent.add(rug);

  const sofaMat = new three.MeshLambertMaterial({ color: "#5E8B7E" });
  const sofaCushionMat = new three.MeshLambertMaterial({ color: "#6FA193" });
  const pillowMat = new three.MeshLambertMaterial({ color: "#F6BD60" });
  const blanketMat = new three.MeshLambertMaterial({ color: "#E07A5F" });
  const sofaX = to3dX(1278);
  const sofaZ = to3dZ(474);

  // Splayed wooden sofa legs + base deck + 3 individual plush seat cushions!
  const sofaFrame = new three.Mesh(new three.BoxGeometry(3.7, 0.22, 1.18), sofaMat);
  sofaFrame.position.set(sofaX, fY + 0.2, sofaZ);
  sofaFrame.castShadow = true;
  parent.add(sofaFrame);
  for (const [lx, lz] of [
    [-1.65, -0.46],
    [1.65, -0.46],
    [-1.65, 0.46],
    [1.65, 0.46],
  ] as const) {
    const leg = new three.Mesh(new three.CylinderGeometry(0.045, 0.032, 0.14, 7), darkWoodMat);
    leg.position.set(sofaX + lx, fY + 0.07, sofaZ + lz);
    parent.add(leg);
  }
  const seatCushGeo = new three.BoxGeometry(1.1, 0.24, 1.06);
  for (const cx of [-1.14, 0, 1.14]) {
    const sc = new three.Mesh(seatCushGeo, sofaCushionMat);
    sc.position.set(sofaX + cx, fY + 0.42, sofaZ + 0.04);
    sc.castShadow = true;
    parent.add(sc);
  }
  const sofaBack = new three.Mesh(new three.BoxGeometry(3.7, 0.72, 0.28), sofaMat);
  sofaBack.position.set(sofaX, fY + 0.74, to3dZ(454));
  sofaBack.castShadow = true;
  parent.add(sofaBack);
  const armGeo = new three.BoxGeometry(0.3, 0.58, 1.18);
  for (const ax of [-1.76, 1.76]) {
    const arm = new three.Mesh(armGeo, sofaMat);
    arm.position.set(sofaX + ax, fY + 0.39, sofaZ);
    arm.castShadow = true;
    parent.add(arm);
  }
  // Cozy draped throw blanket over the right armrest
  const blanket = new three.Mesh(new three.BoxGeometry(0.36, 0.42, 0.56), blanketMat);
  blanket.position.set(sofaX + 1.76, fY + 0.5, sofaZ + 0.12);
  parent.add(blanket);

  const pillowGeo = new three.BoxGeometry(0.46, 0.4, 0.22);
  for (const ox of [-1.18, 1.18]) {
    const cushion = new three.Mesh(pillowGeo, pillowMat);
    cushion.position.set(sofaX + ox, fY + 0.68, to3dZ(466));
    cushion.rotation.z = ox < 0 ? 0.16 : -0.16;
    parent.add(cushion);
  }

  // Tall Brass Standing Floor Lamp beside sofa (Balanced/High)
  const lampX = sofaX + 2.25;
  const lampZ = to3dZ(460);
  const flBase = new three.Mesh(new three.CylinderGeometry(0.24, 0.26, 0.06, 12), brassMat);
  flBase.position.set(lampX, fY + 0.03, lampZ);
  balancedDetailGroup.add(flBase);
  const flPole = new three.Mesh(new three.CylinderGeometry(0.03, 0.035, 1.9, 8), brassMat);
  flPole.position.set(lampX, fY + 0.98, lampZ);
  balancedDetailGroup.add(flPole);
  const flShade = new three.Mesh(new three.CylinderGeometry(0.22, 0.32, 0.34, 14), pendantBulbMat);
  flShade.position.set(lampX, fY + 1.98, lampZ);
  balancedDetailGroup.add(flShade);

  // Slatted Wooden Lounge Coffee Table + Props
  const tableZ = to3dZ(540);
  const tableTop = new three.Mesh(
    new three.BoxGeometry(2.55, 0.08, 0.88),
    new three.MeshLambertMaterial({ color: "#C69060" }),
  );
  tableTop.position.set(sofaX, fY + 0.36, tableZ);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  parent.add(tableTop);
  const tableShelf = new three.Mesh(new three.BoxGeometry(2.2, 0.05, 0.68), darkWoodMat);
  tableShelf.position.set(sofaX, fY + 0.16, tableZ);
  parent.add(tableShelf);
  for (const [tx, tz] of [
    [-1.12, -0.34],
    [1.12, -0.34],
    [-1.12, 0.34],
    [1.12, 0.34],
  ] as const) {
    const leg = new three.Mesh(new three.BoxGeometry(0.08, 0.34, 0.08), darkWoodMat);
    leg.position.set(sofaX + tx, fY + 0.17, tableZ + tz);
    parent.add(leg);
  }
  const notebook = new three.Mesh(
    new three.BoxGeometry(0.46, 0.04, 0.34),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
  );
  notebook.position.set(sofaX - 0.42, fY + 0.42, tableZ);
  notebook.rotation.y = 0.22;
  parent.add(notebook);
  const loungeMug = new three.Mesh(mugGeo, new three.MeshLambertMaterial({ color: "#F59E0B" }));
  loungeMug.position.set(sofaX + 0.48, fY + 0.48, tableZ - 0.06);
  parent.add(loungeMug);

  const loungeProxy = makeZoneProxy(
    three,
    "lounge",
    4.2,
    1.5,
    3.2,
    sofaX,
    fY + 0.75,
    to3dZ(500),
  );
  parent.add(loungeProxy);
  interactables.push(loungeProxy);

  // Wall Clock with 12 Hour Markers + Brass Center Pin
  const clockGroup = new three.Group();
  clockGroup.position.set(to3dX(1382), fY + 2.38, northZ + 0.1);
  const clockRim = new three.Mesh(new three.CylinderGeometry(0.45, 0.45, 0.08, 24), woodTrimMat);
  clockRim.rotation.x = Math.PI / 2;
  clockGroup.add(clockRim);
  const clockFace = new three.Mesh(
    new three.CylinderGeometry(0.38, 0.38, 0.1, 24),
    new three.MeshLambertMaterial({ color: "#FFFDF9" }),
  );
  clockFace.rotation.x = Math.PI / 2;
  clockGroup.add(clockFace);
  const tickGeo = new three.BoxGeometry(0.025, 0.055, 0.02);
  const tickMat = new three.MeshBasicMaterial({ color: "#475569" });
  for (let h = 0; h < 12; h += 1) {
    const a = (Math.PI * 2 * h) / 12;
    const tick = new three.Mesh(tickGeo, tickMat);
    tick.position.set(Math.sin(a) * 0.3, Math.cos(a) * 0.3, 0.058);
    tick.rotation.z = -a;
    clockGroup.add(tick);
  }
  const clockHourHand = new three.Group();
  clockHourHand.position.z = 0.072;
  const hrBar = new three.Mesh(
    new three.BoxGeometry(0.048, 0.19, 0.02),
    new three.MeshBasicMaterial({ color: "#1E293B" }),
  );
  hrBar.position.y = 0.08;
  clockHourHand.add(hrBar);
  clockGroup.add(clockHourHand);

  const clockMinuteHand = new three.Group();
  clockMinuteHand.position.z = 0.09;
  const minBar = new three.Mesh(
    new three.BoxGeometry(0.03, 0.27, 0.02),
    new three.MeshBasicMaterial({ color: "#2563EB" }),
  );
  minBar.position.y = 0.12;
  clockMinuteHand.add(minBar);
  clockGroup.add(clockMinuteHand);

  const pinCap = new three.Mesh(new three.SphereGeometry(0.032, 7, 6), brassMat);
  pinCap.position.z = 0.105;
  clockGroup.add(pinCap);
  parent.add(clockGroup);

  return {
    serverLeds,
    reviewBeacon,
    steamPool,
    clockHourHand,
    clockMinuteHand,
    studioLight,
    pendantBulbMat,
    windowSpillMat,
    fairyBulbMat,
    balancedDetailGroup,
    highDetailGroup,
    corkNoteGroup,
    interactables,
    spawnSteam,
    syncCorkCount,
  };
}
