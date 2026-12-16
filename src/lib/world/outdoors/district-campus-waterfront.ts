import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { STUDIO_OX, STUDIO_OY } from "@/lib/world/layout";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import {
  createMiniSignTexture,
  type DistrictMaterials,
} from "@/lib/world/outdoors/district-shared";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createConcretePaverPadTexture } from "@/lib/world/three-textures";
import { enableInstancedFrustumCulling, makeBatchableSignBox } from "@/lib/world/three-utils";
import { isLowQuality } from "@/lib/world/graphics-profile";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface CampusWaterfrontHandles {
  applySky: (sky: SkyPalette) => void;
  animate: (
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
  ) => void;
}

/**
 * Builds the perimeter campus, street infrastructure & south waterfront zones:
 * - NW Staff Parking Bay (paved stalls, parked silver sedan, municipal transformer)
 * - NE 24/7 Campus Security Guardhouse with auto-raising boom barrier
 * - South Seaside Waterfront Boardwalks with viewing benches, coastal telescopes & solar bollards
 * - Roadside Fire Hydrants & North Studio Rear Utility Yard (AC condensers + trimmed hedges)
 */
export function buildCampusAndWaterfrontDistrict(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  highGroup: THREE.Group,
  dummy: THREE.Object3D,
  mats: DistrictMaterials,
  anisotropy: number,
): CampusWaterfrontHandles {
  const {
    darkIronMat,
    chromeMat,
    deckWoodMat,
    whiteMat,
    concreteMat,
    tireMat,
    hedgeMat,
    jeepRedMat,
  } = mats;
  const matteWoodMat = new three.MeshLambertMaterial({ color: "#A97449" });
  const matteDarkMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const matteSlateMat = new three.MeshLambertMaterial({ color: "#334155" });
  const xformGreenMat = new three.MeshLambertMaterial({ color: "#15803D" });
  const headlampMat = new three.MeshLambertMaterial({ color: "#FFFBEB" });
  const tailRedMat = new three.MeshLambertMaterial({ color: "#DC2626" });
  const beaconBlueMat = new three.MeshLambertMaterial({ color: "#38BDF8" });
  const safetyYellowMat = new three.MeshLambertMaterial({ color: "#FACC15" });
  const sedanTintMat = new three.MeshStandardMaterial({ color: "#1E3A5F", roughness: 0.2, metalness: 0.5 });

  const campusRoot = new three.Group();
  parent.add(campusRoot);
  // 1. NW STAFF PARKING BAY (640..920, 440..720): Textured Concrete Apron, Sculpted Fastback Sedan & Utility Box
  const parkApronTex = createConcretePaverPadTexture(three, anisotropy);
  parkApronTex.repeat.set(2, 2);
  const parkApron = new three.Mesh(
    new three.BoxGeometry(7.0, 0.03, 7.0),
    new three.MeshStandardMaterial({ map: parkApronTex, roughness: 0.88, metalness: 0.04 }),
  );
  parkApron.position.set(to3dX(780), 0.015, to3dZ(580));
  parkApron.receiveShadow = true;
  parkApron.userData.isFloor = true;
  campusRoot.add(parkApron);
  for (const px of [692, 788, 884]) {
    const line = new three.Mesh(new three.BoxGeometry(0.08, 0.01, 3.15), whiteMat);
    line.position.set(to3dX(px), 0.032, to3dZ(580));
    campusRoot.add(line);
  }
  const wheelStop = new three.Mesh(new three.BoxGeometry(1.5, 0.1, 0.14), safetyYellowMat);
  wheelStop.position.set(to3dX(740), 0.05, to3dZ(528));
  campusRoot.add(wheelStop);

  // Sculpted Fastback Silver Sedan (702..778, 533..627) — merged into campusRoot at 0 extra draws!
  const car = new three.Group();
  car.position.set(to3dX(740), 0, to3dZ(580));
  const carPaintMat = new three.MeshStandardMaterial({ color: "#CBD5E1", roughness: 0.2, metalness: 0.5 });
  const sedanShape = new three.Shape();
  sedanShape.moveTo(-1.18, 0.2);
  sedanShape.lineTo(1.18, 0.2);
  sedanShape.lineTo(1.22, 0.48);
  sedanShape.lineTo(1.14, 0.66);
  sedanShape.lineTo(0.58, 0.72);
  sedanShape.lineTo(0.24, 1.14);
  sedanShape.lineTo(-0.52, 1.14);
  sedanShape.lineTo(-0.96, 0.74);
  sedanShape.lineTo(-1.18, 0.66);
  sedanShape.lineTo(-1.22, 0.42);
  sedanShape.closePath();
  const sedanGeo = new three.ExtrudeGeometry(sedanShape, {
    depth: 1.44,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.055,
    bevelThickness: 0.055,
  });
  sedanGeo.translate(0, 0, -0.72);
  sedanGeo.rotateY(-Math.PI / 2);
  sedanGeo.computeVertexNormals();
  const carBody = new three.Mesh(sedanGeo, carPaintMat);
  carBody.castShadow = true;
  car.add(carBody);
  // Sloped tinted windshield, rear fastback glass, side windows (proud of bevelThickness 0.055 -> 0 extra draws!)
  const frontGlass = new three.Mesh(new three.BoxGeometry(1.26, 0.46, 0.05), sedanTintMat);
  frontGlass.position.set(0, 1.01, 0.5);
  frontGlass.rotation.x = -0.68;
  const rearGlass = new three.Mesh(new three.BoxGeometry(1.24, 0.5, 0.05), sedanTintMat);
  rearGlass.position.set(0, 1.01, -0.8);
  rearGlass.rotation.x = 0.78;
  const sideGlass = new three.Mesh(new three.BoxGeometry(1.61, 0.32, 0.92), sedanTintMat);
  sideGlass.position.set(0, 0.96, -0.14);
  car.add(frontGlass, rearGlass, sideGlass);
  const grille = new three.Mesh(softBox(three, 0.76, 0.19, 0.06, 0.015), matteDarkMat);
  grille.position.set(0, 0.44, 1.24);
  const grilleBar = new three.Mesh(new three.BoxGeometry(0.68, 0.032, 0.075), chromeMat);
  grilleBar.position.set(0, 0.47, 1.245);
  const frontBumper = new three.Mesh(softBox(three, 1.54, 0.14, 0.12, 0.03), matteDarkMat);
  frontBumper.position.set(0, 0.25, 1.22);
  const rearBumper = new three.Mesh(softBox(three, 1.54, 0.14, 0.12, 0.03), matteDarkMat);
  rearBumper.position.set(0, 0.25, -1.22);
  car.add(grille, grilleBar, frontBumper, rearBumper);
  for (const sx of [-1, 1] as const) {
    // Headlamps, taillights, side wing mirrors & B-pillar dividers
    const hl = new three.Mesh(softBox(three, 0.26, 0.1, 0.06, 0.015), headlampMat);
    hl.position.set(sx * 0.52, 0.54, 1.22);
    const tl = new three.Mesh(softBox(three, 0.28, 0.11, 0.06, 0.015), tailRedMat);
    tl.position.set(sx * 0.5, 0.58, -1.22);
    const mirror = new three.Mesh(softBox(three, 0.14, 0.08, 0.09, 0.02), matteDarkMat);
    mirror.position.set(sx * 0.85, 0.82, 0.32);
    const bPillar = new three.Mesh(new three.BoxGeometry(0.05, 0.36, 0.07), matteDarkMat);
    bPillar.position.set(sx * 0.805, 0.96, -0.14);
    car.add(hl, tl, mirror, bPillar);
  }
  // 4 Sculpted Alloy Wheels (Torus tires + deep chrome hubs, outer R = 0.175 + 0.065 = 0.24 flush at y=0!)
  const carTireGeo = new three.TorusGeometry(0.175, 0.065, 8, 14);
  const carHubGeo = new three.CylinderGeometry(0.135, 0.135, 0.12, 10);
  for (const [wx, wz] of [[-0.74, -0.7], [0.74, -0.7], [-0.74, 0.7], [0.74, 0.7]] as const) {
    const tire = new three.Mesh(carTireGeo, tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.position.set(wx, 0.24, wz);
    const hub = new three.Mesh(carHubGeo, chromeMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.24, wz);
    car.add(tire, hub);
  }
  campusRoot.add(car);

  // Green Municipal Power Transformer Box (715..765, 452..480) w/ cooling fins & concrete plinth
  const xform = new three.Mesh(softBox(three, 1.2, 0.94, 0.68, 0.03), xformGreenMat);
  xform.position.set(to3dX(740), 0.47, to3dZ(466));
  xform.castShadow = true;
  campusRoot.add(xform);

  // 2. NE 24/7 CAMPUS SECURITY GUARDHOUSE (2726..2794, 626..694) w/ Louvers, Beacon & Counterweighted Boom!
  const guardX = to3dX(2760);
  const guardZ = to3dZ(660);
  const guard = new three.Group();
  guard.position.set(guardX, 0, guardZ);
  const gPad = new three.Mesh(new three.BoxGeometry(2.15, 0.04, 2.25), concreteMat);
  gPad.position.y = 0.02;
  const gBase = new three.Mesh(
    softBox(three, 1.64, 0.95, 1.64, 0.024),
    new three.MeshLambertMaterial({ color: "#1E3A8A" }),
  );
  gBase.position.y = 0.5;
  gBase.castShadow = true;
  const guardWinMat = new three.MeshStandardMaterial({
    color: "#E0F2FE",
    emissive: "#FEF08A",
    emissiveIntensity: 0.25,
    roughness: 0.18,
  });
  const gWin = new three.Mesh(new three.BoxGeometry(1.56, 0.88, 1.56), guardWinMat);
  gWin.position.y = 1.4;
  // Side window horizontal louver slats + corner mullions
  for (const lx of [-0.79, 0.79]) {
    for (const ly of [1.14, 1.32, 1.5, 1.68]) {
      const louver = new three.Mesh(new three.BoxGeometry(0.04, 0.035, 1.48), matteDarkMat);
      louver.position.set(lx, ly, 0);
      louver.rotation.z = lx > 0 ? -0.3 : 0.3;
      guard.add(louver);
    }
  }
  // Overhanging roof slab + fascia trim + rooftop security beacon
  const gRoof = new three.Mesh(softBox(three, 2.1, 0.16, 2.1, 0.024), matteSlateMat);
  gRoof.position.y = 1.92;
  gRoof.castShadow = true;
  const gFascia = new three.Mesh(new three.BoxGeometry(2.16, 0.07, 2.16), whiteMat);
  gFascia.position.y = 1.85;
  const beaconBase = new three.Mesh(new three.CylinderGeometry(0.11, 0.13, 0.08, 8), matteDarkMat);
  beaconBase.position.set(-0.62, 2.04, 0.62);
  const beaconDome = new three.Mesh(new three.CylinderGeometry(0.08, 0.095, 0.16, 8), beaconBlueMat);
  beaconDome.position.set(-0.62, 2.15, 0.62);
  const gSignTex = createMiniSignTexture(
    three, "SECURITY", "24/7 CAMPUS POST", "#0F172A", "#38BDF8", anisotropy,
  );
  const gSign = makeBatchableSignBox(three, 1.56, 0.36, 0.06, gSignTex, matteDarkMat, 0.35);
  gSign.position.set(0, 2.16, 0.84);
  // Boom-barrier pedestal cabinet + counterweighted red/white striped arm
  const barrierCab = new three.Mesh(softBox(three, 0.32, 0.98, 0.32, 0.024), safetyYellowMat);
  barrierCab.position.set(0.92, 0.51, 0.62);
  guard.add(gPad, gBase, gWin, gRoof, gFascia, beaconBase, beaconDome, gSign, barrierCab);

  const barrierPivot = new three.Group();
  barrierPivot.position.set(0.92, 0.92, 0.62);
  const bArm = new three.Mesh(new three.BoxGeometry(1.5, 0.08, 0.07), whiteMat);
  bArm.position.x = 0.72;
  const bCounterweight = new three.Mesh(softBox(three, 0.24, 0.14, 0.12, 0.02), matteDarkMat);
  bCounterweight.position.x = -0.18;
  barrierPivot.add(bArm, bCounterweight);
  for (const bx of [0.25, 0.72, 1.18]) {
    const bStripe = new three.Mesh(new three.BoxGeometry(0.2, 0.086, 0.078), tailRedMat);
    bStripe.position.x = bx;
    barrierPivot.add(bStripe);
  }
  guard.add(barrierPivot);
  campusRoot.add(guard);

  // 3. SOUTH SEASIDE WATERFRONT BOARDWALKS (1 merged floor deck + frustum-culled instanced rails!)
  const bwSpans: ReadonlyArray<[number, number]> = [
    [-320, 1400],
    [1800, 3520],
  ];
  const postCount = 12;
  const railBarInst = new three.InstancedMesh(new three.BoxGeometry(1, 0.06, 0.075), whiteMat, bwSpans.length * 2);
  const railPostInst = new three.InstancedMesh(
    new three.BoxGeometry(0.09, 0.78, 0.09),
    whiteMat,
    bwSpans.length * (postCount + 1),
  );
  // Single merged boardwalk deck mesh (preserves click-to-walk userData.isFloor while saving 1 draw!)
  const deckPos: number[] = [];
  const deckNrm: number[] = [];
  const deckIdx: number[] = [];
  let deckV = 0;
  let barIdx = 0;
  let postIdx = 0;
  for (const [bx1, bx2] of bwSpans) {
    const bw = (bx2 - bx1) * 0.025;
    const bcx = to3dX((bx1 + bx2) * 0.5);
    const x1 = bcx - bw * 0.5;
    const x2 = bcx + bw * 0.5;
    const cz = to3dZ(2850);
    const z1 = cz - 1.375;
    const z2 = cz + 1.375;
    deckPos.push(x1, 0.044, z1, x1, 0.044, z2, x2, 0.044, z2, x2, 0.044, z1);
    deckNrm.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    deckIdx.push(deckV, deckV + 1, deckV + 2, deckV, deckV + 2, deckV + 3);
    deckV += 4;

    for (const ry of [0.74, 0.42]) {
      dummy.position.set(bcx, ry, to3dZ(2914));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(bw, 1, 1);
      dummy.updateMatrix();
      railBarInst.setMatrixAt(barIdx++, dummy.matrix);
    }
    for (let i = 0; i <= postCount; i += 1) {
      dummy.position.set(to3dX(bx1 + ((bx2 - bx1) * i) / postCount), 0.39, to3dZ(2914));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      railPostInst.setMatrixAt(postIdx++, dummy.matrix);
    }
  }
  const mergedDeckGeo = new three.BufferGeometry();
  mergedDeckGeo.setAttribute("position", new three.Float32BufferAttribute(deckPos, 3));
  mergedDeckGeo.setAttribute("normal", new three.Float32BufferAttribute(deckNrm, 3));
  mergedDeckGeo.setIndex(deckIdx);
  mergedDeckGeo.computeBoundingSphere();
  const mergedDeck = new three.Mesh(mergedDeckGeo, deckWoodMat);
  mergedDeck.receiveShadow = true;
  mergedDeck.userData.isFloor = true;
  campusRoot.add(mergedDeck);

  railBarInst.instanceMatrix.needsUpdate = true;
  railPostInst.instanceMatrix.needsUpdate = true;
  enableInstancedFrustumCulling(railBarInst);
  enableInstancedFrustumCulling(railPostInst);
  parent.add(railBarInst, railPostInst);

  // 4 Seaside Viewing Benches facing South toward the bay (matte Lambert -> collapses cleanly!)
  for (const bx of [120, 960, 2240, 3080]) {
    const sb = new three.Group();
    sb.position.set(to3dX(bx), 0.04, to3dZ(2886));
    const seat = new three.Mesh(softBox(three, 1.66, 0.08, 0.46, 0.02), matteWoodMat);
    seat.position.y = 0.42;
    const back = new three.Mesh(softBox(three, 1.66, 0.24, 0.07, 0.02), matteWoodMat);
    back.position.set(0, 0.68, -0.2);
    sb.add(seat, back);
    for (const lx of [-0.72, 0.72]) {
      const leg = new three.Mesh(new three.BoxGeometry(0.08, 0.42, 0.44), matteDarkMat);
      leg.position.set(lx, 0.21, 0);
      sb.add(leg);
    }
    campusRoot.add(sb);
  }

  // 2 Brass Coastal Viewing Binoculars / Telescopes
  const brassMat = new three.MeshStandardMaterial({ color: "#EAB308", roughness: 0.2, metalness: 0.75 });
  for (const tx of [540, 2660]) {
    const tg = new three.Group();
    tg.position.set(to3dX(tx), 0.04, to3dZ(2888));
    const stand = new three.Mesh(new three.CylinderGeometry(0.055, 0.085, 1.15, 8), matteDarkMat);
    stand.position.y = 0.575;
    const scope = new three.Mesh(new three.CylinderGeometry(0.075, 0.055, 0.42, 10), brassMat);
    scope.rotation.x = Math.PI / 2 + 0.14;
    scope.position.set(0, 1.2, 0.04);
    tg.add(stand, scope);
    campusRoot.add(tg);
  }

  // 4. NORTH STUDIO REAR UTILITY YARD (AC Condensers + Trimmed Hedges INSIDE campusRoot -> slashes ~12 draws!)
  const acFanBlades: THREE.Object3D[] = [];
  const campusLiveRoots = new Set<THREE.Object3D>([barrierPivot]);
  for (const ax of [852 + STUDIO_OX, 904 + STUDIO_OX]) {
    const acUnit = new three.Group();
    acUnit.position.set(to3dX(ax), 0, to3dZ(90 + STUDIO_OY));
    const box = new three.Mesh(softBox(three, 0.86, 0.62, 0.42, 0.024), whiteMat);
    box.position.y = 0.34;
    box.castShadow = true;
    const shroud = new three.Mesh(new three.TorusGeometry(0.19, 0.022, 6, 12), matteDarkMat);
    shroud.position.set(-0.12, 0.34, -0.215);
    acUnit.add(box, shroud);
    const fanPivot = new three.Group();
    fanPivot.position.set(-0.12, 0.34, -0.22);
    for (let b = 0; b < 3; b += 1) {
      const blade = new three.Mesh(new three.BoxGeometry(0.32, 0.07, 0.02), matteDarkMat);
      blade.rotation.z = (Math.PI * 2 * b) / 3;
      fanPivot.add(blade);
    }
    optimizeStaticSubtree(three, fanPivot, { keepRootDynamic: true, disposeReplaced: true });
    acUnit.add(fanPivot);
    acFanBlades.push(fanPivot);
    campusLiveRoots.add(fanPivot);
    campusRoot.add(acUnit);
  }
  for (const [hx, hz, w] of [
    [2710, 718, 0.85], [2810, 718, 0.85], [640, 740, 1.2], [920, 740, 1.2],
  ] as const) {
    const hedge = new three.Mesh(softBox(three, w, 0.48, 0.48, 0.05), hedgeMat);
    hedge.position.set(to3dX(hx), 0.24, to3dZ(hz));
    campusRoot.add(hedge);
  }

  // Sculpted Municipal Fire Hydrants (turnedProfile body + ground flange + side hose nozzles + pentagon bonnet nut!)
  const hydrantBodyGeo = turnedProfile(
    three,
    [
      [0.145, 0], [0.145, 0.04], [0.105, 0.06], [0.095, 0.36],
      [0.118, 0.38], [0.112, 0.42], [0.088, 0.48], [0.048, 0.52], [0, 0.52],
    ],
    10,
  );
  const hydrantSpots: ReadonlyArray<[number, number]> = [
    [646, 1212], [2554, 1212], [646, 2348], [2554, 2348],
  ];
  const hydrantCapMat = new three.MeshStandardMaterial({ color: "#E2E8F0", roughness: 0.4, metalness: 0.25 });
  const hydrantGroup = new three.Group();
  for (const [hx, hz] of hydrantSpots) {
    const hg = new three.Group();
    hg.position.set(to3dX(hx), 0, to3dZ(hz));
    hg.add(new three.Mesh(hydrantBodyGeo, jeepRedMat));
    // Top pentagon operating bonnet nut + side & steamer nozzles (same PBR tier -> 1 single draw!)
    const topNut = new three.Mesh(new three.CylinderGeometry(0.032, 0.036, 0.05, 5), hydrantCapMat);
    topNut.position.y = 0.54;
    hg.add(topNut);
    for (const dir of [-1, 1] as const) {
      const nozzle = new three.Mesh(new three.CylinderGeometry(0.036, 0.038, 0.09, 8), hydrantCapMat);
      nozzle.rotation.z = Math.PI / 2;
      nozzle.position.set(dir * 0.11, 0.31, 0);
      hg.add(nozzle);
    }
    const steamer = new three.Mesh(new three.CylinderGeometry(0.046, 0.048, 0.08, 8), hydrantCapMat);
    steamer.rotation.x = Math.PI / 2;
    steamer.position.set(0, 0.29, 0.105);
    hg.add(steamer);
    hydrantGroup.add(hg);
  }
  optimizeStaticSubtree(three, hydrantGroup, { disposeReplaced: false });
  parent.add(hydrantGroup);

  optimizeStaticSubtree(three, campusRoot, {
    liveRoots: campusLiveRoots,
    liveMaterials: new Set<THREE.Material>([guardWinMat]),
    chunkSize: 48,
    disposeReplaced: false,
  });
  optimizeStaticSubtree(three, barrierPivot, { keepRootDynamic: true, disposeReplaced: false });

  // 12 Glowing Solar Bollard Path Lights along the Waterfront Boardwalk (InstancedMesh!)
  const bollardXs = [-240, 80, 400, 720, 1040, 1320, 1880, 2160, 2480, 2800, 3120, 3440];
  const bollardBodyInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.06, 0.07, 0.52, 8),
    darkIronMat,
    bollardXs.length,
  );
  const bollardLampMat = new three.MeshStandardMaterial({
    color: "#FEF08A",
    emissive: "#FBBF24",
    emissiveIntensity: 0.3,
    roughness: 0.25,
  });
  const bollardLampInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.055, 0.055, 0.12, 8),
    bollardLampMat,
    bollardXs.length,
  );
  bollardXs.forEach((bx, idx) => {
    const x3 = to3dX(bx);
    const z3 = to3dZ(2796);
    dummy.position.set(x3, 0.28, z3);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bollardBodyInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(x3, 0.56, z3);
    dummy.updateMatrix();
    bollardLampInst.setMatrixAt(idx, dummy.matrix);
  });
  bollardBodyInst.instanceMatrix.needsUpdate = true;
  bollardLampInst.instanceMatrix.needsUpdate = true;
  enableInstancedFrustumCulling(bollardBodyInst);
  enableInstancedFrustumCulling(bollardLampInst);
  // Keep collider-backed bollards visible on ALL 4 tiers (1:1 collider parity).
  parent.add(bollardBodyInst);
  balancedGroup.add(bollardLampInst);

  let barrierAngle = 0;

  function applySky(sky: SkyPalette) {
    guardWinMat.emissiveIntensity = sky.isNight ? 1.15 : sky.phase === "uwian" ? 0.6 : 0.15;
    bollardLampMat.emissiveIntensity = sky.isNight ? 1.9 : sky.phase === "uwian" ? 1.1 : 0.2;
  }

  function animate(
    _nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
  ) {
    // Guardhouse Boom Barrier automatically raises when player approaches!
    const distGuard = Math.hypot(playerX3d - (guardX + 1.4), playerZ3d - (guardZ + 0.6));
    const targetBarrier = distGuard < 3.4 ? 1.25 : 0;
    barrierAngle += (targetBarrier - barrierAngle) * Math.min(1, dt * 6);
    barrierPivot.rotation.z = barrierAngle;

    if (!reducedMotion && !isLowQuality(quality)) {
      for (const f of acFanBlades) f.rotation.z -= dt * 7.5;
    }
  }

  return {
    applySky,
    animate,
  };
}
