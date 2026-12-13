import type * as THREE from "three";
import {
  OFFICE_BOTTOM,
  OFFICE_FLOOR_Y,
  OFFICE_LEFT,
  OFFICE_RIGHT,
  OFFICE_TOP,
  STUDIO_OX,
  STUDIO_OY,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  WORLD_ZONES,
} from "@/lib/world/layout";
import { buildStudioZones } from "@/lib/world/studio/studio-zones";
import {
  createExpeditionMapTexture,
  createHoneyOakTexture,
  createPlasterWallTexture,
  createRoofShingleTexture,
  createShopSignTexture,
  createSoftRectShadowTexture,
  createWhiteboardTexture,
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
  ceilingFanPivot: THREE.Group;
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
  const sX = (wx: number) => to3dX(wx + STUDIO_OX);
  const sZ = (wy: number) => to3dZ(wy + STUDIO_OY);
  const wallH = 3.55;
  const fY = OFFICE_FLOOR_Y;

  const interactables: THREE.Object3D[] = [];
  const serverLeds: ThreeRoomHandles["serverLeds"] = [];
  const balancedDetailGroup = new three.Group();
  const highDetailGroup = new three.Group();
  parent.add(balancedDetailGroup, highDetailGroup);

  // 1. Honey-Oak Studio Deck (6-face materials: PBR oak planks on top catch warm studio light!)
  const floorTex = createHoneyOakTexture(three, isDarkUi, anisotropy);
  const deckSideMat = new three.MeshLambertMaterial({ color: "#B88656" });
  const floorDeck = new three.Mesh(
    new three.BoxGeometry(officeW + 0.3, fY, officeD + 0.3),
    [
      deckSideMat,
      deckSideMat,
      new three.MeshStandardMaterial({ map: floorTex, roughness: 0.68, metalness: 0.04 }),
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

  // 2. Tactile Plaster Cottage Walls, Sage Wainscoting, Baseboards & Terracotta Roof Eaves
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

  const northW = officeW + 0.64;
  const northMidX = centerX;
  const northSill = new three.Mesh(new three.BoxGeometry(northW, 0.96, 0.36), sageTrimMat);
  northSill.position.set(northMidX, fY + 0.48, northZ - 0.18);
  northSill.castShadow = true;
  northSill.receiveShadow = true;
  parent.add(northSill);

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
  const chairRailE = new three.Mesh(new three.BoxGeometry(0.06, 0.08, officeD - 0.08), woodTrimMat);
  chairRailE.position.set(eastX - 0.03, fY + 0.98, centerZ + 0.04);
  parent.add(chairRailE);
  const baseBoardE = new three.Mesh(new three.BoxGeometry(0.05, 0.12, officeD - 0.08), darkWoodMat);
  baseBoardE.position.set(eastX - 0.025, fY + 0.06, centerZ + 0.04);
  parent.add(baseBoardE);

  const northTop = new three.Mesh(new three.BoxGeometry(northW, 0.62, 0.36), creamWallMat);
  northTop.position.set(northMidX, fY + wallH - 0.31, northZ - 0.18);
  northTop.castShadow = true;
  parent.add(northTop);

  // Symmetric terracotta cottage eaves (North, West & East — strictly non-overlapping at NW/NE corners!)
  const roofTrimN = new three.Mesh(new three.BoxGeometry(officeW + 1.44, 0.28, 1.12), terracottaMat);
  roofTrimN.position.set(northMidX, fY + wallH + 0.14, northZ - 0.18);
  roofTrimN.castShadow = true;
  parent.add(roofTrimN);
  const roofFasciaN = new three.Mesh(new three.BoxGeometry(officeW + 1.48, 0.1, 0.1), darkWoodMat);
  roofFasciaN.position.set(northMidX, fY + wallH + 0.02, northZ + 0.42);
  parent.add(roofFasciaN);

  const sideEaveStartZ = northZ + 0.4;
  const sideEaveLen = southZ - sideEaveStartZ + 0.36;
  const sideEaveMidZ = sideEaveStartZ + sideEaveLen * 0.5;
  const roofTrimW = new three.Mesh(new three.BoxGeometry(1.06, 0.28, sideEaveLen), terracottaMat);
  roofTrimW.position.set(westX - 0.18, fY + wallH + 0.14, sideEaveMidZ);
  roofTrimW.castShadow = true;
  parent.add(roofTrimW);
  const roofTrimE = new three.Mesh(new three.BoxGeometry(1.06, 0.28, sideEaveLen), terracottaMat);
  roofTrimE.position.set(eastX + 0.18, fY + wallH + 0.14, sideEaveMidZ);
  roofTrimE.castShadow = true;
  parent.add(roofTrimE);

  // North wall structural pillars: solid panels behind Corkboard (604..800), Expedition Map (956..1156), and Server Room (1216..1420)
  const pillars: Array<[number, number]> = [
    [OFFICE_LEFT, OFFICE_LEFT + 56],
    [OFFICE_LEFT + 224, OFFICE_LEFT + 420],
    [OFFICE_LEFT + 576, OFFICE_LEFT + 776],
    [OFFICE_LEFT + 836, OFFICE_RIGHT],
  ];
  for (const [x1, x2] of pillars) {
    const pw = (x2 - x1) * SCALE_3D;
    const pillar = new three.Mesh(new three.BoxGeometry(pw, wallH - 1.58, 0.36), creamWallMat);
    pillar.position.set(to3dX((x1 + x2) * 0.5), fY + 0.96 + (wallH - 1.58) * 0.5, northZ - 0.18);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    parent.add(pillar);
  }

  // Panoramic cottage windows (Standup Vista, Center Vista aligned with Studio Axis, Ops Corridor Window)
  const glassMat = new three.MeshBasicMaterial({
    color: "#E0F2FE",
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: three.DoubleSide,
  });
  const flowerBoxLeafMat = new three.MeshLambertMaterial({ color: "#4CAF50" });
  const bloomMats = [
    new three.MeshLambertMaterial({ color: "#FB7185" }),
    new three.MeshLambertMaterial({ color: "#FDE047" }),
    new three.MeshLambertMaterial({ color: "#C084FC" }),
  ];
  const bloomGeo = new three.SphereGeometry(0.11, 7, 6);

  const windowSpans: Array<[number, number]> = [
    [OFFICE_LEFT + 56, OFFICE_LEFT + 224],
    [OFFICE_LEFT + 420, OFFICE_LEFT + 576],
    [OFFICE_LEFT + 776, OFFICE_LEFT + 836],
  ];
  windowSpans.forEach(([x1, x2], wIdx) => {
    const ww = (x2 - x1) * SCALE_3D;
    const cx = to3dX((x1 + x2) * 0.5);
    const isNarrow = ww < 2.2;
    const glass = new three.Mesh(new three.PlaneGeometry(ww, 1.94), glassMat);
    glass.position.set(cx, fY + 1.94, northZ - 0.24);
    parent.add(glass);

    if (!isNarrow) {
      const vBar = new three.Mesh(new three.BoxGeometry(0.09, 1.96, 0.115), woodTrimMat);
      vBar.position.set(cx, fY + 1.94, northZ - 0.14);
      parent.add(vBar);
    }
    const hBar = new three.Mesh(new three.BoxGeometry(ww, 0.08, 0.09), woodTrimMat);
    hBar.position.set(cx, fY + 1.94, northZ - 0.14);
    parent.add(hBar);
    const sill = new three.Mesh(new three.BoxGeometry(ww + 0.22, 0.1, 0.5), woodTrimMat);
    sill.position.set(cx, fY + 0.98, northZ - 0.12);
    parent.add(sill);

    if (!isNarrow) {
      for (const side of [-1, 1]) {
        const shutter = new three.Mesh(new three.BoxGeometry(0.4, 1.88, 0.08), deepSageMat);
        shutter.position.set(cx + side * (ww * 0.5 + 0.24), fY + 1.94, northZ - 0.41);
        shutter.castShadow = true;
        balancedDetailGroup.add(shutter);
      }
      const rod = new three.Mesh(new three.CylinderGeometry(0.024, 0.024, ww + 0.5, 8), brassMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(cx, fY + 2.98, northZ + 0.1);
      highDetailGroup.add(rod);
      const valance = new three.Mesh(new three.BoxGeometry(ww + 0.24, 0.22, 0.12), sageTrimMat);
      valance.position.set(cx, fY + 2.86, northZ + 0.07);
      highDetailGroup.add(valance);
      for (const side of [-1, 1]) {
        const drape = new three.Mesh(new three.BoxGeometry(0.26, 1.84, 0.11), sageTrimMat);
        drape.position.set(cx + side * (ww * 0.5 - 0.08), fY + 1.92, northZ + 0.06);
        highDetailGroup.add(drape);
        const finial = new three.Mesh(new three.SphereGeometry(0.048, 7, 6), brassMat);
        finial.position.set(cx + side * (ww * 0.5 + 0.26), fY + 2.98, northZ + 0.1);
        highDetailGroup.add(finial);
      }
    }

    // Exterior flower box visible outside each window
    const planter = new three.Mesh(new three.BoxGeometry(ww * 0.8, 0.26, 0.36), darkWoodMat);
    planter.position.set(cx, fY + 0.84, northZ - 0.55);
    parent.add(planter);
    const hedge = new three.Mesh(new three.BoxGeometry(ww * 0.74, 0.22, 0.28), flowerBoxLeafMat);
    hedge.position.set(cx, fY + 1.06, northZ - 0.55);
    parent.add(hedge);
    const bloomOffsets = isNarrow ? [0] : [-1, 0, 1];
    for (const b of bloomOffsets) {
      const bloom = new three.Mesh(bloomGeo, bloomMats[(wIdx + b + 3) % bloomMats.length]!);
      bloom.position.set(cx + b * 0.82, fY + 1.2, northZ - 0.53);
      parent.add(bloom);
    }
  });

  // Warm sunlit / moonlit window light-spill quads across the north promenade
  const windowSpillMat = new three.MeshBasicMaterial({
    color: "#FFF4CC",
    transparent: true,
    opacity: 0.15,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  for (const [x1, x2] of windowSpans) {
    const ww = (x2 - x1) * SCALE_3D;
    const cx = to3dX((x1 + x2) * 0.5);
    const spill = new three.Mesh(new three.PlaneGeometry(ww * 0.9, 2.3), windowSpillMat);
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(cx, fY + 0.028, northZ + 1.25);
    parent.add(spill);
  }

  // Authentic PH Office Split-Type Aircon Unit centered directly above Window 2 (x = 878)
  const acBody = new three.Mesh(
    new three.BoxGeometry(2.15, 0.52, 0.44),
    new three.MeshLambertMaterial({ color: "#F8FAFC" }),
  );
  acBody.position.set(sX(878), fY + 3.06, northZ + 0.23);
  acBody.castShadow = true;
  parent.add(acBody);
  const acVent = new three.Mesh(
    new three.BoxGeometry(1.82, 0.09, 0.05),
    new three.MeshLambertMaterial({ color: "#334155" }),
  );
  acVent.position.set(sX(878), fY + 2.88, northZ + 0.45);
  parent.add(acVent);
  const acLed = new three.Mesh(
    new three.BoxGeometry(0.14, 0.045, 0.04),
    new three.MeshBasicMaterial({ color: "#4ADE80" }),
  );
  acLed.position.set(sX(878) + 0.78, fY + 3.05, northZ + 0.45);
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

  // West Wall Feature 1: Crisp "OJT SPRINT BOARD" Kanban Whiteboard (y = 237)
  const wbZ = sZ(237);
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
  whiteboard.position.set(westX + 0.08, fY + 2.04, wbZ);
  whiteboard.castShadow = true;
  parent.add(whiteboard);
  const wbLedge = new three.Mesh(new three.BoxGeometry(0.16, 0.05, 3.0), chromeMat);
  wbLedge.position.set(westX + 0.14, fY + 1.22, wbZ);
  parent.add(wbLedge);

  const wbProxy = makeZoneProxy("whiteboard", 0.9, 2.0, 3.5, westX + 0.25, fY + 2.0, wbZ);
  parent.add(wbProxy);
  interactables.push(wbProxy);

  // West Wall Feature 2: Open Multi-Shelf Wooden Tech Bookcase + Dual-Antenna Wi-Fi 6 Router (y = 374)
  const shelfX = sX(396);
  const shelfZ = sZ(374);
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

  // Full Windowed East Cottage Wall (supports ceiling beams + roof eave while keeping Server Room & Lounge visible!)
  const eastLower = new three.Mesh(new three.BoxGeometry(0.32, 0.96, officeD), sageTrimMat);
  eastLower.position.set(eastX + 0.16, fY + 0.48, centerZ);
  eastLower.castShadow = true;
  eastLower.receiveShadow = true;
  parent.add(eastLower);
  const eastTop = new three.Mesh(new three.BoxGeometry(0.32, 0.62, officeD), creamWallMat);
  eastTop.position.set(eastX + 0.16, fY + wallH - 0.31, centerZ);
  eastTop.castShadow = true;
  parent.add(eastTop);

  const eastPillars: Array<[number, number]> = [
    [OFFICE_TOP, OFFICE_TOP + 36],
    [OFFICE_TOP + 216, OFFICE_TOP + 264],
    [OFFICE_BOTTOM - 36, OFFICE_BOTTOM],
  ];
  for (const [y1, y2] of eastPillars) {
    const pd = (y2 - y1) * SCALE_3D;
    const pillar = new three.Mesh(new three.BoxGeometry(0.32, wallH - 1.58, pd), creamWallMat);
    pillar.position.set(eastX + 0.16, fY + 0.96 + (wallH - 1.58) * 0.5, to3dZ((y1 + y2) * 0.5));
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    parent.add(pillar);
  }

  const eastWindowSpans: Array<[number, number]> = [
    [OFFICE_TOP + 36, OFFICE_TOP + 216],
    [OFFICE_TOP + 264, OFFICE_BOTTOM - 36],
  ];
  eastWindowSpans.forEach(([y1, y2], wIdx) => {
    const wd = (y2 - y1) * SCALE_3D;
    const cz = to3dZ((y1 + y2) * 0.5);
    const glass = new three.Mesh(new three.PlaneGeometry(wd, 1.94), glassMat);
    glass.rotation.y = Math.PI / 2;
    glass.position.set(eastX + 0.16, fY + 1.94, cz);
    parent.add(glass);

    const vBar = new three.Mesh(new three.BoxGeometry(0.115, 1.96, 0.09), woodTrimMat);
    vBar.position.set(eastX + 0.16, fY + 1.94, cz);
    parent.add(vBar);
    const hBar = new three.Mesh(new three.BoxGeometry(0.09, 0.08, wd), woodTrimMat);
    hBar.position.set(eastX + 0.16, fY + 1.94, cz);
    parent.add(hBar);
    const sill = new three.Mesh(new three.BoxGeometry(0.5, 0.1, wd + 0.22), woodTrimMat);
    sill.position.set(eastX + 0.16, fY + 0.98, cz);
    parent.add(sill);

    const planter = new three.Mesh(new three.BoxGeometry(0.36, 0.26, wd * 0.72), darkWoodMat);
    planter.position.set(eastX + 0.52, fY + 0.84, cz);
    balancedDetailGroup.add(planter);
    const hedge = new three.Mesh(new three.BoxGeometry(0.28, 0.22, wd * 0.66), flowerBoxLeafMat);
    hedge.position.set(eastX + 0.52, fY + 1.06, cz);
    balancedDetailGroup.add(hedge);
    for (const b of [-1, 0, 1]) {
      const bloom = new three.Mesh(bloomGeo, bloomMats[(wIdx + b + 3) % bloomMats.length]!);
      bloom.position.set(eastX + 0.54, fY + 1.2, cz + b * 0.9);
      balancedDetailGroup.add(bloom);
    }
  });

  // Cutaway South porch rails + South Doorway Archway with Stone Plinths, Gable Trim & Fairy Lights

  const doorLeftX = 790 + STUDIO_OX;
  const doorRightX = 1010 + STUDIO_OX;
  const southLeftW = (doorLeftX - OFFICE_LEFT) * SCALE_3D;
  const southLeft = new three.Mesh(new three.BoxGeometry(southLeftW, 0.54, 0.22), woodTrimMat);
  southLeft.position.set(to3dX((OFFICE_LEFT + doorLeftX) * 0.5), fY + 0.27, southZ + 0.11);
  southLeft.castShadow = true;
  parent.add(southLeft);

  const southRightW = (OFFICE_RIGHT - doorRightX) * SCALE_3D;
  const southRight = new three.Mesh(new three.BoxGeometry(southRightW, 0.54, 0.22), woodTrimMat);
  southRight.position.set(to3dX((doorRightX + OFFICE_RIGHT) * 0.5), fY + 0.27, southZ + 0.11);
  southRight.castShadow = true;
  parent.add(southRight);

  const doorPostGeo = new three.CylinderGeometry(0.12, 0.14, 2.55, 12);
  const plinthGeo = new three.BoxGeometry(0.42, 0.36, 0.42);
  for (const dx of [794, 1006] as const) {
    const px = sX(dx);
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
  entryBeam.position.set(sX(900), fY + 2.86, southZ + 0.28);
  entryBeam.castShadow = true;
  parent.add(entryBeam);
  const entryCrest = new three.Mesh(new three.CylinderGeometry(0.42, 0.42, 5.7, 3), terracottaMat);
  entryCrest.rotation.z = Math.PI / 2;
  entryCrest.position.set(sX(900), fY + 3.16, southZ + 0.28);
  entryCrest.scale.set(0.65, 1, 1.25);
  balancedDetailGroup.add(entryCrest);

  const fairyBulbMat = new three.MeshStandardMaterial({
    color: "#FFF7D6",
    emissive: "#FFD06B",
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const fairyGeo = new three.SphereGeometry(0.08, 8, 6);
  for (let i = 0; i < 7; i += 1) {
    const t = i / 6;
    const fx = sX(798 + t * 204);
    const sag = Math.sin(t * Math.PI) * 0.14;
    const bulb = new three.Mesh(fairyGeo, fairyBulbMat);
    bulb.position.set(fx, fY + 2.66 - sag, southZ + 0.76);
    parent.add(bulb);
  }

  const vineLeafGeo = new three.SphereGeometry(0.11, 7, 6);
  for (let v = 0; v < 9; v += 1) {
    const vt = v / 8;
    const vx = sX(802 + vt * 196);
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
  porchSignPost.position.set(sX(744), 0.74, southZ + 0.52);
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
  porchSignBoard.position.set(sX(744), 1.4, southZ + 0.52);
  porchSignBoard.castShadow = true;
  parent.add(porchSignBoard);

  // Welcome Doormat + Doorway Umbrella Stand (778, 574) + Sculpted Multi-Frond Studio Potted Plants
  const doormat = new three.Mesh(
    new three.BoxGeometry(2.65, 0.026, 1.05),
    new three.MeshLambertMaterial({ color: "#C68B59" }),
  );
  doormat.position.set(sX(900), fY + 0.013, southZ - 0.36);
  doormat.receiveShadow = true;
  parent.add(doormat);

  const umbX = sX(778);
  const umbZ = sZ(574);
  const umbStand = new three.Mesh(
    new three.CylinderGeometry(0.18, 0.15, 0.56, 12),
    darkWoodMat,
  );
  umbStand.position.set(umbX, fY + 0.28, umbZ);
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
    umb.position.set(umbX + ux, fY + 0.64, umbZ);
    umb.rotation.z = rot;
    parent.add(umb);
  }

  // Sculpted Multi-Frond Studio Potted Plants (NW Standup, Mid-East Credenza, SE Foyer)
  const potGeo = new three.CylinderGeometry(0.28, 0.22, 0.44, 12);
  const potRimGeo = new three.TorusGeometry(0.28, 0.035, 7, 14);
  const stemGeo = new three.CylinderGeometry(0.045, 0.055, 0.42, 7);
  const frondGeo = new three.SphereGeometry(0.26, 9, 8);
  const plantLeafMat = new three.MeshLambertMaterial({ color: "#4CAF50" });
  const plantBrightMat = new three.MeshLambertMaterial({ color: "#66BB6A" });
  for (const [px, pz] of [
    [sX(414), sZ(142)],
    [sX(1386), sZ(418)],
    [sX(1184), sZ(562)],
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

  // 3. Exposed Overhead Timber Ceiling Beams + 3 Balanced Hanging Pendant Lamps over North Row & Twin Pods
  const beamGeo = new three.BoxGeometry(officeW + 0.08, 0.22, 0.24);
  for (const bz of [sZ(224), sZ(365), sZ(488)] as const) {
    const crossBeam = new three.Mesh(beamGeo, darkWoodMat);
    crossBeam.position.set(centerX, fY + wallH + 0.42, bz);
    if (bz === sZ(365)) parent.add(crossBeam);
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
    [sX(876), sZ(224)],
    [sX(699), sZ(365)],
    [sX(1053), sZ(365)],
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

  // Tropical-Modern Walnut & Brass Studio Ceiling Fan centered above the Main Cross-Aisle
  const ceilingFanPivot = new three.Group();
  ceilingFanPivot.position.set(sX(876), fY + wallH + 0.02, sZ(300));
  const fanRod = new three.Mesh(new three.CylinderGeometry(0.04, 0.04, 0.42, 8), brassMat);
  fanRod.position.y = 0.22;
  ceilingFanPivot.add(fanRod);
  const fanHub = new three.Mesh(new three.CylinderGeometry(0.24, 0.22, 0.14, 14), brassMat);
  ceilingFanPivot.add(fanHub);
  const fanCap = new three.Mesh(new three.SphereGeometry(0.15, 10, 7), pendantBulbMat);
  fanCap.scale.set(1, 0.55, 1);
  fanCap.position.y = -0.09;
  ceilingFanPivot.add(fanCap);
  const fanBladeGeo = new three.BoxGeometry(1.18, 0.032, 0.24);
  for (let b = 0; b < 4; b += 1) {
    const ba = (Math.PI * 2 * b) / 4;
    const holder = new three.Group();
    holder.rotation.y = ba;
    const blade = new three.Mesh(fanBladeGeo, darkWoodMat);
    blade.position.set(0.76, 0, 0);
    blade.rotation.x = 0.14;
    holder.add(blade);
    ceilingFanPivot.add(holder);
  }
  balancedDetailGroup.add(ceilingFanPivot);

  // 4. Wall Corkboard (Pillar 2, x = 702)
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

  const corkProxy = makeZoneProxy("corkboard", 4.0, 2.0, 0.6, corkX, fY + 1.9, northZ + 0.15);
  parent.add(corkProxy);
  interactables.push(corkProxy);

  const noteMats = [
    new three.MeshLambertMaterial({ color: "#FEF08A" }),
    new three.MeshLambertMaterial({ color: "#BAE6FD" }),
    new three.MeshLambertMaterial({ color: "#A7F3D0" }),
    new three.MeshLambertMaterial({ color: "#FECDD3" }),
  ] as const;
  const sharedNoteGeo = new three.BoxGeometry(0.42, 0.42, 0.03);
  const pinGeo = new three.SphereGeometry(0.04, 6, 5);
  const pinMat = new three.MeshLambertMaterial({ color: "#EF4444" });

  function syncCorkCount(count: number) {
    corkNoteGroup.clear();
    const total = Math.min(8, Math.max(1, count));
    for (let idx = 0; idx < total; idx += 1) {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const m = new three.Mesh(sharedNoteGeo, noteMats[idx % noteMats.length]!);
      m.position.set(-1.15 + col * 0.76, 0.28 - row * 0.62, 0);
      m.rotation.z = ((idx % 3) - 1) * 0.09;
      corkNoteGroup.add(m);
      const p = new three.Mesh(pinGeo, pinMat);
      p.position.set(-1.15 + col * 0.76, 0.44 - row * 0.62, 0.03);
      corkNoteGroup.add(p);
    }
  }
  syncCorkCount(4);

  // 5. 486h Illuminated Expedition Wall Plaque (Pillar 3, x = 1056)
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

  const expProxy = makeZoneProxy("expedition", 4.7, 2.0, 0.6, expX, fY + 1.9, northZ + 0.15);
  parent.add(expProxy);
  interactables.push(expProxy);

  // 6. Wall Clock mounted cleanly on Pillar 4 above the East Server Rack (x = 1392)
  const clockGroup = new three.Group();
  clockGroup.position.set(sX(1392), fY + 2.42, northZ + 0.14);
  const clockRim = new three.Mesh(new three.CylinderGeometry(0.44, 0.44, 0.08, 24), woodTrimMat);
  clockRim.rotation.x = Math.PI / 2;
  clockGroup.add(clockRim);
  const clockFace = new three.Mesh(
    new three.CylinderGeometry(0.37, 0.37, 0.1, 24),
    new three.MeshLambertMaterial({ color: "#FFFDF9" }),
  );
  clockFace.rotation.x = Math.PI / 2;
  clockGroup.add(clockFace);
  const tickGeo = new three.BoxGeometry(0.025, 0.055, 0.02);
  const tickMat = new three.MeshBasicMaterial({ color: "#475569" });
  for (let h = 0; h < 12; h += 1) {
    const a = (Math.PI * 2 * h) / 12;
    const tick = new three.Mesh(tickGeo, tickMat);
    tick.position.set(Math.sin(a) * 0.29, Math.cos(a) * 0.29, 0.058);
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

  // 7. Delegate Organized Studio Zones (Floor Carpets, Server Room, L-Shaped Pantry, Print Station, Lounge)
  const zones = buildStudioZones(
    three,
    parent,
    balancedDetailGroup,
    { woodTrimMat, darkWoodMat, brassMat, chromeMat, pendantBulbMat },
    anisotropy,
  );
  serverLeds.push(...zones.serverLeds);
  interactables.push(...zones.interactables);

  return {
    serverLeds,
    reviewBeacon: zones.reviewBeacon,
    ceilingFanPivot,
    steamPool: zones.steamPool,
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
    spawnSteam: zones.spawnSteam,
    syncCorkCount,
  };
}
